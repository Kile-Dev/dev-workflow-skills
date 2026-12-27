---
name: perf-budget
description: Measure how fast a page or command is and hold it to a time limit. Use when something feels slow, before and after an optimization, or to catch slowdowns.
---

# Performance budget

- A page: `node "${CLAUDE_SKILL_DIR}/scripts/perf.mjs" --url http://localhost:3000 --runs 20 --p95 300`
- A command: `node "${CLAUDE_SKILL_DIR}/scripts/perf.mjs" --cmd "npm run build" --runs 5 --p95 60000`

1. Measure first and write the numbers down.
2. Find the slow part before changing anything.
3. Make one change, then measure again on the same machine with the same settings.
4. Report the median and p95 from before and after. If the difference is smaller than the normal spread between runs, say it is not a proven gain.

Use a production build and a realistic amount of data. Page times cover the server's answer only, not drawing the page in a browser. Requests go one at a time, so this is not a load test. Ask before repeatedly requesting a live site.
