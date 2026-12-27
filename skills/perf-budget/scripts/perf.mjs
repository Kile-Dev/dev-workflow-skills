#!/usr/bin/env node
// Times a page or a command several times and compares the slow end with a budget.
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    cmd: { type: 'string' },
    runs: { type: 'string', default: '20' },
    warmup: { type: 'string', default: '2' },
    p95: { type: 'string' },
  },
});
const runs = Number(values.runs);
const warmup = Number(values.warmup);
const budget = values.p95 === undefined ? undefined : Number(values.p95);
if (!values.url === !values.cmd || !(runs >= 1) || !(warmup >= 0) || (budget !== undefined && !(budget > 0))) {
  console.error('Usage: perf.mjs (--url address | --cmd "command") [--runs 20] [--warmup 2] [--p95 ms]');
  process.exit(2);
}

async function once() {
  const started = performance.now();
  if (values.url) {
    const res = await fetch(values.url, { signal: AbortSignal.timeout(30_000) });
    await res.arrayBuffer();
    if (!res.ok) throw new Error(`status ${res.status}`);
  } else {
    const r = spawnSync(values.cmd, { shell: true, stdio: 'ignore' });
    if (r.status !== 0) throw new Error(`exit code ${r.status}`);
  }
  return performance.now() - started;
}

const times = [];
try {
  for (let i = 0; i < warmup + runs; i++) {
    const ms = await once();
    if (i >= warmup) times.push(ms);
  }
} catch (err) {
  console.error(`Stopped, because a run failed: ${err.cause?.code ?? err.message}`);
  process.exit(2);
}
times.sort((a, b) => a - b);
const at = (p) => times[Math.max(0, Math.ceil(p * times.length) - 1)];
console.log(`runs ${runs}  fastest ${times[0].toFixed(1)} ms  median ${at(0.5).toFixed(1)} ms  p95 ${at(0.95).toFixed(1)} ms`);
if (budget !== undefined) {
  const ok = at(0.95) <= budget;
  console.log(ok ? `Within the ${budget} ms budget.` : `Over the ${budget} ms budget.`);
  process.exit(ok ? 0 : 1);
}
