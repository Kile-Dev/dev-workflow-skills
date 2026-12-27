---
name: migration-order
description: Find clashing, missing or badly named database migration numbers and fix clashes safely. Use when adding a migration or merging branches that each added one.
---

# Migration order

1. Check: `node "${CLAUDE_SKILL_DIR}/scripts/migrations.mjs" <folder>`
2. Preview a fix: add `--renumber <file.sql>`.
3. After the user agrees, add `--apply`.

**Never rename a migration that has already run on any shared database.** The database remembers it by name or number and may try to run it again. Before applying, check which of the two clashing files has run. If you cannot tell, ask.

After renaming, search the project for the old file name, then run the migrations on an empty database to prove the order works. Gaps are worth explaining but are often harmless, so do not renumber files only to close one.
