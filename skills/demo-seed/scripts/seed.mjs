#!/usr/bin/env node
// Makes fake but repeatable demo data: the same seed always gives the same rows.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { seed: { type: 'string', default: '1' } },
});
if (!positionals[0]) {
  console.error('Usage: seed.mjs <shape.json> [--seed 1]');
  process.exit(2);
}
const shape = JSON.parse(readFileSync(positionals[0], 'utf8'));

let state = Number(values.seed) >>> 0;
function random() { // mulberry32
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min, max) => min + Math.floor(random() * (max - min + 1));
const pick = (list) => list[int(0, list.length - 1)];
const first = ['Alex', 'Blair', 'Casey', 'Devon', 'Emery', 'Finley', 'Harper', 'Jordan', 'Morgan', 'Riley'];
const last = ['Ash', 'Brook', 'Cedar', 'Dale', 'Field', 'Grove', 'Lake', 'Reed', 'Stone', 'Vale'];

const out = {};
function value(kind, row) {
  if (kind === 'id') return row + 1;
  if (kind === 'name') return `${pick(first)} ${pick(last)}`;
  if (kind === 'email') return `person${row + 1}@example.com`;
  if (kind === 'phone') return `555-01${String(int(0, 99)).padStart(2, '0')}`;
  if (kind === 'date') return new Date(Date.UTC(2025, 0, int(1, 365))).toISOString().slice(0, 10);
  if (kind === 'bool') return random() < 0.5;
  if (kind?.oneOf) return pick(kind.oneOf);
  if (kind?.int) return int(...kind.int);
  if (kind?.ref) {
    if (!out[kind.ref]?.length) throw new Error(`"${kind.ref}" must be listed earlier and have rows`);
    return pick(out[kind.ref]).id;
  }
  throw new Error(`Unknown field type: ${JSON.stringify(kind)}`);
}

try {
  for (const [table, { count, fields }] of Object.entries(shape)) {
    out[table] = Array.from({ length: count }, (_, row) =>
      Object.fromEntries(Object.entries(fields).map(([name, kind]) => [name, value(kind, row)])));
  }
} catch (err) {
  console.error(err.message);
  process.exit(2);
}
console.log(JSON.stringify(out, null, 2));
