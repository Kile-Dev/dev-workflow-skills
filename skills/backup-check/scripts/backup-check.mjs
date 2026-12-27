#!/usr/bin/env node
// Compares row counts recorded at backup time with a restored copy.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'max-age-hours': { type: 'string', default: '26' } },
});
if (positionals.length !== 2) {
  console.error('Usage: backup-check.mjs <expected.json> <restored.json> [--max-age-hours 26]');
  process.exit(2);
}
const [expected, restored] = positionals.map((f) => JSON.parse(readFileSync(f, 'utf8')));
const tables = Object.entries(expected.tables ?? {});
if (tables.length === 0) {
  console.error('The expected file lists no tables, so nothing was verified.');
  process.exit(2);
}

const problems = [];
const age = (Date.now() - Date.parse(expected.takenAt)) / 3_600_000;
if (Number.isNaN(age)) problems.push('takenAt is missing or is not a date');
else if (age < 0) problems.push('takenAt is in the future');
else if (age > Number(values['max-age-hours'])) problems.push(`backup is ${age.toFixed(1)} hours old`);

for (const [name, rows] of tables) {
  const got = restored.tables?.[name];
  if (got === undefined) problems.push(`${name}: missing from the restored copy`);
  else if (got !== rows) problems.push(`${name}: ${got} rows restored, expected ${rows}`);
}
for (const name of Object.keys(restored.tables ?? {})) {
  if (!(name in expected.tables)) problems.push(`${name}: not in the backup record`);
}

for (const p of problems) console.log(`PROBLEM  ${p}`);
console.log(problems.length ? `${problems.length} problems found.` : `${tables.length} tables match.`);
process.exit(problems.length ? 1 : 0);
