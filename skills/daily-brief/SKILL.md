---
name: daily-brief
description: Summarize recent work across local Git repositories and suggest where to pick up. Use at the start of the day, after a break, or on a schedule.
---

# Daily brief

1. Run `node "${CLAUDE_SKILL_DIR}/scripts/brief.mjs" <repo> [<repo> ...] --hours 24`. On a Monday, use `--hours 72`.
2. Write at most ten lines: what was finished, what is still open, and one suggested first step.
3. Put risks first, such as many uncommitted files or work that was never pushed.

Use only what the script reports. If there were no commits, say so.

The script only reads and never contacts a server, so unpushed counts reflect the last fetch. When run on a schedule, do not commit, push or message anyone.
