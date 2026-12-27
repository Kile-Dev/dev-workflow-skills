---
name: preflight
description: Run all release checks at once and give a clear go or no-go. Use before a deploy, a release, or merging to the main branch.
---

# Preflight

1. Look for `preflight.json` in the project root. If there is none, propose one using the project's own build, type check, lint and test commands, and ask before saving it.
2. Run `node "${CLAUDE_SKILL_DIR}/scripts/preflight.mjs" preflight.json`.
3. Report the result. For each failure, give the likely cause and the smallest fix.

```json
{
  "branch": "main",
  "requireClean": true,
  "steps": [
    { "name": "types", "run": "npx tsc --noEmit" },
    { "name": "tests", "run": "npm test" },
    { "name": "lint", "run": "npm run lint", "required": false }
  ]
}
```

Steps with `"required": false` warn without blocking. Exit code 0 means ready, 1 means blocked, 2 means the config is missing or empty.

Never deploy as part of this skill, and never remove a failing step to get a pass.
