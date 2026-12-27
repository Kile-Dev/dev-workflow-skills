---
name: secret-scan
description: Check staged changes or a folder for passwords, keys, tokens and private words. Use before a commit, a push, or making a repository public.
---

# Secret scan

- Staged changes: `node "${CLAUDE_SKILL_DIR}/scripts/secret-scan.mjs"`
- A whole folder: `node "${CLAUDE_SKILL_DIR}/scripts/secret-scan.mjs" --path .`
- Also block private words, such as client or project names: add `--words /path/outside/the/repo/words.txt`, with one word per line.

The script prints the file, line and rule. It never prints the matched value, and you must not repeat it either.

For each finding, decide whether it is a real secret or a false alarm and say why. A real secret that was ever committed must be replaced at its provider, because deleting the line leaves it in the history.

Limits: this matches known patterns, checks current content rather than past commits, and skips binary files. A clean result lowers the risk but does not prove there are no secrets. Keep the words file out of the repository.
