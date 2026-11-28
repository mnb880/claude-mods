# Install these mods (instructions for Claude)

The person gave you this folder, or the zip it came in, and wants the seven mods in it installed in their Claude Code. Do exactly this, and change nothing else on their computer.

1. If you were given the zip, unzip it.
2. Move the `wearenocode-claude-mods` folder to a place it can stay: `~/.claude/wearenocode-claude-mods` (on Windows, `%USERPROFILE%\.claude\wearenocode-claude-mods`). The mods load from this folder, so it must not stay in Downloads, where it gets cleaned out. If that folder already exists, replace it with this one.
3. Add the folder as a mod store:
   `claude plugin marketplace add "<full path to the folder>"`
   If it says `wearenocode-mods` already exists, run `claude plugin marketplace update wearenocode-mods` instead.
4. Install all seven, one command each:
   `claude plugin install brain-dump@wearenocode-mods`
   `claude plugin install team-tracker@wearenocode-mods`
   `claude plugin install usage-meter@wearenocode-mods`
   `claude plugin install effort-picker@wearenocode-mods`
   `claude plugin install replay-theater@wearenocode-mods`
   `claude plugin install handoff@wearenocode-mods`
   `claude plugin install reflect@wearenocode-mods`
5. Check with `claude plugin list` that all seven show as enabled.
6. Tell the person, in plain words:
   - They're installed for every project.
   - Open a new chat (or type `/reload-plugins`) to switch them on.
   - One line on each of the seven, from README.md.
   - How to turn one off: `claude plugin disable <name>@wearenocode-mods`, or the mod's own switch listed in README.md.

If a command fails because Claude Code is too old, tell them to update Claude Code first (these were built on version 2.1.308). Don't try other ways around it.
