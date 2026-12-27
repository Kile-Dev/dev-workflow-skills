# Dev workflow skills

Ten [Claude Code](https://claude.com/claude-code) skills and four shortcuts for shipping and looking after a web app. The scripts use only Node.js, with nothing else to install.

These are generic versions of the kinds of workflows I use on a private project. They were written from scratch for this repository with Claude Code and contain no code or data from that project.

## Skills

| Skill | What it does | What it demonstrates |
| --- | --- | --- |
| [preflight](skills/preflight/SKILL.md) | Runs all release checks and gives a go or no-go | Release discipline |
| [secret-scan](skills/secret-scan/SKILL.md) | Finds keys, tokens and private words before they are shared | Security awareness |
| [bundle-check](skills/bundle-check/SKILL.md) | Checks what a web build sends to the browser | Front-end performance and safety |
| [smoke-test](skills/smoke-test/SKILL.md) | Confirms key pages work after a deploy | Deployment checks |
| [migration-order](skills/migration-order/SKILL.md) | Finds and fixes clashing migration numbers | Database change management |
| [backup-check](skills/backup-check/SKILL.md) | Compares a restored backup with the original counts | Disaster recovery |
| [demo-seed](skills/demo-seed/SKILL.md) | Makes repeatable, fake sample data | Privacy-safe testing and demos |
| [perf-budget](skills/perf-budget/SKILL.md) | Times a page or command against a limit | Performance measurement |
| [flaky-tests](skills/flaky-tests/SKILL.md) | Tells a flaky test from a broken one | Test reliability |
| [daily-brief](skills/daily-brief/SKILL.md) | Summarizes recent work across repositories | Automation |

## Shortcuts

| Shortcut | What it runs |
| --- | --- |
| `/dev-workflow-skills:ship-check` | Secret scan, preflight and bundle check |
| `/dev-workflow-skills:db-check` | Migration order and backup check |
| `/dev-workflow-skills:speed-check` | Performance budget |
| `/dev-workflow-skills:morning` | Daily brief |

## Try it

You need Node.js 22 or newer and Claude Code. Download this repository, then start Claude Code with it:

```bash
claude --plugin-dir ./dev-workflow-skills
```

Run the tests from inside the repository:

```bash
npm test
```

## Design choices

- **Checks report; people decide.** No script deploys, pushes or deletes. The only one that changes a file previews the change first.
- **No silent passes.** A check with nothing to check stops with an error.
- **Secrets stay hidden.** The scanner prints where a match is, never the value.
