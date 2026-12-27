---
name: backup-check
description: Prove that a database backup can be restored by comparing a restored copy with what was backed up. Use for restore drills or when asked whether backups work.
---

# Backup check

A backup that has never been restored is only a hope. This skill tests the restore.

1. When the backup is taken, record each table's row count as `expected.json`.
2. Restore into a **new, empty, separate** database. Never restore over a live one.
3. Record the restored counts in the same shape as `restored.json`.
4. Run `node "${CLAUDE_SKILL_DIR}/scripts/backup-check.mjs" expected.json restored.json`.
5. Report the result and how long the restore took. Ask before deleting the test copy.

```json
{ "takenAt": "2026-01-01T03:00:00Z", "tables": { "users": 120, "orders": 4510 } }
```

Take the counts inside the same transaction or snapshot as the backup, or normal activity will look like data loss. Matching counts show that rows arrived, not that every value is right, so also open a few records by hand.
