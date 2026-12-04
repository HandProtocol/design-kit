#!/usr/bin/env node
// scout: a Mobbin-style capture library of real sites and flows, kept on this machine.
//
//   node scout.mjs capture <url> [--pages 8] [--widths 1440,390] [--tags a,b] [--name "label"]
//                         [--flow flow.json] [--storage state.json] [--delay 1200] [--full-max 9000]
//                         [--no-crawl] [--no-tokens] [--out ~/design-library]
//   node scout.mjs flow <flow.json> [--storage state.json] [--out ...]   (a flow on its own)
//   node scout.mjs index [--out ...]     rebuild the gallery (index.html) from every capture
//   node scout.mjs list  [--out ...]     what the library holds
//
// A capture: one page of every page type (same origin, robots.txt respected, polite delay), each
// at every width: the first screen + the full page (capped), with pattern tags (auth, pricing,
// booking, dashboard, form…), the design tokens measured from computed styles (tokens-probe.js,
// from cth9191/site-clone, MIT), and a DESIGN.draft.md in the Google Stitch DESIGN.md format.
// A flow: scripted steps (goto/click/fill/press/scroll/wait), one screen per step, so a whole
// sign-up or booking journey reads left to right like a Mobbin flow.
//
// The library lives OUTSIDE any repo (default ~/design-library): third-party screens are reference
// material for us, never published.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { launch, PHONE } from './lib/browser.mjs';
import { toDesignMd } from './design-md.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_SRC = fs.readFileSync(path.join(HERE, 'lib/tokens-probe.js'), 'utf8');

const argv = process.argv.slice(2);
const cmd = argv[0];
const VALUED = ['--pages', '--widths', '--tags', '--name', '--flow', '--storage', '--delay', '--full-max', '--out'];
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i > -1 ? argv[i + 1] : d; };
const flag = (k) => argv.includes(`--${k}`);
const positional = argv.slice(1).filter((a, i, arr) => !a.startsWith('--') && !VALUED.includes(arr[i - 1]));
const LIB = path.resolve((opt('out', process.env.DESIGN_LIBRARY || path.join(os.homedir(), 'design-library'))).replace(/^~/, os.homedir()));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => String(s).toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'page';

// ---------- robots.txt (User-agent: * group only) ----------
async function robots(origin) {
  try {
    const r = await fetch(origin + '/robots.txt', { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return () => true;
    const lines = (await r.text()).split(/\r?\n/).map((l) => l.replace(/#.*/, '').trim());
    // RFC 9309: '*' is a wildcard, a trailing '$' anchors the end, the longest matching rule wins, Allow wins ties.
    const rules = []; let star = false;
    for (const l of lines) {
      const [k, ...rest] = l.split(':'); const v = rest.join(':').trim(); const key = (k || '').toLowerCase();
      if (key === 'user-agent') star = v === '*';
      else if (star && (key === 'disallow' || key === 'allow') && v) {
        const end = v.endsWith('$'); const body = end ? v.slice(0, -1) : v;
        const re = new RegExp('^' + body.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (end ? '$' : ''));
        rules.push({ allow: key === 'allow', len: v.length, re });
      }
    }
    return (u) => {
      const x = new URL(u); const p = x.pathname + x.search; let best = null;
      for (const r of rules) if (r.re.test(p) && (!best || r.len > best.len || (r.len === best.len && r.allow))) best = r;
      return !best || best.allow;
    };
  } catch { return () => true; }
}

// One URL per page type: "/" , "/pricing", "/blog/*" (one item per collection), like /jury does.
function typeOf(u) {
  const segs = new URL(u).pathname.split('/').filter(Boolean);
  if (!segs.length) return 'home';
  return segs.length === 1 ? segs[0] : segs[0] + '-item';
}

async function pickPages(page, start, max, allowed) {
  const origin = new URL(start).origin;
  const types = new Map([['home', start]]);
  const queue = [start]; const seen = new Set(queue);
  for (let n = 0; queue.length && n < 12 && types.size < max; n++) {
    const u = queue.shift();
    try { await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }); await sleep(600); } catch { continue; }
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.href)).catch(() => []);
    for (const h of hrefs) {
      let next; try { next = new URL(h); } catch { continue; }
      next.hash = ''; next.search = '';
      if (next.origin !== origin || seen.has(next.href)) continue;
      if (/\.(pdf|zip|jpe?g|png|webp|gif|svg|mp4|xml|txt)$/i.test(next.pathname)) continue;
      if (/\/(cdn-cgi|wp-admin|wp-json|api)\//.test(next.pathname) || /logout|signout/i.test(next.pathname)) continue;
      if (/^\/(home|homepage|index(\.html?)?)\/?$/i.test(next.pathname)) continue;
      seen.add(next.href);
      if (!allowed(next.href)) continue;
      queue.push(next.href);
      const t = typeOf(next.href);
      if (!types.has(t) && types.size < max) types.set(t, next.href);
    }
  }
  return [...types.entries()].map(([type, url]) => ({ type, url }));
}

// ---------- in-page helpers ----------
const SETTLE = async (page) => {
  await page.evaluate(async () => {
    try { await document.fonts.ready; } catch {}
    // walk the page so lazy images and reveal-on-scroll content paint, then go back up
    const h = document.documentElement.scrollHeight; const step = Math.max(400, innerHeight * 0.8);
    for (let y = 0; y < Math.min(h, 20000); y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    scrollTo(0, 0); await new Promise((r) => setTimeout(r, 500));
  }).catch(() => {});
};

const DISMISS = async (page) => {
  // Cookie/consent banners: press the accept button if there is an obvious one. Never anything else.
  const re = /^(accept( all)?( cookies)?|allow all|agree|i agree|got it|ok|okay|alle akzeptieren|aceptar)$/i;
  try {
    const btns = await page.$$('button, [role=button], a');
    for (const b of btns.slice(0, 400)) {
      const t = ((await b.innerText().catch(() => '')) || '').trim();
      if (t.length < 20 && re.test(t) && (await b.isVisible().catch(() => false))) { await b.click({ timeout: 1500 }).catch(() => {}); await sleep(400); break; }
    }
  } catch {}
};

// Pattern tags: the Mobbin-ish "what is this screen" labels. Heuristic, cheap, honest.
const PATTERNS = () => {
  const q = (s) => document.querySelectorAll(s);
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const text = (document.body.innerText || '').slice(0, 60000);
  const lower = text.toLowerCase();
  const tags = new Set();
  const pw = [...q('input[type=password]')].filter(vis).length;
  const inputs = [...q('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select')].filter(vis);
  if (pw) tags.add(/sign ?up|create (an )?account|register/.test(lower) ? 'signup' : 'login');
  if (!pw && inputs.length && inputs.length <= 2 && [...q('input[type=email]')].some(vis)) tags.add('newsletter');
  if (inputs.length >= 3) tags.add('form');
  if ([...q('input[type=search], [role=search]')].some(vis)) tags.add('search');
  if (/pricing|per month|\/ ?mo\b|billed (annually|monthly)/.test(lower) && (text.match(/[$€£]\s?\d/g) || []).length >= 3) tags.add('pricing');
  if (/\/(cart|checkout|basket)/.test(location.pathname) || /add to (cart|bag)/.test(lower)) tags.add('commerce');
  if (/book (now|a|an|your)|schedule|appointment|reserve|availability/.test(lower)) tags.add('booking');
  if ([...q('[class*=calendar], [role=grid]')].some(vis)) tags.add('calendar');
  if ([...q('table')].filter(vis).length && [...q('aside, nav')].some((n) => { const r = n.getBoundingClientRect(); return r.height > innerHeight * 0.6 && r.width < 320; })) tags.add('dashboard');
  if ([...q('details, [class*=faq], [id*=faq]')].length || /frequently asked/.test(lower)) tags.add('faq');
  if ([...q('[role=dialog], dialog[open]')].some(vis)) tags.add('modal');
  if ([...q('img')].filter(vis).length >= 12) tags.add('gallery');
  if ([...q('video')].some((v) => vis(v) && v.getBoundingClientRect().top < innerHeight)) tags.add('video-hero');
  if ([...q('iframe[src*="maps"], [class*=mapbox], [class*=leaflet]')].length) tags.add('map');
  if ([...q('[class*=swiper], [class*=slick], [class*=carousel], [class*=embla]')].length) tags.add('carousel');
  if ([...q('canvas')].some(vis)) tags.add('canvas');
  if (window.gsap || window.ScrollTrigger) tags.add('gsap');
  if (window.lenis || document.documentElement.classList.contains('lenis')) tags.add('smooth-scroll');
  if ([...q('[class*=testimonial], blockquote')].some(vis)) tags.add('testimonials');
  if (/^\/(blog|news|journal|articles?|posts?)(\/|$)/.test(location.pathname)) tags.add('content');
  if (/404|not found|page (doesn.t|does not) exist/.test(lower.slice(0, 2000))) tags.add('404');
  return { title: document.title, tags: [...tags], height: document.documentElement.scrollHeight };
};

// Role-aware colours, weighted by painted area / text length (tokens-probe ranks by count only).
const ROLES = () => {
  const toHex = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); if (a < 0.5) return null; return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };
  const bg = {}, ink = {}, border = {}, btn = {}, link = {};
  const add = (m, k, w) => { if (k) m[k] = (m[k] || 0) + w; };
  for (const el of [...document.body.querySelectorAll('*')].slice(0, 6000)) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
    add(bg, toHex(cs.backgroundColor), Math.min(r.width * r.height, innerWidth * innerHeight * 3));
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    if (own) add(ink, toHex(cs.color), own.length);
    if (parseFloat(cs.borderTopWidth) > 0) add(border, toHex(cs.borderTopColor), 1);
    if (el.matches('button, [role=button], a[class*=btn], a[class*=button], input[type=submit]')) add(btn, toHex(cs.backgroundColor), 1);
    if (el.matches('p a, li a, main a')) add(link, toHex(cs.color), 1);
  }
  const top = (m, n = 8) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n).map(([hex, w]) => ({ hex, w: Math.round(w) }));
  // Visual CTAs: links/buttons that LOOK like buttons (opaque fill or a border, button-sized), in
  // DOM order, first screen first. Hashed class names don't hide them.
  const ctas = []; const seen = new Set();
  for (const el of document.querySelectorAll('a[href], button, [role=button], input[type=submit]')) {
    const r = el.getBoundingClientRect(); if (r.height < 28 || r.height > 72 || r.width < 60 || r.width > 420) continue;
    const c = getComputedStyle(el); const fill = toHex(c.backgroundColor); const bordered = parseFloat(c.borderTopWidth) > 0 && toHex(c.borderTopColor);
    if (!fill && !bordered) continue;
    const text = (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 30); if (!text) continue;
    const key = [fill, toHex(c.color), c.borderRadius, c.fontSize].join('|'); if (seen.has(key)) continue; seen.add(key);
    ctas.push({ text, fill, color: toHex(c.color), border: bordered ? `${c.borderTopWidth} solid ${toHex(c.borderTopColor)}` : null, radius: c.borderRadius, padding: c.padding, height: Math.round(r.height), fontSize: c.fontSize, fontWeight: c.fontWeight, letterSpacing: c.letterSpacing, firstScreen: r.top + scrollY < innerHeight });
    if (ctas.length >= 8) break;
  }
  const body = document.documentElement; const cs = getComputedStyle(document.body);
  return { bg: top(bg), ink: top(ink), border: top(border, 5), button: top(btn, 5), link: top(link, 3), ctas, bodyBg: toHex(cs.backgroundColor) || toHex(getComputedStyle(body).backgroundColor) };
};

async function shootPage(ctx, url, width, dir, id, fullMax) {
  const page = await ctx.newPage();
  const res = { width };
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    await DISMISS(page); await SETTLE(page); await sleep(400);
    const topFile = `${id}-${width}-top.jpg`; const fullFile = `${id}-${width}-full.jpg`;
    await page.screenshot({ path: path.join(dir, topFile), type: 'jpeg', quality: 78 });
    const h = await page.evaluate(() => document.documentElement.scrollHeight).catch(() => 0);
    const vw = page.viewportSize().width;
    await page.screenshot({ path: path.join(dir, fullFile), type: 'jpeg', quality: 70, fullPage: true, clip: { x: 0, y: 0, width: vw, height: Math.min(h || 900, fullMax) } }).catch(() => {});
    res.top = topFile; res.full = fs.existsSync(path.join(dir, fullFile)) ? fullFile : null; res.height = h; res.cut = h > fullMax;
    res.meta = await page.evaluate(PATTERNS).catch(() => ({ tags: [] }));
    res.page = page;
  } catch (e) { res.error = String(e.message || e).split('\n')[0]; await page.close().catch(() => {}); }
  return res;
}

async function newCtx(browser, width, storage) {
  const base = width <= 500 ? { ...PHONE, viewport: { width, height: 844 } } : { viewport: { width, height: 900 } };
  if (storage) base.storageState = storage;
  return browser.newContext({ ...base, reducedMotion: 'no-preference', ignoreHTTPSErrors: true });
}

function stampDir(host) {
  const d = new Date().toISOString().slice(0, 10);
  let dir = path.join(LIB, host, d); let n = 2;
  while (fs.existsSync(dir)) dir = path.join(LIB, host, `${d}-${n++}`);
  fs.mkdirSync(path.join(dir, 'shots'), { recursive: true });
  return dir;
}

// ---------- flows ----------
async function runFlow(browser, flow, dir, storage, delay) {
  const widths = flow.widths || [390];
  const out = { name: flow.name || 'flow', start: flow.start, widths, steps: [] };
  fs.mkdirSync(path.join(dir, 'flow'), { recursive: true });
  for (const width of widths) {
    const ctx = await newCtx(browser, width, storage);
    const page = await ctx.newPage();
    let i = 0;
    const snap = async (label, step) => {
      i++;
      const f = `flow/${String(i).padStart(2, '0')}-${slug(label)}-${width}.jpg`;
      await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
      await sleep(step.settle ?? 700);
      await page.screenshot({ path: path.join(dir, f), type: 'jpeg', quality: 78, fullPage: !!step.full }).catch(() => {});
      const meta = await page.evaluate(PATTERNS).catch(() => ({ tags: [] }));
      out.steps.push({ i, width, label, url: page.url(), shot: f, tags: meta.tags, title: meta.title });
    };
    try {
      await page.goto(flow.start, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await DISMISS(page);
      for (const step of [{ label: flow.startLabel || 'start' }, ...(flow.steps || [])]) {
        try {
          if (step.goto) await page.goto(new URL(step.goto, page.url()).href, { waitUntil: 'domcontentloaded', timeout: 45000 });
          if (step.click) await page.locator(step.click).first().click({ timeout: 8000 });
          if (step.hover) await page.locator(step.hover).first().hover({ timeout: 8000 });
          // "$NAME" values come from the environment, so credentials never live in a flow file
          if (step.fill) for (const [sel, val] of Object.entries(step.fill)) { const v = /^\$[A-Z_][A-Z0-9_]*$/.test(String(val)) ? process.env[String(val).slice(1)] : String(val); if (v === undefined) throw new Error(`env ${val} is not set`); await page.locator(sel).first().fill(v, { timeout: 8000 }); }
          if (step.select) for (const [sel, val] of Object.entries(step.select)) await page.locator(sel).first().selectOption(String(val), { timeout: 8000 });
          if (step.press) await page.keyboard.press(step.press);
          if (step.scroll) await page.evaluate((y) => scrollBy(0, y), step.scroll);
          if (step.wait) await sleep(step.wait);
          if (step.waitFor) await page.locator(step.waitFor).first().waitFor({ timeout: 15000 });
          if (step.saveStorage) { const f = path.resolve(String(step.saveStorage).replace(/^~/, os.homedir())); fs.mkdirSync(path.dirname(f), { recursive: true }); await ctx.storageState({ path: f }); fs.chmodSync(f, 0o600); console.log(`session saved → ${f} (keep it off the repo)`); }
          if (step.shot !== false && !step.saveStorage) await snap(step.label || step.click || step.goto || step.press || 'step', step);
          if (step.goto) await sleep(delay);
        } catch (e) {
          out.steps.push({ width, label: step.label || 'step', error: String(e.message || e).split('\n')[0] });
          if (!step.optional) break;
        }
      }
    } catch (e) { out.error = String(e.message || e).split('\n')[0]; }
    await ctx.close();
  }
  return out;
}

// ---------- capture ----------
async function capture(url) {
  if (!/^https?:\/\//.test(url)) url = 'https://' + url;
  const start = new URL(url).href; const origin = new URL(start).origin; const host = new URL(start).host;
  const widths = String(opt('widths', '1440,390')).split(',').map(Number).filter(Boolean);
  const max = Math.min(parseInt(opt('pages', '8'), 10), 40);
  const delay = parseInt(opt('delay', '1200'), 10);
  const fullMax = parseInt(opt('full-max', '9000'), 10);
  const storage = opt('storage');
  const dir = stampDir(host);
  const allowed = flag('no-robots') ? () => true : await robots(origin);
  if (!allowed(start)) { console.error(`robots.txt disallows ${start}; pass --no-robots only for a site you own.`); process.exit(2); }
  const browser = await launch();
  const manifest = { url: start, host, date: new Date().toISOString(), name: opt('name', host), tags: (opt('tags', '') || '').split(',').filter(Boolean), widths, pages: [], dir: path.relative(LIB, dir) };
  try {
    let pages = [{ type: 'home', url: start }];
    if (!flag('no-crawl') && max > 1) {
      const ctx = await newCtx(browser, widths[0], storage); const p = await ctx.newPage();
      pages = await pickPages(p, start, max, allowed); await ctx.close();
    }
    console.log(`${host}: ${pages.length} page type(s) × ${widths.length} width(s) → ${dir}`);
    const ctxs = Object.fromEntries(await Promise.all(widths.map(async (w) => [w, await newCtx(browser, w, storage)])));
    for (const pg of pages) {
      const id = slug(pg.type);
      const entry = { id, type: pg.type, url: pg.url, shots: {}, tags: new Set() };
      for (const w of widths) {
        const r = await shootPage(ctxs[w], pg.url, w, path.join(dir, 'shots'), id, fullMax);
        if (r.error) { entry.shots[w] = { error: r.error }; console.log(`  ✗ ${pg.type} @${w}: ${r.error}`); continue; }
        entry.title = entry.title || r.meta.title; (r.meta.tags || []).forEach((t) => entry.tags.add(t));
        entry.shots[w] = { top: 'shots/' + r.top, full: r.full && 'shots/' + r.full, height: r.height, cut: r.cut };
        if (pg.type === 'home' && !flag('no-tokens')) {
          const tokens = await r.page.evaluate(`(() => { ${TOKENS_SRC.replace(/if \(typeof module[\s\S]*$/, '')}\n return tokensProbe(); })()`).catch((e) => ({ error: String(e) }));
          tokens.roles = await r.page.evaluate(ROLES).catch(() => null);
          fs.writeFileSync(path.join(dir, `tokens-${w}.json`), JSON.stringify(tokens, null, 2));
        }
        await r.page.close().catch(() => {});
        console.log(`  ✓ ${pg.type} @${w} ${r.cut ? `(cut at ${fullMax}px of ${r.height})` : ''}`);
      }
      entry.tags = [...entry.tags];
      manifest.pages.push(entry);
      await sleep(delay);
    }
    for (const c of Object.values(ctxs)) await c.close();
    const flowPath = opt('flow');
    if (flowPath) manifest.flow = await runFlow(browser, JSON.parse(fs.readFileSync(flowPath, 'utf8')), dir, storage, delay);
  } finally { await browser.close(); }
  manifest.tagsAll = [...new Set(manifest.pages.flatMap((p) => p.tags).concat(manifest.tags))];
  fs.writeFileSync(path.join(dir, 'capture.json'), JSON.stringify(manifest, null, 2));
  const t = ['1440', String(widths[0])].map((w) => path.join(dir, `tokens-${w}.json`)).find((f) => fs.existsSync(f));
  if (t) {
    const mobile = path.join(dir, 'tokens-390.json');
    const md = toDesignMd(JSON.parse(fs.readFileSync(t, 'utf8')), fs.existsSync(mobile) ? JSON.parse(fs.readFileSync(mobile, 'utf8')) : null, { host, url: start, date: manifest.date.slice(0, 10) });
    fs.writeFileSync(path.join(dir, 'DESIGN.draft.md'), md);
  }
  buildIndex();
  console.log(`\ncapture: ${dir}\ngallery: ${path.join(LIB, 'index.html')}`);
}

async function flowOnly(file) {
  const flow = JSON.parse(fs.readFileSync(file, 'utf8'));
  const host = new URL(flow.start).host; const dir = stampDir(host);
  const browser = await launch();
  let f; try { f = await runFlow(browser, flow, dir, opt('storage'), parseInt(opt('delay', '1200'), 10)); } finally { await browser.close(); }
  const manifest = { url: flow.start, host, date: new Date().toISOString(), name: opt('name', `${host} · ${f.name}`), tags: (opt('tags', '') || '').split(',').filter(Boolean), widths: f.widths, pages: [], flow: f, dir: path.relative(LIB, dir) };
  manifest.tagsAll = [...new Set(f.steps.flatMap((s) => s.tags || []).concat(manifest.tags))];
  fs.writeFileSync(path.join(dir, 'capture.json'), JSON.stringify(manifest, null, 2));
  buildIndex();
  console.log(`flow: ${f.steps.filter((s) => !s.error).length} screens → ${dir}\ngallery: ${path.join(LIB, 'index.html')}`);
  const errs = f.steps.filter((s) => s.error); if (errs.length) console.log('stopped at:', errs.map((e) => `${e.label}: ${e.error}`).join('; '));
}

// ---------- gallery ----------
function allCaptures() {
  if (!fs.existsSync(LIB)) return [];
  const out = [];
  for (const host of fs.readdirSync(LIB)) {
    const hd = path.join(LIB, host); if (!fs.statSync(hd).isDirectory()) continue;
    for (const d of fs.readdirSync(hd)) {
      const m = path.join(hd, d, 'capture.json');
      if (!fs.existsSync(m)) continue;
      try {
        const c = JSON.parse(fs.readFileSync(m, 'utf8')); c.dir = path.relative(LIB, path.join(hd, d));
        const t = ['1440', '390'].map((w) => path.join(hd, d, `tokens-${w}.json`)).find((f) => fs.existsSync(f));
        if (t) { const tk = JSON.parse(fs.readFileSync(t, 'utf8')); c.swatches = [...new Set([...(tk.roles?.bg || []).slice(0, 4), ...(tk.roles?.ink || []).slice(0, 2), ...(tk.roles?.button || []).slice(0, 3)].map((x) => x.hex))].slice(0, 8); c.fonts = (tk.loadedFonts || []).map((f) => f.split(' ')[0]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3); }
        c.hasDesign = fs.existsSync(path.join(hd, d, 'DESIGN.draft.md')) || fs.existsSync(path.join(hd, d, 'DESIGN.md'));
        out.push(c);
      } catch {}
    }
  }
  return out.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function buildIndex() {
  fs.mkdirSync(LIB, { recursive: true });
  const data = allCaptures();
  fs.writeFileSync(path.join(LIB, 'library.json'), JSON.stringify(data, null, 2));
  const tpl = fs.readFileSync(path.join(HERE, 'lib/gallery.html'), 'utf8');
  fs.writeFileSync(path.join(LIB, 'index.html'), tpl.replace('/*__DATA__*/[]', JSON.stringify(data).replace(/</g, '\\u003c')));
  return data;
}

// ---------- main ----------
if (cmd === 'capture' && positional[0]) await capture(positional[0]);
else if (cmd === 'flow' && positional[0]) await flowOnly(positional[0]);
else if (cmd === 'index') { const d = buildIndex(); console.log(`${d.length} capture(s) → ${path.join(LIB, 'index.html')}`); }
else if (cmd === 'list') { for (const c of allCaptures()) console.log(`${c.date.slice(0, 10)}  ${c.host.padEnd(32)} ${String(c.pages.length).padStart(2)} pages${c.flow ? `  flow:${c.flow.name}(${c.flow.steps.length})` : ''}  [${(c.tagsAll || []).join(', ')}]  ${c.dir}`); }
else {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 20).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(cmd ? 1 : 0);
}
