#!/usr/bin/env node
// Checks numbered SQL migrations and moves a clashing one to the next free number.
import { existsSync, readdirSync, renameSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { renumber: { type: 'string' }, apply: { type: 'boolean', default: false } },
});
const dir = positionals[0];
if (!dir) {
  console.error('Usage: migrations.mjs <folder> [--renumber file.sql [--apply]]');
  process.exit(2);
}

const shape = /^(\d+)([_-].+\.sql)$/;
const names = readdirSync(dir).filter((n) => n.endsWith('.sql')).sort();
const numbered = names.map((n) => [n, n.match(shape)]).filter(([, m]) => m);
const max = Math.max(0, ...numbered.map(([, m]) => Number(m[1])));
const width = Math.max(4, ...numbered.map(([, m]) => m[1].length));
const next = String(max + 1).padStart(width, '0');

if (values.renumber) {
  const from = basename(values.renumber);
  const match = from.match(shape);
  if (!match || !existsSync(join(dir, from))) {
    console.error(`${from} is not a numbered migration in ${dir}.`);
    process.exit(2);
  }
  const to = `${next}${match[2]}`;
  if (values.apply) renameSync(join(dir, from), join(dir, to));
  console.log(`${values.apply ? 'Renamed' : 'Would rename'} ${from} to ${to}`);
  process.exit(0);
}

const problems = names.filter((n) => !shape.test(n)).map((n) => `${n}: no number at the start`);
const byNumber = new Map();
for (const [name, m] of numbered) {
  const n = Number(m[1]);
  byNumber.set(n, [...(byNumber.get(n) ?? []), name]);
}
for (const [n, group] of byNumber) if (group.length > 1) problems.push(`number ${n} is used by ${group.join(', ')}`);
const ordered = [...byNumber.keys()].sort((a, b) => a - b);
ordered.forEach((n, i) => {
  if (i && n !== ordered[i - 1] + 1) problems.push(`gap between ${ordered[i - 1]} and ${n}`);
});

console.log(`${names.length} migrations. Next free number: ${next}`);
for (const p of problems) console.log(`PROBLEM  ${p}`);
process.exit(problems.length ? 1 : 0);
