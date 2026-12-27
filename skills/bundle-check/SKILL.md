---
name: bundle-check
description: Check what a web build actually sends to the browser, covering file size, public source maps and server-only text. Use after a production build or when a page gets heavier.
---

# Bundle check

1. Make a production build and find the folder of files served to browsers.
2. Run `node "${CLAUDE_SKILL_DIR}/scripts/bundle-check.mjs" <folder> --max-kb 250`.
3. Add `--forbid "text"` for anything that must stay on the server, such as the name of a server-only variable. Repeat it for more than one.

Pass names, never real secret values: command lines end up in shell history.

For an oversized file, find which import brought the weight in before suggesting a fix. For forbidden text, trace which browser file imports the server code. Use `--allow-maps` only when source maps are public on purpose.
