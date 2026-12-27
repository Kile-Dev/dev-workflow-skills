---
name: smoke-test
description: Quickly confirm that a running site answers correctly on its most important pages. Use right after a deploy or after starting a local server.
---

# Smoke test

1. Look for `smoke.json`. If there is none, propose one covering the home page, the health check, sign-in, and one private page that must refuse signed-out visitors.
2. Run `node "${CLAUDE_SKILL_DIR}/scripts/smoke.mjs" smoke.json`. Add `--base <address>` to test another copy of the site.
3. Report failures first.

```json
{
  "base": "http://localhost:3000",
  "checks": [
    { "path": "/", "contains": "Welcome", "headers": ["content-security-policy"] },
    { "path": "/health" },
    { "path": "/account", "status": 307 }
  ]
}
```

Redirects are not followed, so a private page can be tested for the redirect itself. Only GET requests are sent. Ask before testing a site the user has not named.
