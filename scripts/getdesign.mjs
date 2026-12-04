#!/usr/bin/env node
// getdesign: the getdesign.md / VoltAgent awesome-design-md library (84+ brand DESIGN.md files),
// vendored at ~/.claude/design-kit/vendor/awesome-design-md, searchable from the terminal.
//
//   node getdesign.mjs list [query]          brands by category, one line each (query filters)
//   node getdesign.mjs show <brand>          palette swatches, type, radii + the file path
//   node getdesign.mjs use <brand> [--to <file>]   copy a brand's DESIGN.md into the project
//                                            (default: design/reference/<brand>.DESIGN.md; never
//                                            overwrites the project's own DESIGN.md unless --to says so)
//   node getdesign.mjs update                git pull every vendored repo in the design kit
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';

const KIT = process.env.DESIGN_KIT || path.join(os.homedir(), '.claude/design-kit/vendor');
const ROOT = path.join(KIT, 'awesome-design-md');
const DIR = path.join(ROOT, 'design-md');
const [cmd, arg, ...rest] = process.argv.slice(2);
const opt = (k) => { const i = rest.indexOf(`--${k}`); return i > -1 ? rest[i + 1] : null; };

function front(file) {
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/^---\n([\s\S]*?)\n---/);
  const fm = m ? m[1] : '';
  const block = (name) => { const b = fm.match(new RegExp(`^${name}:\\n((?:[ ]{2}.*\\n?)*)`, 'm')); return b ? b[1] : ''; };
  const kv = (txt) => [...txt.matchAll(/^ {2}([\w.-]+):\s*"?([^"\n]*)"?$/gm)].map((x) => [x[1], x[2]]);
  const desc = (fm.match(/^description:\s*(.*)$/m) || [])[1] || '';
  const typo = block('typography');
  const fam = [...new Set([...typo.matchAll(/fontFamily:\s*"?([^"\n]+)"?/g)].map((x) => x[1].trim()))];
  return { desc, colors: kv(block('colors')), fonts: fam, rounded: kv(block('rounded')), lines: src.split('\n').length };
}

function catalog() {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const out = []; let cat = 'Other';
  for (const l of readme.split('\n')) {
    const h = l.match(/^### (.+)/); if (h) { cat = h[1].trim(); continue; }
    const m = l.match(/^- \[\*\*(.+?)\*\*\]\(https:\/\/getdesign\.md\/([^/]+)\/design-md\)\s*-\s*(.*)$/);
    if (m) out.push({ name: m[1], slug: m[2], cat, blurb: m[3].trim() });
  }
  const known = new Set(out.map((o) => o.slug));
  for (const d of fs.readdirSync(DIR)) if (!known.has(d)) out.push({ name: d, slug: d, cat: 'Other', blurb: '' });
  return out.filter((o) => fs.existsSync(path.join(DIR, o.slug, 'DESIGN.md')));
}

const sw = (hex) => { const m = hex.match(/^#?([0-9a-f]{6})$/i); if (!m || !process.stdout.isTTY) return ''; const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); return `\x1b[48;2;${r};${g};${b}m   \x1b[0m`; };
const find = (q) => { const c = catalog(); const s = q.toLowerCase(); return c.find((o) => o.slug.toLowerCase() === s || o.name.toLowerCase() === s) || c.find((o) => o.slug.toLowerCase().startsWith(s) || o.name.toLowerCase().startsWith(s)); };

if (!fs.existsSync(DIR)) { console.error(`Library not found at ${DIR}. git clone --depth 1 https://github.com/VoltAgent/awesome-design-md ${ROOT}`); process.exit(1); }

if (cmd === 'list' || !cmd) {
  const q = (arg || '').toLowerCase(); let cat = '';
  for (const o of catalog().filter((o) => !q || `${o.name} ${o.slug} ${o.cat} ${o.blurb}`.toLowerCase().includes(q))) {
    if (o.cat !== cat) { cat = o.cat; console.log(`\n${cat}`); }
    console.log(`  ${o.slug.padEnd(16)} ${o.blurb.slice(0, 110)}`);
  }
} else if (cmd === 'show' && arg) {
  const o = find(arg); if (!o) { console.error(`no brand "${arg}" (try: list ${arg})`); process.exit(1); }
  const f = path.join(DIR, o.slug, 'DESIGN.md'); const d = front(f);
  console.log(`${o.name} (${o.cat}) · ${d.lines} lines\n${f}\n\n${d.desc.slice(0, 600)}\n`);
  console.log('colors:'); for (const [k, v] of d.colors.slice(0, 24)) console.log(`  ${sw(v)} ${k.padEnd(22)} ${v}`);
  console.log(`\nfonts: ${d.fonts.join(', ')}`); if (d.rounded.length) console.log(`rounded: ${d.rounded.map(([k, v]) => `${k} ${v}`).join(', ')}`);
} else if (cmd === 'use' && arg) {
  const o = find(arg); if (!o) { console.error(`no brand "${arg}"`); process.exit(1); }
  const to = path.resolve(opt('to') || path.join('design', 'reference', `${o.slug}.DESIGN.md`));
  if (fs.existsSync(to) && !rest.includes('--force')) { console.error(`${to} exists; pass --force to replace it`); process.exit(1); }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const src = fs.readFileSync(path.join(DIR, o.slug, 'DESIGN.md'), 'utf8');
  fs.writeFileSync(to, `<!-- Reference design language: ${o.name}, from getdesign.md (VoltAgent/awesome-design-md, MIT). Borrow the system, never the brand: no logos, names, copy or signature artwork. -->\n${src}`);
  console.log(`wrote ${to}`);
} else if (cmd === 'update') {
  for (const d of fs.readdirSync(KIT)) {
    const p = path.join(KIT, d); if (!fs.existsSync(path.join(p, '.git'))) continue;
    try { console.log(`${d}: ${execSync('git pull --ff-only -q && git log -1 --format="%h %cs %s"', { cwd: p }).toString().trim()}`); } catch (e) { console.log(`${d}: pull failed (${String(e.message).split('\n')[0]})`); }
  }
} else { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 11).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); }
