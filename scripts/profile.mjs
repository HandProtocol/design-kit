#!/usr/bin/env node
// profile.mjs: the design kit's local profile and leak guard. Node standard library only.
//
// The public kit is generic. A team's apps, clients, voice rules and worked examples live in `local/`
// (git-ignored) next to SKILL.md in a git clone, or in ~/.claude/design-kit/local when the kit is installed as a
// plugin, so a plugin update can't wipe it. This script moves that profile between machines and keeps it out of git.
//
//   node scripts/profile.mjs status                what the profile holds, whether it is ignored, hooks state
//   node scripts/profile.mjs export [file]         local/ → one JSON file (.gz suffix = gzipped). Private!
//   node scripts/profile.mjs import <file> [--force]
//                                                  file → local/. Refuses to overwrite changed files unless
//                                                  --force, which first backs up local/ to local-backups/<time>/
//   node scripts/profile.mjs check [--staged]      leak guard: scans every file git would publish (or, with
//                                                  --staged, the index) plus commit history and identity for
//                                                  local/denylist.txt terms and built-in patterns; exit 1 on a hit
//   node scripts/profile.mjs hooks                 installs git pre-commit (check --staged) and pre-push (check)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOME_BASE = path.join(os.homedir(), '.claude/design-kit');
const inKit = fs.existsSync(path.join(ROOT, 'local')) || (!fs.existsSync(path.join(HOME_BASE, 'local')) && fs.existsSync(path.join(ROOT, '.git')));
const BASE = inKit ? ROOT : HOME_BASE;
const LOCAL = path.join(BASE, 'local');
const BACKUPS = path.join(BASE, 'local-backups');
const DENYLIST = path.join(LOCAL, 'denylist.txt');
const FORMAT = 'design-kit-profile';
const HOOK_MARK = 'design-kit profile check';
const MAX_FILES = 2000;
const MAX_BYTES = 50 * 1024 * 1024;

const argv = process.argv.slice(2);
const cmd = argv[0];
const flag = (k) => argv.includes(`--${k}`);
const positional = argv.slice(1).filter((a) => !a.startsWith('--'));
const die = (msg, code = 1) => { console.error(`profile: ${msg}`); process.exit(code); };

// ---------- helpers ----------
function git(args, opts = {}) {
  return execFileSync('git', args, { cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024, ...opts });
}
function gitText(args, opts) { try { return git(args, { encoding: 'utf8', ...opts }); } catch { return null; } }
const isRepo = () => gitText(['rev-parse', '--is-inside-work-tree'])?.trim() === 'true';
const hasHead = () => gitText(['rev-parse', '--verify', '-q', 'HEAD']) !== null;
const ignored = (rel) => { try { git(['check-ignore', '-q', '--no-index', rel]); return true; } catch { return false; } };

function walk(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out);
    else if (e.isFile()) out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const isBinary = (buf) => buf.subarray(0, 8000).includes(0);

// ---------- status ----------
function status() {
  const files = walk(LOCAL);
  if (!files.length) {
    console.log(`No local profile at ${LOCAL}.`);
    console.log('The kit works without one (generic mode). To add one: node scripts/profile.mjs import <file>');
  } else {
    console.log(`Local profile: ${LOCAL} (${files.length} files)`);
    for (const f of files) {
      const buf = fs.readFileSync(path.join(LOCAL, f));
      const lines = isBinary(buf) ? 'binary' : `${buf.toString('utf8').split('\n').length} lines`;
      console.log(`  ${f.padEnd(28)} ${String(buf.length).padStart(7)} B  ${lines}`);
    }
    console.log(`Denylist terms: ${loadDenylist().length}${fs.existsSync(DENYLIST) ? '' : ' (no local/denylist.txt: check uses built-in patterns only)'}`);
  }
  if (isRepo()) {
    console.log(`Git-ignored: ${ignored('local/README.md') ? 'yes' : 'NO: add local/ to .gitignore'}`);
    const tracked = gitText(['ls-files', '--', 'local'])?.trim();
    if (tracked) console.log(`WARNING: tracked by git (remove with git rm --cached): ${tracked.split('\n').join(', ')}`);
    const hooks = ['pre-commit', 'pre-push'].map((h) => `${h}:${hookInstalled(h) ? 'on' : 'off'}`).join(' ');
    console.log(`Hooks: ${hooks}${hooks.includes('off') ? '  (install: node scripts/profile.mjs hooks)' : ''}`);
  } else console.log('Not a git repo: check scans the folder; hooks need git.');
  const backups = fs.existsSync(BACKUPS) ? fs.readdirSync(BACKUPS).length : 0;
  if (backups) console.log(`Backups: ${backups} in local-backups/`);
}

// ---------- export ----------
function exportProfile() {
  const files = walk(LOCAL);
  if (!files.length) die(`nothing to export: ${LOCAL} is empty or missing`);
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const out = path.resolve(positional[0] || path.join(os.homedir(), `design-kit-profile-${day}.json`));
  const rel = path.relative(ROOT, out);
  if (!rel.startsWith('..') && !path.isAbsolute(rel) && isRepo() && !ignored(rel.split(path.sep).join('/')))
    die(`refusing to write ${out}: it is inside the repo and not git-ignored, so it would be published. Write it outside the kit.`);
  if (fs.existsSync(out) && !flag('force')) die(`${out} exists (use --force to overwrite)`);
  const bundle = {
    format: FORMAT, version: 1, created: new Date().toISOString(),
    files: files.map((f) => {
      const buf = fs.readFileSync(path.join(LOCAL, f));
      const text = !isBinary(buf) && Buffer.from(buf.toString('utf8'), 'utf8').equals(buf);
      return { path: f, encoding: text ? 'utf8' : 'base64', data: text ? buf.toString('utf8') : buf.toString('base64') };
    }),
  };
  let data = Buffer.from(JSON.stringify(bundle, null, 1) + '\n');
  if (out.endsWith('.gz')) data = zlib.gzipSync(data);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, data, { mode: 0o600 });
  fs.chmodSync(out, 0o600);
  console.log(`Exported ${files.length} files → ${out} (${data.length} B, mode 600)`);
  console.error([
    '',
    'WARNING: this file contains client details (client and project names, internal paths, voice rules).',
    'Share it only privately with a teammate (direct message or encrypted channel). Never commit it, attach',
    'it to an issue or PR, or post it in a public channel. Delete it once they have imported it.',
    `They run: node scripts/profile.mjs import ${path.basename(out)}`,
  ].join('\n'));
}

// ---------- import ----------
function readBundle(file) {
  if (!file) die('usage: profile.mjs import <file> [--force]');
  if (!fs.existsSync(file)) die(`no such file: ${file}`);
  let buf = fs.readFileSync(file);
  if (buf.length > MAX_BYTES) die('file too large for a profile');
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf, { maxOutputLength: MAX_BYTES });
  let b;
  try { b = JSON.parse(buf.toString('utf8')); } catch { die('not a profile: invalid JSON'); }
  if (b?.format !== FORMAT || b.version !== 1 || !Array.isArray(b.files)) die(`not a ${FORMAT} v1 file`);
  if (b.files.length > MAX_FILES) die('too many files in profile');
  const seen = new Set();
  return b.files.map((f) => {
    const p = typeof f?.path === 'string' ? f.path : '';
    const norm = path.posix.normalize(p);
    if (!p || norm !== p || p.startsWith('/') || p.split('/').includes('..') || p.includes('\\') || p.includes('\0') || /^[A-Za-z]:/.test(p))
      die(`unsafe path in profile: ${JSON.stringify(p)}`);
    if (seen.has(p)) die(`duplicate path in profile: ${p}`);
    seen.add(p);
    if (!['utf8', 'base64'].includes(f.encoding) || typeof f.data !== 'string') die(`bad entry: ${p}`);
    const target = path.join(LOCAL, ...p.split('/'));
    if (!target.startsWith(LOCAL + path.sep)) die(`unsafe path in profile: ${p}`);
    return { rel: p, target, data: Buffer.from(f.data, f.encoding) };
  });
}

function importProfile() {
  const entries = readBundle(positional[0]);
  const plan = entries.map((e) => {
    const exists = fs.existsSync(e.target);
    if (exists && !fs.statSync(e.target).isFile()) die(`${e.rel} exists and is not a file`);
    const state = !exists ? 'add' : fs.readFileSync(e.target).equals(e.data) ? 'same' : 'change';
    return { ...e, state };
  });
  const changes = plan.filter((e) => e.state === 'change');
  if (changes.length && !flag('force')) {
    console.error(`profile: ${changes.length} file(s) in local/ differ from the import:`);
    for (const c of changes) console.error(`  ${c.rel}`);
    die('nothing written. Re-run with --force to overwrite (local/ is backed up to local-backups/ first).', 2);
  }
  if (changes.length && walk(LOCAL).length) {
    const dest = path.join(BACKUPS, stamp());
    fs.mkdirSync(BACKUPS, { recursive: true });
    fs.cpSync(LOCAL, dest, { recursive: true });
    console.log(`Backed up local/ → ${path.relative(BASE, dest)}/`);
  }
  for (const e of plan) {
    if (e.state === 'same') continue;
    fs.mkdirSync(path.dirname(e.target), { recursive: true });
    fs.writeFileSync(e.target, e.data);
  }
  const n = (s) => plan.filter((e) => e.state === s).length;
  console.log(`Imported into ${LOCAL}: ${n('add')} added, ${n('change')} overwritten, ${n('same')} unchanged.`);
  if (isRepo() && !ignored('local/README.md')) console.error('WARNING: local/ is NOT git-ignored here. Add "local/" to .gitignore before committing.');
}

// ---------- check (leak guard) ----------
const ALLOWED_EMAIL = /(@|\.)(example\.(com|org|net)|users\.noreply\.github\.com)$|^noreply@anthropic\.com$/i;
const BUILTIN = [
  { rule: 'home-path', re: /(?:\/home\/[a-z_][a-z0-9_.-]*|\/Users\/[A-Za-z][\w.-]*|\b[A-Za-z]:\\+Users\\+[^\\\s"'`]+)/g },
  { rule: 'personal-path', re: /~\/(?:Documents|Desktop|Downloads|Dropbox|OneDrive)\b/g },
  { rule: 'email', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g, allow: (m) => ALLOWED_EMAIL.test(m) },
  { rule: 'secret:anthropic/openai', re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/g },
  { rule: 'secret:github', re: /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,})/g },
  { rule: 'secret:aws', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { rule: 'secret:slack', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/g },
  { rule: 'secret:google', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { rule: 'secret:private-key', re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g },
  { rule: 'secret:jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { rule: 'secret:assignment', re: /\b(?:api[_-]?key|secret|token|passw(?:or)?d|auth[_-]?key)\w*["']?\s*[:=]\s*["'][A-Za-z0-9_\-\/+=.]{16,}["']/gi },
  { rule: 'internal-host', re: /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:internal|local|lan|corp|intranet|home\.arpa|ts\.net)\b/gi, allow: (m) => /^\.?env\.local$/i.test(m) },
  { rule: 'private-ip', re: /\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g },
];

function loadDenylist() {
  if (!fs.existsSync(DENYLIST)) return [];
  return fs.readFileSync(DENYLIST, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((t) => {
    if (t.startsWith('re:')) return { rule: `denylist:${t}`, re: new RegExp(t.slice(3), 'gi') };
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return { rule: `denylist:${t}`, re: new RegExp(`(?<![A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'gi') };
  });
}

function scanText(label, text, rules, hits) {
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const { rule, re, allow } of rules) {
      re.lastIndex = 0;
      for (const m of line.matchAll(re)) {
        if (allow?.(m[0])) continue;
        const shown = rule.startsWith('secret') ? `${m[0].slice(0, 6)}…(${m[0].length} chars)` : m[0];
        hits.push(`${label}:${i + 1}: [${rule}] ${shown}`);
      }
    }
  });
}

function publishSources(staged) {
  // [{label, read: () => Buffer}]
  if (!isRepo()) {
    const skip = new Set(['local', 'local-backups', '.git', 'node_modules']);
    return walk(ROOT).filter((f) => !skip.has(f.split('/')[0])).map((f) => ({ label: f, read: () => fs.readFileSync(path.join(ROOT, f)) }));
  }
  if (staged) {
    const list = git(['ls-files', '-z', '--cached'], { encoding: 'utf8' }).split('\0').filter(Boolean);
    return list.map((f) => ({ label: f, read: () => git(['show', `:${f}`]) }));
  }
  const list = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  const out = list.filter((f) => fs.existsSync(path.join(ROOT, f))).map((f) => ({ label: f, read: () => fs.readFileSync(path.join(ROOT, f)) }));
  if (hasHead()) {
    // every blob in history is published too, even if the file was later changed or deleted
    const objs = git(['rev-list', '--objects', 'HEAD'], { encoding: 'utf8' }).split('\n').filter((l) => l.includes(' '));
    const types = git(['cat-file', '--batch-check=%(objectname) %(objecttype)'], { encoding: 'utf8', input: objs.map((l) => l.split(' ')[0]).join('\n') + '\n' });
    const blobs = new Set(types.split('\n').filter((l) => l.endsWith(' blob')).map((l) => l.split(' ')[0]));
    const seen = new Set();
    for (const l of objs) {
      const [sha, ...p] = l.split(' ');
      if (seen.has(sha) || !blobs.has(sha)) continue;
      seen.add(sha);
      out.push({ label: `history ${sha.slice(0, 8)} ${p.join(' ')}`, read: () => git(['cat-file', 'blob', sha]) });
    }
  }
  return out;
}

function check() {
  const deny = loadDenylist();
  const rules = [...deny, ...BUILTIN];
  const hits = [];
  if (isRepo()) {
    if (!ignored('local/README.md')) hits.push('.gitignore: [config] local/ is not git-ignored');
    if (!ignored('local-backups/x')) hits.push('.gitignore: [config] local-backups/ is not git-ignored');
    const tracked = gitText(['ls-files', '--', 'local', 'local-backups'])?.trim();
    if (tracked) hits.push(`index: [config] private files are tracked: ${tracked.split('\n').join(', ')}`);
  }
  const sources = publishSources(flag('staged'));
  let scanned = 0, binary = 0;
  for (const s of sources) {
    if (/^(local|local-backups)\//.test(s.label)) { hits.push(`${s.label}: [config] private file would be published`); continue; }
    let buf;
    try { buf = s.read(); } catch { continue; }
    if (isBinary(buf)) { binary++; continue; }
    scanned++;
    scanText(s.label, buf.toString('utf8'), rules, hits);
  }
  if (isRepo()) {
    // who the commits say wrote them, and what the messages say, is published too
    const ident = ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT'].map((v) => (gitText(['var', v]) || '').replace(/\s\d+\s[+-]\d{4}\s*$/, '')).join('\n');
    scanText('identity (git config user.name/email)', ident, rules, hits);
    if (!flag('staged') && hasHead()) scanText('commit metadata', git(['log', '--format=%an <%ae>%n%cn <%ce>%n%B'], { encoding: 'utf8' }), rules, hits);
  }
  const uniq = [...new Set(hits)];
  if (uniq.length) {
    console.error(`profile check: ${uniq.length} hit(s). Nothing private may be published:`);
    for (const h of uniq.slice(0, 200)) console.error(`  ${h}`);
    if (uniq.length > 200) console.error(`  … and ${uniq.length - 200} more`);
    console.error('Fix: move the passage into local/ (see local/README.md) or reword it generically.');
    process.exit(1);
  }
  console.log(`profile check: clean (${scanned} text sources scanned, ${binary} binary skipped, ${deny.length} denylist terms, ${BUILTIN.length} built-in rules${flag('staged') ? ', staged mode' : ''})`);
}

// ---------- hooks ----------
function hooksDir() { return path.resolve(ROOT, gitText(['rev-parse', '--git-path', 'hooks']).trim()); }
function hookInstalled(name) {
  try { return fs.readFileSync(path.join(hooksDir(), name), 'utf8').includes(HOOK_MARK); } catch { return false; }
}
function hooks() {
  if (!isRepo()) die('not a git repo');
  const dir = hooksDir();
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, args] of [['pre-commit', 'check --staged'], ['pre-push', 'check']]) {
    const file = path.join(dir, name);
    if (fs.existsSync(file) && !fs.readFileSync(file, 'utf8').includes(HOOK_MARK)) {
      fs.renameSync(file, `${file}.bak-${stamp()}`);
      console.log(`Moved your existing ${name} hook to ${name}.bak-*`);
    }
    fs.writeFileSync(file, `#!/bin/sh\n# ${HOOK_MARK} (installed by scripts/profile.mjs hooks)\nexec node "$(git rev-parse --show-toplevel)/scripts/profile.mjs" ${args}\n`, { mode: 0o755 });
    fs.chmodSync(file, 0o755);
    console.log(`Installed ${path.relative(ROOT, file)} → profile.mjs ${args}`);
  }
}

// ---------- main ----------
const usage = `usage: node scripts/profile.mjs <status | export [file] [--force] | import <file> [--force] | check [--staged] | hooks>`;
if (cmd === 'status' || !cmd) status();
else if (cmd === 'export') exportProfile();
else if (cmd === 'import') importProfile();
else if (cmd === 'check') check();
else if (cmd === 'hooks') hooks();
else { console.error(usage); process.exit(cmd === 'help' || cmd === '--help' ? 0 : 1); }
