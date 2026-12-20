// install.sh, doctor.mjs and the catalogue, offline: tiny local git repos stand in for the real ones.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dk-install-'));
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const real = JSON.parse(fs.readFileSync(path.join(KIT, 'catalog.json'), 'utf8'));

const git = (cwd, ...a) => { const r = spawnSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', ...a], { cwd, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const LAUNCH = `const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
chromium.launch({ args }); chromium.launch({ executablePath, args }); chromium.launch({ channel, args });
`;
function upstream(name, files) {
  const dir = path.join(TMP, 'up', name);
  const put = (f) => { for (const [p, s] of Object.entries(f)) { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), s); } git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'x'); return git(dir, 'rev-parse', 'HEAD'); };
  fs.mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q', '-b', 'main'); git(dir, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  return { url: `file://${dir}`, commit: put(files), put };
}
const brands = upstream('awesome-design-md', { 'README.md': 'v1' });
const clone = upstream('site-clone', { 'skills/clone-site/SKILL.md': 'v1', 'skills/remix-site/SKILL.md': 'v1' });
const jury = upstream('awwwards-jury', { 'jury/scripts/browser.mjs': LAUNCH, 'awwwards/scripts/browser.mjs': LAUNCH, 'n.txt': '1' });
const taste = upstream('taste-skill', { 'a.txt': '1' });
const ups = { 'awesome-design-md': brands, 'site-clone': clone, 'awwwards-jury': jury, 'taste-skill': taste };

let n = 0;
function person(edit = () => {}) {
  const home = path.join(TMP, `home${++n}`); fs.mkdirSync(home);
  const cat = structuredClone(real);
  for (const r of Object.keys(cat.repos)) Object.assign(cat.repos[r], ups[r] ? { url: ups[r].url, commit: ups[r].commit } : { url: `file://${TMP}/nowhere/${r}` });
  edit(cat);
  const file = path.join(home, 'catalog.json');
  const save = () => fs.writeFileSync(file, JSON.stringify(cat)); save();
  const env = { PATH: process.env.PATH, HOME: home, DESIGN_KIT_CATALOG: file, GIT_CONFIG_GLOBAL: '/dev/null' };
  const run = (cmd, ...a) => { const r = spawnSync(cmd, a, { cwd: home, env, encoding: 'utf8' }); return { ...r, all: r.stdout + r.stderr }; };
  const V = path.join(home, '.claude/design-kit/vendor');
  return { home, cat, save, V, install: (...a) => run('bash', path.join(KIT, 'install.sh'), ...a), node: (s, ...a) => run(process.execPath, path.join(KIT, s), ...a),
    has: (r) => fs.existsSync(path.join(V, r)), head: (r) => git(path.join(V, r), 'rev-parse', 'HEAD') };
}

test('catalogue: full commit ids, known levels and sets, every repo used, every page there', () => {
  const used = new Set();
  for (const [name, r] of Object.entries(real.repos)) { assert.match(r.commit, /^[0-9a-f]{40}$/, name); assert.ok(r.mb > 0 && r.licence, name); }
  for (const t of real.tools) {
    assert.ok(real.levels[t.level] && real.sets[t.set] && ['free', 'paid'].includes(t.cost), t.id);
    assert.ok(fs.existsSync(path.join(KIT, t.read)), t.read);
    if (t.cost === 'paid') assert.ok(t.note, `${t.id} must say what it costs`);
    for (const need of t.needs) if (need.startsWith('repo:')) { assert.ok(real.repos[need.slice(5)], need); used.add(need.slice(5)); }
  }
  const ownInstall = ['impeccable', 'chrome-devtools-mcp', 'modern-web-guidance'];
  assert.deepEqual(Object.keys(real.repos).filter((r) => !used.has(r)).sort(), ownInstall.sort());
});

test('docs: every repo is credited, every link works, no path that only fits one install', () => {
  const readme = fs.readFileSync(path.join(KIT, 'README.md'), 'utf8');
  for (const r of Object.values(real.repos)) assert.ok(readme.includes(r.url), `README does not credit ${r.url}`);
  const pages = ['SKILL.md', 'README.md', ...fs.readdirSync(path.join(KIT, 'reference')).map((f) => `reference/${f}`)];
  for (const p of pages) {
    const s = fs.readFileSync(path.join(KIT, p), 'utf8');
    for (const m of s.matchAll(/\]\((?!https?:|#)([^)#\s]+)/g)) assert.ok(fs.existsSync(path.join(KIT, path.dirname(p), m[1])), `${p} → ${m[1]}`);
    assert.doesNotMatch(s, /\.claude\/skills\/design-kit/, p);
  }
  assert.ok(fs.statSync(path.join(KIT, 'SKILL.md')).size < 6500, 'the main skill loads on every design request: keep it short');
});

test('a plain install: size first, core only, the tested version, not the newest', () => {
  const p = person();
  brands.put({ 'README.md': 'v2' });
  const r = p.install();
  assert.equal(r.status, 0, r.all);
  assert.match(r.stdout, /^To download, about [\d.]+ MB/);
  assert.deepEqual(fs.readdirSync(p.V).sort(), ['awesome-design-md', 'awwwards-jury', 'site-clone']);
  assert.equal(p.head('awesome-design-md'), brands.commit);
  assert.match(fs.readFileSync(path.join(p.V, 'awwwards-jury/jury/scripts/browser.mjs'), 'utf8'), /'--no-sandbox'.*\n.*chromiumSandbox: false/);
  assert.match(p.install().stdout, /Nothing to download/);
});

test('--dry-run changes nothing; --only takes one tool; a wrong name is refused', () => {
  const p = person();
  assert.equal(p.install('--all', '--dry-run').status, 0);
  assert.ok(!fs.existsSync(path.join(p.home, '.claude')));
  assert.equal(p.install('--only', 'taste').status, 0);
  assert.deepEqual(fs.readdirSync(p.V), ['taste-skill']);
  const bad = p.install('--only', 'tast');
  assert.equal(bad.status, 1); assert.match(bad.stderr, /no tool called "tast"/);
});

test('one failed download: the rest still installs, no half folder, exit 1', () => {
  const p = person();
  const r = p.install('--only', 'hallmark,taste');
  assert.equal(r.status, 1); assert.match(r.stderr, /hallmark: could not download/);
  assert.deepEqual(fs.readdirSync(p.V), ['taste-skill']);
});

test('--link-skills links only what is installed, and never over something already there', () => {
  const p = person();
  fs.mkdirSync(path.join(p.home, '.claude/skills/jury'), { recursive: true });
  const r = p.install('--link-skills');
  assert.equal(r.status, 0, r.all); assert.match(r.stdout, /skip {4}\/jury/);
  for (const f of fs.readdirSync(path.join(p.home, '.claude/skills'))) assert.ok(fs.existsSync(path.join(p.home, '.claude/skills', f)), `${f} is a dead link`);
  assert.ok(fs.existsSync(path.join(p.home, '.claude/skills/clone-site/SKILL.md')));
});

test('--update moves to the new tested version through our patch, and leaves your edits alone', () => {
  const p = person();
  assert.equal(p.install('--only', 'core,taste').status, 0);
  const next = { jury: jury.put({ 'n.txt': '2', 'jury/scripts/browser.mjs': `// new\n${LAUNCH}` }), taste: taste.put({ 'a.txt': '2' }) };
  p.cat.repos['awwwards-jury'].commit = next.jury; p.cat.repos['taste-skill'].commit = next.taste; p.save();
  fs.writeFileSync(path.join(p.V, 'taste-skill/a.txt'), 'mine');
  const r = p.node('scripts/getdesign.mjs', 'update');
  assert.equal(r.status, 1, 'a skipped tool is not a success');
  assert.match(r.stderr, /taste-skill: you changed files/);
  assert.equal(fs.readFileSync(path.join(p.V, 'taste-skill/a.txt'), 'utf8'), 'mine');
  assert.equal(p.head('awwwards-jury'), next.jury);
  assert.match(fs.readFileSync(path.join(p.V, 'awwwards-jury/jury/scripts/browser.mjs'), 'utf8'), /^\/\/ new\n.*no-sandbox/);
});

test('the browser tools find the copy that install.sh --playwright makes', () => {
  const p = person();
  const dir = path.join(p.home, '.cache/design-kit/node_modules/playwright');
  const bin = path.join(p.home, 'chrome'); fs.writeFileSync(bin, '');
  const scout = () => JSON.parse(p.node('scripts/doctor.mjs', '--json').stdout).find((t) => t.id === 'scout');
  const first = scout();
  if (first.status === 'setup') assert.deepEqual(first.next, ['./install.sh --playwright']); // ready already = a global Playwright
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.mjs'), `export const chromium = { executablePath: () => ${JSON.stringify(bin)} };`);
  assert.equal(scout().status, 'ready');
});

test('doctor: says what to do, sorts by level, never prints a key', () => {
  const p = person();
  const all = JSON.parse(p.node('scripts/doctor.mjs', '--json').stdout);
  assert.equal(all.length, real.tools.length);
  for (const t of all) assert.equal(t.status === 'setup', t.next.length > 0, t.id);
  const ids = (l) => JSON.parse(p.node('scripts/doctor.mjs', '--json', '--level', l).stdout).map((t) => t.id);
  assert.ok(ids('new').length < ids('maker').length && ids('maker').length < ids('pro').length);
  assert.equal(ids('pro').length, all.length);
  assert.ok(!all.filter((t) => ids('new').includes(t.id)).some((t) => t.cost === 'paid'), 'nothing paid for someone new');
  assert.equal(p.node('scripts/doctor.mjs', '--level', 'wizard').status, 1);
  const env = { PATH: process.env.PATH, HOME: p.home, GEMINI_API_KEY: 'do-not-show-me' };
  const out = spawnSync(process.execPath, [path.join(KIT, 'scripts/doctor.mjs')], { env, encoding: 'utf8' }).stdout;
  assert.ok(out.includes('Photo layers') && !out.includes('do-not-show-me'));
  assert.ok(!fs.existsSync(path.join(p.home, '.claude')), 'doctor only looks');
});
