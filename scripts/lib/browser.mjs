// Playwright for the design-kit tools. ESM ignores NODE_PATH, so resolve by absolute path:
// $PLAYWRIGHT_MODULE, the project's own copy, the one `install.sh --playwright` makes, gstack's, then npm's global one.
// Chromium runs with its own sandbox off, because it can't start on many Linux setups or inside Claude Code's
// command sandbox. Inside that command sandbox, the Bash call that runs a tool needs it off too.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { KIT_DIR, PLAYWRIGHT_DIR } from './catalog.mjs';

const SETUP = `${path.join(KIT_DIR, 'install.sh')} --playwright`;

export function candidates() {
  const out = [process.env.PLAYWRIGHT_MODULE];
  try { out.push(createRequire(path.join(process.cwd(), 'noop.js')).resolve('playwright')); } catch {}
  out.push(path.join(PLAYWRIGHT_DIR, 'node_modules/playwright/index.mjs'));
  out.push(path.join(os.homedir(), '.claude/skills/gstack/node_modules/playwright/index.mjs'));
  try {
    const root = execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    out.push(path.join(root, 'playwright', 'index.mjs'));
  } catch {}
  return [...new Set(out)].filter((p) => p && fs.existsSync(p));
}

export function cachedChromes() {
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(), '.cache', 'ms-playwright');
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()
    .flatMap((d) => ['chrome-linux64/chrome', 'chrome-linux/chrome'].map((r) => path.join(root, d, r)))
    .filter((p) => fs.existsSync(p));
}

// Try every Playwright install with its own browser, then any cached Chromium build, so a
// version bump in one install (its browser not downloaded yet) never blocks a run.
export async function launch(extraArgs = []) {
  const args = ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...extraArgs];
  const errors = [];
  const mods = [];
  for (const p of candidates()) {
    try { const pw = await import(pathToFileURL(p).href); mods.push(pw.chromium || pw.default?.chromium); } catch (e) { errors.push(`${p}: ${e.message.split('\n')[0]}`); }
  }
  if (!mods.length) { console.error(`The browser tools are not set up yet. Run: ${SETUP}`); process.exit(1); }
  for (const chromium of mods) {
    try { return await chromium.launch({ chromiumSandbox: false, args }); } catch (e) { errors.push(e.message.split('\n')[0]); }
  }
  for (const executablePath of cachedChromes()) {
    for (const chromium of mods) {
      try { return await chromium.launch({ executablePath, chromiumSandbox: false, args }); } catch (e) { errors.push(e.message.split('\n')[0]); }
    }
  }
  console.error('No Chromium would start:\n  ' + errors.join('\n  ') + `\nRun: ${SETUP}\nOn Linux, missing system libraries need: npx playwright install-deps chromium`);
  process.exit(1);
}

export const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
};
