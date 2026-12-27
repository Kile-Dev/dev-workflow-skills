#!/usr/bin/env node
// Finds likely secrets and private words. Prints where they are, never what they are.
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { path: { type: 'string' }, words: { type: 'string' } } });

const rules = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['Stripe live key', /\b[sr]k_live_[A-Za-z0-9]{16,}/],
  ['API key', /\bsk-[A-Za-z0-9_-]{24,}/],
  ['password in URL', /\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:[^\s:/@$]+@/i],
  ['assigned secret', /(?:password|passwd|secret|api_?key|access_?token)["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i],
];
if (values.words) {
  for (const word of readFileSync(values.words, 'utf8').split('\n').map((w) => w.trim()).filter(Boolean)) {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    rules.push(['private word', new RegExp(`(?<![A-Za-z0-9])${safe}(?![A-Za-z0-9])`, 'i')]);
  }
}

const skip = new Set(['.git', 'node_modules']);
function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

const git = (...args) => execFileSync('git', args, { maxBuffer: 1 << 28 });
const files = values.path
  ? [...walk(values.path)].map((file) => [relative(values.path, file), () => readFileSync(file)])
  : git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')
      .toString().split('\0').filter(Boolean)
      .map((name) => [name, () => git('show', `:${name}`)]);

let found = 0;
let skipped = 0;
for (const [name, read] of files) {
  for (const [rule, pattern] of rules) {
    if (pattern.test(name)) { found++; console.log(`${name}  ${rule} in file name`); }
  }
  const data = read();
  if (data.includes(0)) { skipped++; continue; }
  data.toString('utf8').split('\n').forEach((line, i) => {
    for (const [rule, pattern] of rules) {
      if (pattern.test(line)) { found++; console.log(`${name}:${i + 1}  ${rule}`); }
    }
  });
}
console.log(`${files.length} files checked, ${skipped} binary files skipped, ${found} findings.`);
process.exit(found ? 1 : 0);
