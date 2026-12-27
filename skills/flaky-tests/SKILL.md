---
name: flaky-tests
description: Find out whether a failing test is flaky or truly broken, then fix the cause. Use when a test passes sometimes, or fails only in CI.
---

# Flaky tests

1. Narrow it down to one test file, then run `node "${CLAUDE_SKILL_DIR}/scripts/flaky.mjs" --cmd "npm test -- path/to/file" --runs 10`.
2. If it is BROKEN, treat it as an ordinary bug.
3. If it is FLAKY, look for shared data between tests, dependence on test order, real clocks or time zones, random values, fixed waits, and ports or files used by parallel runs.
4. If it is STABLE alone but fails in the full suite, repeat the full suite. The cause is probably another test.
5. Fix the cause, then repeat with more runs than it took to see the failure.

Do not hide the problem with automatic retries, longer waits or a skipped test. A stable result means no failure was seen in that many runs, not that failure is impossible.
