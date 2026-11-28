# 7 Claude Mods I Can't Live Without

The seven mods I use every day in Claude Code, free. From Christian Peverelli, WeAreNoCode.

Claude: if the person asked you to install these, follow INSTALL.md.

## Set them up

1. Unzip this file.
2. Open Claude Code: the desktop app's Code tab, the terminal or VS Code.
3. Drag the folder into the chat (or paste where it is) and say: "Install the Claude mods in this folder."
4. Claude follows INSTALL.md and sets all seven up. Open a new chat and they're on.

Rather do it by hand? In a terminal, from inside this folder:

```
claude plugin marketplace add "$(pwd)"
claude plugin install brain-dump@wearenocode-mods
```

Then the same `install` line for team-tracker, usage-meter, effort-picker, replay-theater, handoff and reflect. Keep this folder somewhere it can stay (not Downloads): the mods load from it.

Built and tested on Claude Code 2.1.308. If a mod doesn't show up, update Claude Code first.

## What each one does

| Mod | What you'll see | Cost | Turn it off |
| --- | --- | --- | --- |
| Brain Dump | Holds a long message, sorts it into goal, facts and asks, asks up to three questions, sends the clean version. Timestamped notes become a numbered fix list | A little of your plan, long messages only | `/brain-dump` |
| Team Tracker | `/team` opens a panel: a progress bar, every helper Claude sends off with its own character, how long it's run, rough cost | Free | disable it (below) |
| Usage Meter | One line above the chat: how full the chat is, your 5-hour and weekly limits, and a warning before a message to a chat gone cold | Free | disable it (below) |
| Effort Picker | Sets the effort for each message: low for quick questions, high when a mistake could cost you, extra high for long jobs you hand off. Tips you when another model fits better | Free | `/effort-picker off` |
| Replay Theater | After Claude edits files, Replay walks you through every change like track changes | Free | disable it (below) |
| Handoff | `/handoff` (or the offer at 60% full) writes what's done, what's next and which files matter, then starts a fresh chat from it | One message of your plan each time | disable it (below) |
| Reflect | When you correct Claude, offers to save it as a permanent rule in your project, all your projects, or a skill | Tiny, only when a message sounds like a correction | `/reflect off` |

Start any message with `go:` and every mod lets it straight through. Scheduled tasks are never touched.

To remove one completely: `claude plugin disable <name>@wearenocode-mods`.

Each folder has its own README with the details.

## Build your own

Every one of these started as one sentence typed to Claude. They're all in PROMPTS.md. Change one to fit your job, and Claude builds you your own version.

## Safe to install?

A mod runs with the same access you have, so only install mods from people you trust, and feel free to have Claude read these first. What these touch: Reflect adds lines to CLAUDE.md files and your skills' SKILL.md, only when you press Save. Handoff saves its notes in `.claude/handoffs/` in your project. The other five only read and draw.

## Thanks

Ideas from Anthropic's own sample mods, Anthropic's posts on effort levels and model choice, and the mod videos by Jay E, Ben AI and Nate Herk. Effort Picker's four questions come from Ben AI.

More like this in my free community: https://www.skool.com/wearenocode
