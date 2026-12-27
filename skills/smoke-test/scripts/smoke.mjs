#!/usr/bin/env node
// Sends read-only requests to a running site and checks each answer.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { base: { type: 'string' } } });
const config = JSON.parse(readFileSync(positionals[0] ?? 'smoke.json', 'utf8'));
const base = values.base ?? config.base;
if (!base || !config.checks?.length) {
  console.error('The config needs a base address and at least one check.');
  process.exit(2);
}

let failed = 0;
for (const check of config.checks) {
  const want = check.status ?? 200;
  const reasons = [];
  const started = performance.now();
  try {
    const res = await fetch(new URL(check.path, base), {
      redirect: 'manual',
      signal: AbortSignal.timeout(check.timeoutMs ?? 10_000),
    });
    const body = await res.text();
    if (res.status !== want) reasons.push(`status ${res.status}, expected ${want}`);
    if (check.contains && !body.includes(check.contains)) reasons.push('expected text is missing');
    for (const h of check.headers ?? []) if (!res.headers.has(h)) reasons.push(`header ${h} is missing`);
  } catch (err) {
    reasons.push(err.cause?.code ?? err.name);
  }
  if (reasons.length) failed++;
  const ms = Math.round(performance.now() - started);
  console.log(`${reasons.length ? 'FAIL' : 'PASS'}  ${check.path} (${ms} ms)${reasons.length ? `: ${reasons.join('; ')}` : ''}`);
}
console.log(`\n${config.checks.length - failed} of ${config.checks.length} passed.`);
process.exit(failed ? 1 : 0);
