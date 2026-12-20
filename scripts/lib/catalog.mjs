// Reads catalog.json, the one list of what is in the kit. install.sh, doctor.mjs and getdesign.mjs use it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const KIT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const VENDOR = process.env.DESIGN_KIT || path.join(os.homedir(), '.claude/design-kit/vendor');
export const PLAYWRIGHT_DIR = path.join(os.homedir(), '.cache/design-kit');

export function loadCatalog(file = process.env.DESIGN_KIT_CATALOG || path.join(KIT_DIR, 'catalog.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export const reposOf = (tool) => tool.needs.filter((n) => n.startsWith('repo:')).map((n) => n.slice(5));

// What install.sh should fetch: a comma list of "core", "all", tool ids and repo folders.
export function pickRepos(cat, want = 'core') {
  const names = new Set();
  for (const w of want.split(',').map((s) => s.trim()).filter(Boolean)) {
    const tool = cat.tools.find((t) => t.id === w);
    if (w === 'all') Object.keys(cat.repos).forEach((r) => names.add(r));
    else if (w === 'core') cat.tools.filter((t) => t.set === 'core').flatMap(reposOf).forEach((r) => names.add(r));
    else if (tool) reposOf(tool).forEach((r) => names.add(r));
    else if (cat.repos[w]) names.add(w);
    else throw new Error(`no tool called "${w}". Known: ${cat.tools.map((t) => t.id).join(', ')}`);
  }
  return Object.keys(cat.repos).filter((r) => names.has(r));
}

// Lines for the shell: `rows <what>` → folder|url|commit|mb ; `links` → folder|skill name|path inside the folder
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const [cmd, want] = process.argv.slice(2);
  const cat = loadCatalog();
  try {
    if (cmd === 'rows') for (const r of pickRepos(cat, want)) console.log([r, cat.repos[r].url, cat.repos[r].commit, cat.repos[r].mb].join('|'));
    else if (cmd === 'links') for (const [r, v] of Object.entries(cat.repos)) for (const [name, p] of Object.entries(v.links || {})) console.log([r, name, p].join('|'));
    else throw new Error('usage: catalog.mjs rows <core|all|names> | links');
  } catch (e) { console.error(e.message); process.exit(1); }
}
