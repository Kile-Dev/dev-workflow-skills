---
name: demo-seed
description: Make realistic but completely fake, repeatable data for demos, screenshots and tests. Use when an app needs sample records or real data must not be shown.
---

# Demo seed

1. Read the project's schema and write a `shape.json` with the tables the demo needs. List a table before any table that refers to it.
2. Run `node "${CLAUDE_SKILL_DIR}/scripts/seed.mjs" shape.json --seed 1 > demo-data.json`.
3. Load the result with the project's own database code, so its normal rules still apply.

```json
{
  "teams": { "count": 3, "fields": { "id": "id", "plan": { "oneOf": ["free", "pro"] } } },
  "users": { "count": 20, "fields": { "id": "id", "name": "name", "email": "email", "teamId": { "ref": "teams" } } }
}
```

Field types: `id`, `name`, `email`, `phone`, `date`, `bool`, `{ "oneOf": [...] }`, `{ "int": [min, max] }`, `{ "ref": "table" }`.

Never copy real customer records to use as samples. Before loading, confirm that the target is a local or demo database.
