#!/usr/bin/env node
// design-md: measured tokens → a DESIGN.md draft in the Google Stitch format (YAML front matter of
// colors / typography / rounded / spacing / components, then the prose sections the getdesign.md
// library uses). The numbers are measured; the prose is a skeleton for Claude to write from the
// screenshots. Never ship the draft as-is: name the roles, cut the one-offs, write the rules.
//
//   node design-md.mjs <capture-dir | tokens-1440.json> [--mobile tokens-390.json] [--out DESIGN.md]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const hexOf = (c) => {
  if (!c) return null;
  if (c.startsWith('#')) return c.toLowerCase();
  const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  if (a < 0.5) return null;
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const sat = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
const near = (a, b) => rgb(a).reduce((s, v, i) => s + Math.abs(v - rgb(b)[i]), 0) < 18;
const firstFamily = (f) => (f || '').split(',')[0].replace(/["']/g, '').trim();
const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? `${Math.round(n * 10) / 10}px` : v; };
const lh = (lineHeight, size) => { const l = parseFloat(lineHeight), s = parseFloat(size); return l && s && /px$/.test(lineHeight) ? (Math.round((l / s) * 100) / 100).toFixed(2) : lineHeight === 'normal' ? '1.2' : lineHeight; };

export function toDesignMd(t, tm, meta = {}) {
  const roles = t.roles || {};
  const used = [];
  const take = (h) => { if (h && !used.some((u) => near(u, h))) { used.push(h); return h; } return null; };
  const colors = {};
  const canvas = take(roles.bodyBg) || take(roles.bg?.[0]?.hex) || '#ffffff';
  colors.canvas = canvas;
  const dark = lum(canvas) < 0.25;
  for (const b of roles.bg || []) { const h = b.hex; if (near(h, canvas)) continue; if (!colors.surface && Math.abs(lum(h) - lum(canvas)) < 0.12) colors.surface = take(h); else if (!colors['surface-contrast'] && Math.abs(lum(h) - lum(canvas)) > 0.4) colors['surface-contrast'] = take(h); }
  const inks = (roles.ink || []).map((x) => x.hex).filter((h) => contrast(h, canvas) >= 3);
  if (inks[0]) colors.ink = take(inks[0]);
  const muted = inks.find((h) => colors.ink && !near(h, colors.ink) && contrast(h, canvas) < contrast(colors.ink, canvas));
  if (muted) colors['ink-muted'] = take(muted);
  const ctas = (roles.ctas || []).map((c) => ({ ...c, background: c.fill || 'transparent' }));
  const ctaFill = ctas.find((c) => c.fill && !near(c.fill, canvas))?.fill;
  const btn = ctaFill || (roles.button || []).map((x) => x.hex).find((h) => !near(h, canvas) && (sat(h) > 0.25 || contrast(h, canvas) > 4));
  if (btn) { colors.primary = take(btn) || btn; colors['on-primary'] = contrast('#ffffff', btn) >= contrast('#111111', btn) ? '#ffffff' : '#111111'; }
  const accentPool = [...(roles.link || []), ...(roles.button || []), ...(roles.bg || []), ...(roles.ink || [])].map((x) => x.hex).filter((h) => sat(h) > 0.35);
  for (const h of accentPool) { if (!colors.accent) colors.accent = take(h); else if (!colors['accent-2']) colors['accent-2'] = take(h); }
  const link = roles.link?.[0]?.hex; if (link && !Object.values(colors).some((c) => near(c, link))) colors.link = link;
  const hair = (roles.border || []).map((x) => x.hex).find((h) => !near(h, canvas)); if (hair) colors.hairline = take(hair) || hair;
  if (!colors.ink) colors.ink = dark ? '#f5f5f5' : '#111111';

  const H = t.headings || {};
  const style = (h, fallbackSize) => h && ({ fontFamily: firstFamily(h.fontFamily), fontSize: px(h.fontSize || fallbackSize), fontWeight: Number(h.fontWeight) || 400, lineHeight: lh(h.lineHeight, h.fontSize), letterSpacing: h.letterSpacing === 'normal' ? '0px' : px(h.letterSpacing) });
  const typography = {};
  if (H.h1) typography['display'] = style(H.h1);
  if (H.h2) typography['heading-1'] = style(H.h2);
  if (H.h3) typography['heading-2'] = style(H.h3);
  if (H.h4) typography['heading-3'] = style(H.h4);
  const body = t.body || {}; typography['body'] = style({ ...body, fontWeight: 400, letterSpacing: body.letterSpacing });
  if (H.p && H.p.fontSize !== body.fontSize) typography['body-lg'] = style(H.p);
  const solid = (b) => { const h = hexOf(b.background); return h && !near(h, canvas); };
  const btnList = ctas.length ? ctas : (t.buttons || []);
  const b0 = btnList.find(solid) || btnList[0];
  if (b0) typography['button'] = { fontFamily: firstFamily(body.fontFamily), fontSize: px(b0.fontSize), fontWeight: Number(b0.fontWeight) || 500, lineHeight: '1', letterSpacing: b0.letterSpacing === 'normal' ? '0px' : px(b0.letterSpacing) };
  const mobileH1 = tm?.headings?.h1;

  const nums = (arr) => [...new Set((arr || []).map((x) => parseFloat(x.value)).filter((n) => Number.isFinite(n) && n > 0 && n < 400))].sort((a, b) => a - b);
  const radii = nums(t.radii).filter((n) => n < 60);
  const rounded = {}; ['sm', 'md', 'lg', 'xl'].forEach((k, i) => { if (radii[i] !== undefined) rounded[k] = `${radii[i]}px`; });
  if ((t.radii || []).some((x) => parseFloat(x.value) >= 999 || /%/.test(x.value))) rounded.pill = '9999px';
  const spaceVals = [...new Set((t.spacing || []).slice(0, 14).map((x) => parseFloat(x.value)).filter((n) => Number.isFinite(n) && n > 0 && n <= 160))].sort((a, b) => a - b).slice(0, 9);
  const spacing = {}; ['xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'xxxl', 'huge'].forEach((k, i) => { if (spaceVals[i] !== undefined) spacing[k] = `${spaceVals[i]}px`; });

  const components = {};
  if (b0) components['button-primary'] = { backgroundColor: colors.primary ? '{colors.primary}' : hexOf(b0.background) || 'transparent', textColor: colors['on-primary'] ? '{colors.on-primary}' : hexOf(b0.color), typography: '{typography.button}', rounded: px(b0.radius), padding: b0.padding };
  const b1 = btnList.find((b) => b !== b0 && hexOf(b.background) !== hexOf(b0?.background));
  if (b1) components['button-secondary'] = { backgroundColor: hexOf(b1.background) || 'transparent', textColor: hexOf(b1.color), border: b1.border, rounded: px(b1.radius), padding: b1.padding };

  const y = (o, ind = 2) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => (typeof v === 'object' ? `${' '.repeat(ind)}${k}:\n${y(v, ind + 2)}` : `${' '.repeat(ind)}${k}: ${/^#|[{:]/.test(String(v)) ? JSON.stringify(String(v)) : v}`)).join('\n');
  const fonts = [...new Set((t.loadedFonts || []).map((f) => f.replace(/ \d+.*$/, '')))];
  const top = (arr, n) => (arr || []).slice(0, n).map((x) => `\`${x.value}\` ×${x.count}`).join(', ');

  return `---
version: alpha
name: ${meta.host || 'site'}-design-analysis
description: DRAFT measured by design-kit scout from ${meta.url || 'the live page'} on ${meta.date || ''}. Replace this line with one paragraph on the brand's look and feel, written from the screenshots.

colors:
${y(colors)}

typography:
${y(typography)}
${Object.keys(rounded).length ? `\nrounded:\n${y(rounded)}\n` : ''}${Object.keys(spacing).length ? `\nspacing:\n${y(spacing)}\n` : ''}${Object.keys(components).length ? `\ncomponents:\n${y(components)}\n` : ''}---

<!-- DRAFT. Every value above is measured from computed styles (tokens-1440.json${tm ? ', tokens-390.json' : ''}).
     Before using this: rename roles that are wrong, drop one-offs, and write each section below from the
     screenshots in shots/. The getdesign.md files in ~/.claude/design-kit/vendor/awesome-design-md/design-md/
     show how a finished one reads (e.g. notion/, stripe/, airbnb/). -->

## Overview

TODO: two or three sentences. What it sells, the mood, the one thing that makes it recognisable.

## Colors

${Object.entries(colors).map(([k, v]) => `- **${k}** \`${v}\`${k === 'ink' ? ` (contrast on canvas ${contrast(v, canvas).toFixed(1)}:1)` : ''}`).join('\n')}

Measured, ranked by use: ${top(t.colors, 10)}.${(t.gradients || []).length ? `\nGradients: ${top(t.gradients, 3)}.` : ''}

TODO: say what each colour is FOR, and what it is never used for.

## Typography

Fonts loaded: ${fonts.join(', ') || 'none detected (system stack)'}.${(t.fontLinks || []).length ? ` Sources: ${t.fontLinks.slice(0, 3).join(' ')}` : ''}
Type scale in use (size / line-height / weight): ${top(t.typeScale, 8)}.${mobileH1 ? `\nAt 390px the h1 is ${mobileH1.fontSize} / ${mobileH1.lineHeight}.` : ''}

TODO: the hierarchy in words, the pairing logic, letter-spacing habits, when caps are used.

## Layout

Max widths: ${top(t.maxWidths, 4) || 'n/a'}. Spacing in use: ${top(t.spacing, 10)}.
Breakpoints declared: ${(t.breakpoints || []).slice(0, 10).join(', ') || 'none readable'}.
Page: ${t.page?.scrollHeight || '?'}px tall at ${t.viewport?.w}px, ${t.page?.sections?.length || 0} sections.

TODO: grid, container, section rhythm, whitespace philosophy.

## Elevation & Depth

Shadows: ${top(t.shadows, 4) || 'none (flat)'}.${(t.filters || []).length ? ` Filters: ${top(t.filters, 3)}.` : ''}

## Shapes

Radii: ${top(t.radii, 6) || 'square'}.

## Components

${btnList.slice(0, 5).map((b) => `- Button "${b.text}": bg ${hexOf(b.background) || b.background}, text ${hexOf(b.color)}, ${b.border && !/^0px/.test(b.border) ? `border ${b.border}, ` : ''}radius ${b.radius}, padding ${b.padding}, ${b.fontSize}/${b.fontWeight}${b.height ? `, ${b.height}px tall` : ''}${b.transition ? `, transition ${b.transition}` : ''}`).join('\n') || 'TODO'}

TODO: cards, inputs, nav, badges, footer, the signature component.

## Do's and Don'ts

TODO: five of each, specific enough to fail a build.

## Responsive Behavior

TODO: what collapses, what stacks, touch targets, the phone nav.

## Iteration Guide

TODO: how to extend it without breaking it.
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const a = process.argv.slice(2);
  const opt = (k) => { const i = a.indexOf(`--${k}`); return i > -1 ? a[i + 1] : null; };
  const src = a.find((x, i) => !x.startsWith('--') && !['--mobile', '--out'].includes(a[i - 1]));
  if (!src) { console.error('usage: node design-md.mjs <capture-dir | tokens.json> [--mobile tokens-390.json] [--out DESIGN.md]'); process.exit(1); }
  let tPath = src, mPath = opt('mobile'), cap = {};
  if (fs.statSync(src).isDirectory()) {
    tPath = ['1440', '390'].map((w) => path.join(src, `tokens-${w}.json`)).find((f) => fs.existsSync(f));
    mPath = mPath || path.join(src, 'tokens-390.json');
    try { cap = JSON.parse(fs.readFileSync(path.join(src, 'capture.json'), 'utf8')); } catch {}
  }
  const t = JSON.parse(fs.readFileSync(tPath, 'utf8'));
  const tm = mPath && fs.existsSync(mPath) && mPath !== tPath ? JSON.parse(fs.readFileSync(mPath, 'utf8')) : null;
  const md = toDesignMd(t, tm, { host: cap.host || new URL(t.url).host, url: t.url, date: (cap.date || new Date().toISOString()).slice(0, 10) });
  const out = opt('out');
  if (out) { fs.writeFileSync(out, md); console.log(`wrote ${out}`); } else process.stdout.write(md);
}
