#!/usr/bin/env node
// Checks built browser files for size, source maps and text that must not ship.
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'max-kb': { type: 'string', default: '250' },
    forbid: { type: 'string', multiple: true, default: [] },
    'allow-maps': { type: 'boolean', default: false },
  },
});
const dir = positionals[0];
const maxKb = Number(values['max-kb']);
if (!dir || !(maxKb > 0)) {
  console.error('Usage: bundle-check.mjs <build folder> [--max-kb 250] [--forbid text] [--allow-maps]');
  process.exit(2);
}

const files = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile())
  .map((e) => join(e.parentPath ?? e.path, e.name));
const assets = files.filter((f) => ['.js', '.mjs', '.css'].includes(extname(f)));
if (assets.length === 0) {
  console.error(`No JavaScript or CSS found in ${dir}. Build first, or check the folder.`);
  process.exit(2);
}

const problems = [];
if (!values['allow-maps']) {
  for (const f of files.filter((f) => f.endsWith('.map'))) problems.push(`${relative(dir, f)}: source map would be public`);
}
const sizes = assets.map((f) => {
  const data = readFileSync(f);
  const text = data.toString('utf8');
  values.forbid.forEach((word, i) => {
    if (text.includes(word)) problems.push(`${relative(dir, f)}: contains forbidden text #${i + 1}`);
  });
  const kb = gzipSync(data).length / 1024;
  if (kb > maxKb) problems.push(`${relative(dir, f)}: ${kb.toFixed(1)} KB gzipped, limit ${maxKb}`);
  return [relative(dir, f), kb];
}).sort((a, b) => b[1] - a[1]);

console.log('Largest files, gzipped:');
for (const [name, kb] of sizes.slice(0, 5)) console.log(`  ${kb.toFixed(1).padStart(8)} KB  ${name}`);
console.log(problems.length ? `\nProblems:\n${problems.map((p) => `  ${p}`).join('\n')}` : '\nNo problems found.');
process.exit(problems.length ? 1 : 0);
