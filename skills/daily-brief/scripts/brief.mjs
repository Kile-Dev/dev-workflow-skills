#!/usr/bin/env node
// Summarizes recent local Git work. Reads only; contacts nothing.
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { hours: { type: 'string', default: '24' } },
});
const hours = Number(values.hours);
if (!(hours > 0)) {
  console.error('Usage: brief.mjs [repo ...] [--hours 24]');
  process.exit(2);
}

let unreadable = 0;
console.log(`# Brief for the last ${hours} hours`);
for (const repo of positionals.length ? positionals : ['.']) {
  const git = (...args) => {
    const r = spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trimEnd() : null;
  };
  console.log(`\n## ${basename(resolve(repo))}`);
  const status = git('status', '--porcelain');
  if (status === null) {
    unreadable++;
    console.log('- Not a readable Git repository');
    continue;
  }
  const lines = (text) => (text ? text.split('\n') : []);
  const commits = lines(git('log', `--since=${hours} hours ago`, '--format=%h %s'));
  const unpushed = git('rev-list', '--count', '@{upstream}..HEAD');
  console.log(`- Branch: ${git('branch', '--show-current') || 'none checked out'}`);
  console.log(`- Uncommitted files: ${lines(status).length}`);
  console.log(`- Unpushed commits: ${unpushed ?? 'unknown, no upstream branch'}`);
  console.log(`- Recent commits: ${commits.length}`);
  for (const c of commits) console.log(`  - ${c}`);
}
process.exit(unreadable ? 1 : 0);
