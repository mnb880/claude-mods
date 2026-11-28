// Replay Theater: after a turn that changed files, a band offers a replay that
// walks through every change, one at a time, like track changes in Word: the
// old line crossed out in red, the new one right under it in green. Free: it
// only reads files, no model calls.

import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Replay, Row, Step } from '../types'

const PANE = 'replay-theater'
const CONTEXT = 2
const MAX_BYTES = 200_000
const MAX_CELLS = 2_000_000
const MAX_ROWS = 40

const last = atom({ plugin: 'replay-theater', key: 'last' } as const, null)
const bandTurn = atom({ plugin: 'replay-theater', key: 'bandTurn' } as const, null)
const index = atom({ plugin: 'replay-theater', key: 'index' } as const, 0)

type Touch = { before: string | null; after?: string; skip: boolean }
type Op = Row & { newAt: number }

// Undefined means skip it: too big, binary or unreadable. Null means no file yet.
async function readText($: EngineInterface, path: string): Promise<string | null | undefined> {
  try {
    if (!(await $.fs.exists(path))) return null
    if ((await $.fs.stat(path)).size > MAX_BYTES) return undefined
    const text = await $.fs.read(path)
    return text.includes('\u0000') ? undefined : text
  } catch {
    return undefined
  }
}

export function diff(a: string[], b: string[]): Op[] {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }

  const ops: Op[] = []
  for (let k = 0; k < start; k++) ops.push({ kind: 'same', text: b[k]!, newAt: k })

  const midA = a.slice(start, endA)
  const midB = b.slice(start, endB)
  const n = midA.length
  const m = midB.length
  if (n * m > MAX_CELLS) {
    for (const text of midA) ops.push({ kind: 'cut', text, newAt: start })
    midB.forEach((text, j) => ops.push({ kind: 'add', text, newAt: start + j }))
  } else {
    // lcs[i * w + j]: the longest common run of midA[i..] and midB[j..]
    const w = m + 1
    const lcs = new Uint32Array((n + 1) * w)
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        lcs[i * w + j] =
          midA[i] === midB[j]
            ? lcs[(i + 1) * w + j + 1]! + 1
            : Math.max(lcs[(i + 1) * w + j]!, lcs[i * w + j + 1]!)
      }
    }
    // Cuts before adds in each changed run, so the new line sits under the old.
    const cuts: Op[] = []
    const adds: Op[] = []
    const flush = () => {
      ops.push(...cuts, ...adds)
      cuts.length = 0
      adds.length = 0
    }
    let i = 0
    let j = 0
    while (i < n || j < m) {
      if (i < n && j < m && midA[i] === midB[j]) {
        flush()
        ops.push({ kind: 'same', text: midB[j]!, newAt: start + j })
        i++
        j++
      } else if (j < m && (i >= n || lcs[i * w + j + 1]! >= lcs[(i + 1) * w + j]!)) {
        adds.push({ kind: 'add', text: midB[j]!, newAt: start + j })
        j++
      } else {
        cuts.push({ kind: 'cut', text: midA[i]!, newAt: start + j })
        i++
      }
    }
    flush()
  }

  const shift = endB - endA
  for (let k = endA; k < a.length; k++) ops.push({ kind: 'same', text: a[k]!, newAt: k + shift })
  return ops
}

export function stepsFor(rel: string, before: string | null, after: string): Step[] {
  const newLines = after.split('\n')
  if (before === null) {
    const rows = newLines.slice(0, MAX_ROWS).map((text): Row => ({ kind: 'add', text }))
    return [{ rel, isNew: true, line: 1, rows, more: Math.max(0, newLines.length - MAX_ROWS) }]
  }

  const ops = diff(before.split('\n'), newLines)
  const changed: number[] = []
  ops.forEach((op, k) => op.kind !== 'same' && changed.push(k))

  const steps: Step[] = []
  let k = 0
  while (k < changed.length) {
    const first = changed[k]!
    let lastAt = first
    while (k + 1 < changed.length && changed[k + 1]! - lastAt <= CONTEXT * 2 + 1) lastAt = changed[++k]!
    k++
    const from = Math.max(0, first - CONTEXT)
    const to = Math.min(ops.length - 1, lastAt + CONTEXT)
    const rows = ops.slice(from, to + 1).map(({ kind, text }): Row => ({ kind, text }))
    steps.push({
      rel,
      isNew: false,
      line: ops[first]!.newAt + 1,
      rows: rows.slice(0, MAX_ROWS),
      more: Math.max(0, rows.length - MAX_ROWS),
    })
  }
  return steps
}

// Module variables start over on a reload: a turn in flight loses its capture.
let root = ''
let touched = new Map<string, Touch>()

function relative(path: string) {
  return root && path.startsWith(root + '/') ? path.slice(root.length + 1) : path
}

async function capture<R extends { deny?: unknown; isError?: unknown }>(
  $: EngineInterface,
  path: string,
  run: () => Promise<R>,
): Promise<R> {
  let entry = touched.get(path)
  if (entry === undefined) {
    const before = await readText($, path)
    entry = { before: before ?? null, skip: before === undefined }
    touched.set(path, entry)
  }
  const ran = await run()
  if (ran.deny === undefined && ran.isError !== true && !entry.skip) {
    const after = await readText($, path)
    if (after === undefined || after === null) entry.skip = true
    else entry.after = after
  }
  return ran
}

async function openReplay($: EngineInterface) {
  await update($, index, () => 0)
  const placed = await $.ui.open({ id: PANE, title: 'Replay', focus: true, closeOnEscape: true })
  if (!placed.isPlaced) $.ui.toast(`Replay could not open here: ${placed.reason}`)
}

async function closeReplay($: EngineInterface) {
  await update($, bandTurn, () => null)
  await $.ui.close({ id: PANE })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    root = await $.session.root()
    await $.command.register({
      name: 'replay',
      description: 'Walk through every change Claude made to your files in the last turn',
    })
    return next(e)
  })

  on('command.run', { command: 'replay' }, async $ => {
    const replay = await read($, last)
    if (replay === null || replay.steps.length === 0) return { text: 'Nothing to replay yet.' }
    await openReplay($)
    return { text: `Replaying ${replay.steps.length} changes.` }
  })

  on('tool.call', { tool: 'Edit' }, ($, e, next) => capture($, e.file_path, () => next(e))).catch(
    ($, e, next) => next(e),
  )
  on('tool.call', { tool: 'Write' }, ($, e, next) => capture($, e.file_path, () => next(e))).catch(
    ($, e, next) => next(e),
  )
  on('tool.call', { tool: 'NotebookEdit' }, ($, e, next) =>
    capture($, e.notebook_path, () => next(e)),
  ).catch(($, e, next) => next(e))

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      touched = new Map()
      await update($, bandTurn, () => null)
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    if (!root) root = await $.session.root()

    const steps: Step[] = []
    let files = 0
    for (const [path, entry] of touched) {
      if (entry.skip || entry.after === undefined || entry.after === entry.before) continue
      const found = stepsFor(relative(path), entry.before, entry.after)
      if (found.length > 0) files++
      steps.push(...found)
    }
    touched = new Map()

    if (steps.length > 0) {
      const replay: Replay = { turnId: e.turnId, steps, files }
      await update($, last, () => replay)
      await update($, index, () => 0)
      await update($, bandTurn, () => e.turnId)
    }
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    if (e.props.hasSurvey || e.props.view.agentId !== undefined) return below

    const turnId = await read($, bandTurn)
    const replay = await read($, last)
    if (turnId === null || replay === null || replay.turnId !== turnId) return below

    const { Box, Button, Text } = $.ui.resolve(e)
    const n = replay.steps.length
    const words = `Claude changed ${n} ${n === 1 ? 'thing' : 'things'} in ${replay.files} ${replay.files === 1 ? 'file' : 'files'} `

    return (
      <Box flexDirection="column">
        <Box>
          <Text>{words}</Text>
          <Button key="replay" label="Replay" hotkey="r" variant="primary" onPress={() => void openReplay($)} />
          <Button key="hide" label="Hide" plain dimColor onPress={() => void update($, bandTurn, () => null)} />
        </Box>
        {below}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const replay = await read($, last)
    if (replay === null || replay.steps.length === 0) return <Text dimColor>Nothing to replay yet.</Text>

    const total = replay.steps.length
    const at = Math.min(Math.max(0, await read($, index)), total - 1)
    const step = replay.steps[at]!

    return (
      <Box flexDirection="column">
        <Text bold>
          Change {at + 1} of {total} · {step.rel}
        </Text>
        <Text dimColor>{step.isNew ? 'New file' : `Line ${step.line}`}</Text>
        <Box flexDirection="column" marginTop={1}>
          {step.rows.map(row =>
            row.kind === 'cut' ? (
              <Text color="diffRemoved" strikethrough>
                {row.text || ' '}
              </Text>
            ) : row.kind === 'add' ? (
              <Text color="diffAdded">{row.text || ' '}</Text>
            ) : (
              <Text dimColor>{row.text || ' '}</Text>
            ),
          )}
          {step.more > 0 && <Text dimColor>...and {step.more} more lines</Text>}
        </Box>
        <Box marginTop={1} gap={1}>
          {at > 0 && (
            <Button key="back" label="Back" hotkey="b" onPress={() => void update($, index, i => Math.max(0, i - 1))} />
          )}
          {at < total - 1 && (
            <Button
              key="next"
              label="Next"
              hotkey="n"
              variant="primary"
              autoFocus
              onPress={() => void update($, index, i => Math.min(total - 1, i + 1))}
            />
          )}
          <Button key="done" label="Done" hotkey="d" role="dismiss" autoFocus={at === total - 1 ? true : undefined} onPress={() => void closeReplay($)} />
        </Box>
      </Box>
    )
  })
}
