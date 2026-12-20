// Self-test for scripts/profile.mjs: run with `node --test`.
// Builds throwaway git repos in the OS temp dir; planted strings are assembled at runtime so this file
// itself passes the leak guard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dk-profile-'));
const HOME = path.join(TMP, 'home');
fs.mkdirSync(HOME);
const ENV = { ...process.env, HOME, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const TERM = 'Zorb' + 'lax';
const HOMEPATH = '/ho' + 'me/alice/projects';
const EMAIL = 'alice' + '@' + 'corp-mail.io';
const GH_TOKEN = 'gh' + 'p_' + 'A1b2C3d4'.repeat(5);

const sh = (cwd, cmd, args) => spawnSync(cmd, args, { cwd, env: ENV, encoding: 'utf8' });
const git = (cwd, ...args) => { const r = sh(cwd, 'git', args); assert.equal(r.status, 0, r.stderr); return r.stdout; };
const prof = (cwd, ...args) => sh(cwd, process.execPath, [path.join(cwd, 'scripts/profile.mjs'), ...args]);

let n = 0;
function makeRepo({ profile = true } = {}) {
  const dir = path.join(TMP, `repo${++n}`);
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(KIT, 'scripts/profile.mjs'), path.join(dir, 'scripts/profile.mjs'));
  fs.copyFileSync(path.join(KIT, '.gitignore'), path.join(dir, '.gitignore'));
  fs.writeFileSync(path.join(dir, 'README.md'), '# kit\nWrite to scout@example.com for nothing.\n');
  if (profile) {
    fs.mkdirSync(path.join(dir, 'local'));
    fs.writeFileSync(path.join(dir, 'local/README.md'), `# profile\nClient: ${TERM}\n`);
    fs.writeFileSync(path.join(dir, 'local/denylist.txt'), `# terms\n${TERM}\nre:secret-project-\\d+\n`);
    fs.writeFileSync(path.join(dir, 'local/apps.md'), `App at ${HOMEPATH}\n`);
  }
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.name', 'Test Bot');
  git(dir, 'config', 'user.email', 'bot@example.com');
  return dir;
}
const write = (dir, f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); };

test('check passes on a clean repo with a private local/', () => {
  const r = prof(makeRepo(), 'check');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /clean/);
});

test('check fails on each planted leak and passes once it is gone', () => {
  const dir = makeRepo();
  for (const [text, rule] of [
    [`Built for ${TERM.toLowerCase()} last week`, /denylist:Zorblax/],
    ['see secret-project-42', /denylist:re:/],
    [`cd ${HOMEPATH}`, /home-path/],
    [`mail ${EMAIL}`, /\[email\]/],
    [`GITHUB_TOKEN=${GH_TOKEN}`, /secret:github/],
    [`ssh build.${'co' + 'rp'}`, /internal-host/],
  ]) {
    write(dir, 'docs/notes.md', text + '\n');
    const r = prof(dir, 'check');
    assert.equal(r.status, 1, `expected a hit for: ${text}`);
    assert.match(r.stderr, rule);
    assert.doesNotMatch(r.stderr, new RegExp(GH_TOKEN), 'secrets are masked in the report');
  }
  fs.rmSync(path.join(dir, 'docs/notes.md'));
  assert.equal(prof(dir, 'check').status, 0);
});

test('check fails when local/ is not git-ignored, or tracked', () => {
  const dir = makeRepo();
  fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\n');
  const r = prof(dir, 'check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /local\/ is not git-ignored/);
});

test('check scans history and commit metadata, not just the working tree', () => {
  const dir = makeRepo();
  write(dir, 'a.md', `about ${TERM}\n`);
  git(dir, 'add', 'a.md', '.gitignore', 'README.md', 'scripts/profile.mjs');
  git(dir, 'commit', '-q', '-m', 'init');
  write(dir, 'a.md', 'clean now\n');
  const r = prof(dir, 'check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /history [0-9a-f]{8} a\.md/);
});

test('check flags a private git identity', () => {
  const dir = makeRepo();
  git(dir, 'config', 'user.email', EMAIL);
  const r = prof(dir, 'check', '--staged');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /identity/);
});

test('hooks: the pre-commit hook blocks a leaking commit and allows a clean one', () => {
  const dir = makeRepo();
  assert.equal(prof(dir, 'hooks').status, 0);
  git(dir, 'add', '.gitignore', 'README.md', 'scripts/profile.mjs');
  write(dir, 'leak.md', `${TERM}\n`);
  sh(dir, 'git', ['add', 'leak.md']);
  const bad = sh(dir, 'git', ['commit', '-q', '-m', 'leak']);
  assert.notEqual(bad.status, 0, 'commit with a denylisted term must be refused');
  assert.match(bad.stderr, /denylist/);
  git(dir, 'rm', '-q', '--cached', 'leak.md');
  const ok = sh(dir, 'git', ['commit', '-q', '-m', 'clean']);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(prof(dir, 'status').stdout, /pre-commit:on pre-push:on/);
});

test('export → import round trip, refusal without --force, backup with it', () => {
  const src = makeRepo();
  const out = path.join(TMP, 'team.json.gz');
  const ex = prof(src, 'export', out);
  assert.equal(ex.status, 0, ex.stderr);
  assert.match(ex.stderr, /contains client details/);
  assert.equal(fs.statSync(out).mode & 0o777, 0o600);
  assert.equal(prof(src, 'export', out).status, 1, 'no silent overwrite of an export');

  const dst = makeRepo({ profile: false });
  assert.match(prof(dst, 'status').stdout, /No local profile/);
  const im = prof(dst, 'import', out);
  assert.equal(im.status, 0, im.stderr);
  assert.match(im.stdout, /3 added/);
  for (const f of ['README.md', 'denylist.txt', 'apps.md'])
    assert.equal(fs.readFileSync(path.join(dst, 'local', f), 'utf8'), fs.readFileSync(path.join(src, 'local', f), 'utf8'));
  assert.match(prof(dst, 'import', out).stdout, /3 unchanged/);

  fs.writeFileSync(path.join(dst, 'local/apps.md'), 'my edit\n');
  const refused = prof(dst, 'import', out);
  assert.equal(refused.status, 2);
  assert.equal(fs.readFileSync(path.join(dst, 'local/apps.md'), 'utf8'), 'my edit\n', 'nothing written without --force');
  const forced = prof(dst, 'import', out, '--force');
  assert.equal(forced.status, 0, forced.stderr);
  const backups = fs.readdirSync(path.join(dst, 'local-backups'));
  assert.equal(backups.length, 1);
  assert.equal(fs.readFileSync(path.join(dst, 'local-backups', backups[0], 'apps.md'), 'utf8'), 'my edit\n');
  assert.equal(prof(dst, 'check').status, 0, 'backups are never published');
});

test('export refuses a path inside the repo that git would publish; default goes to $HOME', () => {
  const dir = makeRepo();
  const r = prof(dir, 'export', path.join(dir, 'profile.json'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /would be published/);
  const d = prof(dir, 'export');
  assert.equal(d.status, 0, d.stderr);
  assert.ok(fs.readdirSync(HOME).some((f) => /^design-kit-profile-\d{8}\.json$/.test(f)));
});

test('import rejects path traversal and foreign files', () => {
  const dir = makeRepo({ profile: false });
  const evil = path.join(TMP, 'evil.json');
  fs.writeFileSync(evil, JSON.stringify({ format: 'design-kit-profile', version: 1, files: [{ path: '../pwned.txt', encoding: 'utf8', data: 'x' }] }));
  const r = prof(dir, 'import', evil);
  assert.notEqual(r.status, 0);
  assert.ok(!fs.existsSync(path.join(dir, 'pwned.txt')));
  fs.writeFileSync(evil, '{"hello": 1}');
  assert.notEqual(prof(dir, 'import', evil).status, 0);
});

test('installed as a plugin (no git, no local/): the profile lives in the home folder, where updates can not reach it', () => {
  const src = makeRepo();
  const out = path.join(TMP, 'move.json');
  assert.equal(prof(src, 'export', out).status, 0);
  const plugin = path.join(TMP, 'plugin-cache/1.0.0');
  fs.mkdirSync(path.join(plugin, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(KIT, 'scripts/profile.mjs'), path.join(plugin, 'scripts/profile.mjs'));
  assert.equal(prof(plugin, 'import', out).status, 0);
  assert.ok(fs.existsSync(path.join(HOME, '.claude/design-kit/local/denylist.txt')));
  assert.ok(!fs.existsSync(path.join(plugin, 'local')));
  assert.ok(fs.existsSync(path.join(src, 'local/README.md')), 'the old copy stays');
  assert.match(prof(src, 'status').stdout, new RegExp(path.join(src, 'local')), 'a clone with its own local/ keeps using it');
});

test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));
