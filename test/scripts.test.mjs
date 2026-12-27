import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills');
const temp = () => mkdtempSync(join(tmpdir(), 'skills-test-'));
const put = (dir, name, data) => {
  const file = join(dir, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  return file;
};
const run = (script, args = [], cwd = temp()) => new Promise((done) => {
  const child = spawn(process.execPath, [join(root, script), ...args], { cwd });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => done({ code, out }));
});
const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
};
async function site(t) {
  const server = createServer((req, res) => {
    if (req.url === '/private') return res.writeHead(307, { location: '/' }).end();
    if (req.url === '/') return res.end('Welcome');
    res.writeHead(404).end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
}

test('preflight blocks on required failures, warns on optional ones, rejects empty configs', async () => {
  const s = 'preflight/scripts/preflight.mjs';
  const dir = temp();
  const good = { name: 'good', run: 'exit 0' };
  assert.equal((await run(s, [put(dir, 'a.json', { steps: [good, { name: 'meh', run: 'exit 1', required: false }] })])).code, 0);
  assert.equal((await run(s, [put(dir, 'b.json', { steps: [good, { name: 'bad', run: 'exit 1' }] })])).code, 1);
  assert.equal((await run(s, [put(dir, 'c.json', {})])).code, 2);
});

test('preflight checks for a clean tree and the right branch', async () => {
  const s = 'preflight/scripts/preflight.mjs';
  const dir = temp();
  git(dir, 'init', '-q', '-b', 'main');
  put(dir, 'preflight.json', { requireClean: true, branch: 'main' });
  assert.equal((await run(s, [], dir)).code, 1);
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'start');
  assert.equal((await run(s, [], dir)).code, 0);
  git(dir, 'checkout', '-qb', 'other');
  assert.equal((await run(s, [], dir)).code, 1);
});

test('secret-scan finds secrets and private words without printing them', async () => {
  const s = 'secret-scan/scripts/secret-scan.mjs';
  const secret = 'AKIA' + 'A1B2C3D4E5F6G7H8';
  const dir = temp();
  const words = put(temp(), 'words.txt', 'Bluebird\n');
  put(dir, 'ok.txt', 'nothing here');
  assert.equal((await run(s, ['--path', dir, '--words', words])).code, 0);
  put(dir, 'bad.txt', `first\n${secret}\nthe bluebird project`);
  const r = await run(s, ['--path', dir, '--words', words]);
  assert.equal(r.code, 1);
  assert.match(r.out, /bad\.txt:2 {2}AWS access key/);
  assert.match(r.out, /bad\.txt:3 {2}private word/);
  assert.ok(!r.out.includes(secret) && !/bluebird/i.test(r.out));
});

test('secret-scan ignores the path above the scanned folder', async () => {
  const s = 'secret-scan/scripts/secret-scan.mjs';
  const parent = temp();
  const words = put(temp(), 'words.txt', 'Bluebird\n');
  put(parent, 'bluebird/repo/ok.txt', 'nothing here');
  assert.equal((await run(s, ['--path', join(parent, 'bluebird/repo'), '--words', words])).code, 0);
  put(parent, 'bluebird/repo/bluebird.txt', 'nothing here');
  assert.equal((await run(s, ['--path', join(parent, 'bluebird/repo'), '--words', words])).code, 1);
});

test('secret-scan reads the staged version, even from a subfolder', async () => {
  const s = 'secret-scan/scripts/secret-scan.mjs';
  const dir = temp();
  git(dir, 'init', '-q');
  put(dir, 'sub/a.txt', 'AKIA' + 'A1B2C3D4E5F6G7H8');
  git(dir, 'add', '.');
  put(dir, 'sub/a.txt', 'cleaned but not staged');
  assert.equal((await run(s, [], dir)).code, 1);
  assert.equal((await run(s, [], join(dir, 'sub'))).code, 1);
});

test('bundle-check reports size, maps and forbidden text', async () => {
  const s = 'bundle-check/scripts/bundle-check.mjs';
  const dir = temp();
  assert.equal((await run(s, [dir])).code, 2);
  put(dir, 'js/app.js', 'const a = "SERVER_ONLY";');
  assert.equal((await run(s, [dir])).code, 0);
  assert.equal((await run(s, [dir, '--forbid', 'SERVER_ONLY'])).code, 1);
  assert.equal((await run(s, [dir, '--max-kb', '0.001'])).code, 1);
  put(dir, 'js/app.js.map', '{}');
  assert.equal((await run(s, [dir])).code, 1);
  assert.equal((await run(s, [dir, '--allow-maps'])).code, 0);
});

test('smoke-test checks status, text and redirects', async (t) => {
  const s = 'smoke-test/scripts/smoke.mjs';
  const base = await site(t);
  const dir = temp();
  const good = put(dir, 'good.json', { base, checks: [{ path: '/', contains: 'Welcome' }, { path: '/private', status: 307 }] });
  assert.equal((await run(s, [good])).code, 0);
  const bad = put(dir, 'bad.json', { base, checks: [{ path: '/', contains: 'Goodbye' }, { path: '/missing' }] });
  const r = await run(s, [bad]);
  assert.equal(r.code, 1);
  assert.match(r.out, /0 of 2 passed/);
});

test('migration-order finds clashes and gaps, and previews before renaming', async () => {
  const s = 'migration-order/scripts/migrations.mjs';
  const dir = temp();
  for (const n of ['0001_a.sql', '0002_b.sql']) put(dir, n, '');
  assert.equal((await run(s, [dir])).code, 0);
  put(dir, '0002_c.sql', '');
  put(dir, '0005_d.sql', '');
  const r = await run(s, [dir]);
  assert.equal(r.code, 1);
  assert.match(r.out, /number 2 is used by/);
  assert.match(r.out, /gap between 2 and 5/);
  await run(s, [dir, '--renumber', '0002_c.sql']);
  assert.ok(existsSync(join(dir, '0002_c.sql')));
  await run(s, [dir, '--renumber', '0002_c.sql', '--apply']);
  assert.ok(existsSync(join(dir, '0006_c.sql')) && !existsSync(join(dir, '0002_c.sql')));
});

test('backup-check catches missing rows, missing tables and old backups', async () => {
  const s = 'backup-check/scripts/backup-check.mjs';
  const dir = temp();
  const takenAt = new Date(Date.now() - 3_600_000).toISOString();
  const expected = put(dir, 'e.json', { takenAt, tables: { users: 2, orders: 5 } });
  assert.equal((await run(s, [expected, put(dir, 'r1.json', { tables: { users: 2, orders: 5 } })])).code, 0);
  const r = await run(s, [expected, put(dir, 'r2.json', { tables: { users: 1 } })]);
  assert.equal(r.code, 1);
  assert.match(r.out, /2 problems/);
  const old = put(dir, 'old.json', { takenAt: '2020-01-01T00:00:00Z', tables: { users: 2 } });
  assert.equal((await run(s, [old, put(dir, 'r3.json', { tables: { users: 2 } })])).code, 1);
});

test('demo-seed is repeatable and links tables correctly', async () => {
  const s = 'demo-seed/scripts/seed.mjs';
  const file = put(temp(), 'shape.json', {
    teams: { count: 3, fields: { id: 'id' } },
    users: { count: 20, fields: { id: 'id', email: 'email', teamId: { ref: 'teams' } } },
  });
  const a = await run(s, [file, '--seed', '7']);
  assert.equal(a.out, (await run(s, [file, '--seed', '7'])).out);
  assert.notEqual(a.out, (await run(s, [file, '--seed', '8'])).out);
  const { users } = JSON.parse(a.out);
  assert.equal(users.length, 20);
  assert.ok(users.every((u) => u.teamId >= 1 && u.teamId <= 3 && u.email.endsWith('@example.com')));
});

test('perf-budget passes, fails and stops on errors', async (t) => {
  const s = 'perf-budget/scripts/perf.mjs';
  const base = await site(t);
  assert.equal((await run(s, ['--url', base, '--runs', '3', '--p95', '5000'])).code, 0);
  assert.equal((await run(s, ['--url', base, '--runs', '3', '--p95', '0.0001'])).code, 1);
  assert.equal((await run(s, ['--url', `${base}/missing`, '--runs', '3'])).code, 2);
  assert.equal((await run(s, ['--cmd', 'exit 0', '--runs', '2', '--warmup', '0'])).code, 0);
});

test('flaky-tests tells stable, broken and flaky apart', async () => {
  const s = 'flaky-tests/scripts/flaky.mjs';
  assert.match((await run(s, ['--cmd', 'exit 0', '--runs', '3'])).out, /STABLE/);
  assert.match((await run(s, ['--cmd', 'exit 1', '--runs', '3'])).out, /BROKEN/);
  const dir = temp();
  put(dir, 'sometimes.cjs', "const fs=require('fs');if(fs.existsSync('x')){fs.unlinkSync('x');process.exit(1)}fs.writeFileSync('x','')");
  assert.match((await run(s, ['--cmd', 'node sometimes.cjs', '--runs', '4'], dir)).out, /FLAKY: 2 of 4/);
});

test('daily-brief reports commits and uncommitted work', async () => {
  const s = 'daily-brief/scripts/brief.mjs';
  const dir = temp();
  git(dir, 'init', '-q', '-b', 'main');
  put(dir, 'a.txt', 'a');
  git(dir, 'add', '.');
  git(dir, 'commit', '-qm', 'Add the first file');
  put(dir, 'b.txt', 'b');
  const r = await run(s, [dir]);
  assert.equal(r.code, 0);
  assert.match(r.out, /Uncommitted files: 1/);
  assert.match(r.out, /Add the first file/);
  assert.equal((await run(s, [temp()])).code, 1);
});
