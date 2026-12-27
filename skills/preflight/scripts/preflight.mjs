#!/usr/bin/env node
// Runs every release check in a config file and reports them together.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const file = process.argv[2] ?? 'preflight.json';
let config;
try {
  config = JSON.parse(readFileSync(file, 'utf8'));
} catch (err) {
  console.error(`Cannot read ${file}: ${err.message}`);
  process.exit(2);
}

const results = [];
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });

if (config.requireClean) {
  const r = git('status', '--porcelain');
  results.push({ name: 'clean working tree', ok: r.status === 0 && r.stdout === '', required: true });
}
if (config.branch) {
  const r = git('branch', '--show-current');
  results.push({ name: `on branch ${config.branch}`, ok: r.stdout?.trim() === config.branch, required: true });
}
for (const step of config.steps ?? []) {
  const started = Date.now();
  const r = spawnSync(step.run, { shell: true, encoding: 'utf8', timeout: step.timeoutMs });
  results.push({
    name: step.name,
    ok: r.status === 0,
    required: step.required !== false,
    ms: Date.now() - started,
    output: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim(),
  });
}

if (results.length === 0) {
  console.error('No checks configured, so nothing was verified.');
  process.exit(2);
}
for (const r of results) {
  const mark = r.ok ? 'PASS' : r.required ? 'FAIL' : 'WARN';
  console.log(`${mark}  ${r.name}${r.ms === undefined ? '' : ` (${r.ms} ms)`}`);
  if (!r.ok && r.output) console.log(r.output.split('\n').slice(-15).map((l) => `      ${l}`).join('\n'));
}
const blocked = results.some((r) => !r.ok && r.required);
console.log(blocked ? '\nNot ready to release.' : '\nReady to release.');
process.exit(blocked ? 1 : 0);
