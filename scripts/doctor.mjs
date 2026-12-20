#!/usr/bin/env node
// doctor: what is in the design kit, and what works on this computer right now. It only looks: it installs,
// changes and sends nothing.
//
//   node scripts/doctor.mjs                  every tool: Ready, Needs setup or Paid, with the next step
//   node scripts/doctor.mjs --level new      only what suits that person: new, maker or pro
//   node scripts/doctor.mjs --json           the same, for scripts
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { KIT_DIR, VENDOR, loadCatalog, pickRepos, reposOf } from './lib/catalog.mjs';
import { cachedChromes, candidates } from './lib/browser.mjs';

const home = os.homedir();
const exists = (...p) => fs.existsSync(path.join(...p));
const onPath = (cmd) => (process.env.PATH || '').split(path.delimiter)
  .some((d) => d && ['', '.exe', '.cmd'].some((ext) => fs.existsSync(path.join(d, cmd + ext))));
const skillsDir = process.env.CLAUDE_SKILLS || path.join(home, '.claude/skills');

function pluginNames() {
  try { return Object.keys(JSON.parse(fs.readFileSync(path.join(home, '.claude/plugins/installed_plugins.json'), 'utf8')).plugins).map((k) => k.split('@')[0]); } catch { return []; }
}
const hasSkill = (name) => exists(skillsDir, name) || exists(process.cwd(), '.claude/skills', name) || pluginNames().includes(name);

function hasChrome() {
  if (process.env.CHROME_PATH) return fs.existsSync(process.env.CHROME_PATH);
  return ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome'].some(onPath)
    || ['/Applications/Google Chrome.app', '/Applications/Microsoft Edge.app', '/Applications/Chromium.app'].some((p) => fs.existsSync(p));
}

let browser;
async function hasBrowser() {
  if (browser !== undefined) return browser;
  browser = false;
  for (const p of candidates()) {
    try { const pw = await import(pathToFileURL(p).href); if (fs.existsSync((pw.chromium || pw.default?.chromium).executablePath()) || cachedChromes().length) { browser = true; break; } } catch {}
  }
  return browser;
}

const install = './install.sh';

// One need → null when met, or the next step in words.
async function missing(need, tool, cat) {
  const [kind, name] = need.split(':');
  switch (kind) {
    case 'repo': return exists(VENDOR, name, '.git') ? null : `${install} --only ${tool.id}`;
    case 'link': return exists(skillsDir, name) ? null : `${install} --only ${tool.id} --link-skills`;
    case 'browser': return await hasBrowser() ? null : `${install} --playwright`;
    case 'pkg': return exists(VENDOR, 'gemini-demolab/skills/nano-banana-parallax/scripts/node_modules/sharp') ? null : `${install} --nano-banana`;
    case 'skill': return hasSkill(name) ? null : tool.setup;
    case 'cmd': return onPath(name) ? null : tool.setup || `install ${name}`;
    case 'chrome': return hasChrome() ? null : 'install Google Chrome';
    case 'node22': return Number(process.versions.node.split('.')[0]) >= 22 ? null : 'install Node 22 or newer';
    case 'key': return process.env[name] ? null : `set ${name} in your own terminal (never paste a key into a chat)`;
    default: throw new Error(`catalog.json: ${tool.id} has an unknown need "${need}"`);
  }
}

export async function examine(cat) {
  const out = [];
  for (const t of cat.tools) {
    let steps = [];
    for (const n of t.needs) { const s = await missing(n, t, cat); if (s) steps.push(s); }
    // "--only x --link-skills" and "--nano-banana" already fetch the tool itself.
    const covers = steps.some((s) => s.startsWith(install) && /--link-skills|--nano-banana/.test(s));
    if (covers) steps = steps.filter((s) => s !== `${install} --only ${t.id}`);
    const mb = pickRepos(cat, reposOf(t).join(',')).filter((r) => !exists(VENDOR, r, '.git')).reduce((a, r) => a + cat.repos[r].mb, 0);
    out.push({ id: t.id, name: t.name, gives: t.gives, set: t.set, level: t.level, cost: t.cost, note: t.note, read: t.read,
      status: steps.length ? 'setup' : 'ready', downloadMB: Math.round(mb * 10) / 10, next: [...new Set(steps)] });
  }
  return out;
}

export const forLevel = (cat, rows, level) => {
  const order = Object.keys(cat.levels);
  return rows.filter((r) => order.indexOf(r.level) <= order.indexOf(level));
};

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 7).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
  }
  const cat = loadCatalog();
  const i = args.findIndex((a) => a === '--level' || a.startsWith('--level='));
  const level = i < 0 ? null : args[i].includes('=') ? args[i].split('=')[1] : args[i + 1];
  if (i >= 0 && !cat.levels[level]) { console.error(`--level is one of: ${Object.entries(cat.levels).map(([k, v]) => `${k} (${v.name})`).join(', ')}`); process.exit(1); }
  let rows = await examine(cat);
  if (level) rows = forLevel(cat, rows, level);
  if (args.includes('--json')) console.log(JSON.stringify(rows, null, 2));
  else {
    const ready = rows.filter((r) => r.status === 'ready').length;
    console.log(`Design kit${level ? `, for: ${cat.levels[level].name}` : ''}. ${ready} of ${rows.length} tools are ready on this computer.`);
    for (const [set, title] of Object.entries(cat.sets)) {
      const group = rows.filter((r) => r.set === set);
      if (group.length) console.log(`\n${title}`);
      for (const r of group) {
        console.log(`  ${r.status === 'ready' ? '[ready]' : '[setup]'} ${r.name}${r.cost === 'paid' ? ' (costs money)' : ''}: ${r.gives}`);
        if (r.note) console.log(`          Note: ${r.note}`);
        r.next.forEach((s, k) => console.log(`          ${k ? 'then' : 'To set up'}: ${s}${!k && r.downloadMB && s.startsWith(install) ? `  (${r.downloadMB} MB)` : ''}`));
      }
    }
    if (rows.some((r) => r.status === 'setup')) console.log(`\nRun the ./install.sh lines from ${KIT_DIR.replace(home, '~')}`);
    if (rows.some((r) => r.status === 'setup' && r.set === 'core')) console.log('All of Core in one go: ./install.sh --link-skills --playwright');
    console.log(`\nEverything is free unless it says otherwise. Nothing here spends money without asking first.`);
  }
}
