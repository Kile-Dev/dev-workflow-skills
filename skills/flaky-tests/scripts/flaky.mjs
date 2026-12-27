#!/usr/bin/env node
// Repeats a test command to tell a flaky test from a broken one.
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { cmd: { type: 'string' }, runs: { type: 'string', default: '10' } } });
const runs = Number(values.runs);
if (!values.cmd || !(runs >= 2)) {
  console.error('Usage: flaky.mjs --cmd "test command" [--runs 10]');
  process.exit(2);
}

let failures = 0;
let sample = '';
for (let i = 1; i <= runs; i++) {
  const r = spawnSync(values.cmd, { shell: true, encoding: 'utf8', maxBuffer: 1 << 28 });
  const ok = r.status === 0;
  if (!ok) {
    failures++;
    sample ||= `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
  }
  console.log(`run ${i}: ${ok ? 'pass' : 'FAIL'}`);
}
const verdict = failures === 0 ? 'STABLE' : failures === runs ? 'BROKEN' : 'FLAKY';
console.log(`\n${verdict}: ${failures} of ${runs} runs failed.`);
if (sample) console.log(`\nFirst failure:\n${sample.split('\n').slice(-25).join('\n')}`);
process.exit(failures ? 1 : 0);
