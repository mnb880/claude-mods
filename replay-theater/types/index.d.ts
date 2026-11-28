export type Row = { kind: 'same' | 'cut' | 'add'; text: string }

export type Step = { rel: string; isNew: boolean; line: number; rows: Row[]; more: number }

export type Replay = { turnId: string; steps: Step[]; files: number }

declare module 'claude-code' {
  interface PluginState {
    'replay-theater': { last: Replay | null; bandTurn: string | null; index: number }
  }
}
