#!/usr/bin/env node
// unstack.mjs: split one real photo into pixel-aligned transparent layers for a layered scroll page.
//
// The model (Nano Banana 3, through the vendored google-gemini/demolab pipeline) draws each layer from
// the photo. Then this script checks the layers against the photo, offline, and can put the photo's
// own pixels back into a layer, so a real person's face is never the model's drawing.
//
//   node unstack.mjs split <photo> --out <dir> --layer "name|opaque|what it holds" --layer "name|transparent|..." [options]
//   node unstack.mjs check <dir>          alignment and recomposition report (no API, exits 1 on a failure)
//   node unstack.mjs preview <dir>        writes <dir>/preview.html: layer toggles, depth, pointer and scroll parallax
//
// split options:
//   --layer "name|opaque|text"         back to front. The first is usually the opaque plate (the scene with
//                                      everything in front removed and the gap filled). The rest are transparent.
//   --keep-original name[,name]        take that layer's colour from the photo and only its shape (alpha) from
//                                      the model. Use it for every real person and every real product.
//   --raw name=file.png                use a layer you already made (AI Studio, Photoshop) instead of calling the API
//   --ratio auto|16:9|4:5|...          default auto: the supported ratio nearest the photo (the photo is centre-cropped to it)
//   --size 1K|2K|4K                    default 2K
//   --model <id>                       default $GEMINI_IMAGE_MODEL, else the pipeline's default (gemini-nano-banana-3)
//   --confirm-spend                    without it, split prints the plan and the prompts and calls nothing.
//                                      Each layer is one paid image call: ask the owner first.
//
// Needs: ./install.sh --nano-banana (installs the pipeline's sharp + @google/genai), and GEMINI_API_KEY
// in the environment or in a .env outside the repo (node --env-file=/path/.env unstack.mjs ...).

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import process from 'node:process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const VENDOR = process.env.DESIGN_KIT || path.join(os.homedir(), '.claude/design-kit/vendor');
export const PIPELINE_DIR = path.join(VENDOR, 'gemini-demolab/skills/nano-banana-parallax/scripts');
export const RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];

// Alignment thresholds, on 0-255 RGB. A layer the model redrew or nudged shows up as drift on its
// opaque pixels; a straight cut-out of the photo stays near zero.
export const LIMITS = { meanDiff: 12, farShare: 0.05, farDiff: 40, plateStillThere: 10, maxCover: 0.95 };

let sharpMod = null;
export function loadSharp() {
  if (sharpMod) return sharpMod;
  try {
    sharpMod = createRequire(path.join(PIPELINE_DIR, 'package.json'))('sharp');
  } catch {
    throw new Error(`sharp not found under ${PIPELINE_DIR}. Run: ~/.claude/skills/design-kit/install.sh --nano-banana`);
  }
  return sharpMod;
}

const ratioValue = (r) => { const [a, b] = r.split(':').map(Number); return a / b; };

export function pickRatio(width, height, wanted = 'auto') {
  if (wanted !== 'auto') {
    if (!RATIOS.includes(wanted)) throw new Error(`--ratio ${wanted} is not one of ${RATIOS.join(', ')}`);
    return wanted;
  }
  const r = width / height;
  return RATIOS.reduce((best, cand) =>
    Math.abs(Math.log(ratioValue(cand) / r)) < Math.abs(Math.log(ratioValue(best) / r)) ? cand : best);
}

export function cropBox(width, height, ratio) {
  const target = ratioValue(ratio);
  if (Math.abs(width / height - target) < 1e-3) return { left: 0, top: 0, width, height };
  if (width / height > target) {
    const w = Math.round(height * target);
    return { left: Math.floor((width - w) / 2), top: 0, width: w, height };
  }
  const h = Math.round(width / target);
  return { left: 0, top: Math.floor((height - h) / 2), width, height: h };
}

export function parseLayer(spec) {
  const parts = spec.split('|');
  if (parts.length < 3) throw new Error(`--layer "${spec}": use "name|opaque|text" or "name|transparent|text"`);
  const [name, bg, ...rest] = parts.map((p) => p.trim());
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new Error(`layer name "${name}": lowercase letters, digits and hyphens`);
  if (!['opaque', 'transparent'].includes(bg)) throw new Error(`layer "${name}": background must be opaque or transparent`);
  return { name, background: bg, text: rest.join('|') };
}

export function layerPrompt(layer) {
  const keep =
    'Keep the exact framing of the reference photo, pixel for pixel: do not move, resize, re-pose, relight, ' +
    'restyle or redraw anything that stays in this layer.';
  if (layer.background === 'opaque') {
    return `Unstack this photo into depth layers. Output only the back plate: ${layer.text}. ${keep} ` +
      'Remove everything in front of it and fill the uncovered areas so the plate is complete, matching the ' +
      'surrounding texture, perspective and light. No people or objects that are not in the photo.';
  }
  return `Unstack this photo into depth layers. Output only this layer: ${layer.text}. ${keep} ` +
    'Everything that is not part of this layer is completely transparent. Clean edges, no halo, RGBA PNG.';
}

async function rgba(file, width, height) {
  const sharp = loadSharp();
  const { data, info } = await sharp(file).ensureAlpha()
    .resize(width, height, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

// Colour from the photo, alpha from the layer.
export async function keepOriginal(sourceFile, layerFile, outFile) {
  const sharp = loadSharp();
  const meta = await sharp(sourceFile).metadata();
  const src = await rgba(sourceFile, meta.width, meta.height);
  const lay = await rgba(layerFile, meta.width, meta.height);
  const out = Buffer.from(src.data);
  for (let i = 3; i < out.length; i += 4) out[i] = lay.data[i];
  await sharp(out, { raw: { width: meta.width, height: meta.height, channels: 4 } }).png().toFile(outFile);
  return outFile;
}

async function readManifest(dir) {
  const file = path.join(dir, 'manifest.json');
  if (!fs.existsSync(file)) throw new Error(`${file} not found (run split first)`);
  return JSON.parse(await fsp.readFile(file, 'utf8'));
}

export async function split(photo, opts) {
  const sharp = loadSharp();
  const layers = opts.layers.map(parseLayer);
  if (layers.length < 2) throw new Error('give at least two --layer specs, back to front');
  const names = new Set(layers.map((l) => l.name));
  if (names.size !== layers.length) throw new Error('layer names must be unique');
  const keep = new Set(opts.keepOriginal || []);
  for (const k of keep) if (!names.has(k)) throw new Error(`--keep-original ${k}: no such layer`);
  const raw = new Map((opts.raw || []).map((r) => {
    const i = r.indexOf('=');
    if (i < 1) throw new Error(`--raw "${r}": use name=file.png`);
    return [r.slice(0, i), path.resolve(r.slice(i + 1))];
  }));
  for (const k of raw.keys()) if (!names.has(k)) throw new Error(`--raw ${k}: no such layer`);

  const meta = await sharp(photo).metadata();
  const ratio = pickRatio(meta.width, meta.height, opts.ratio || 'auto');
  const box = cropBox(meta.width, meta.height, ratio);
  const size = opts.size || '2K';
  const out = path.resolve(opts.out);
  const needApi = layers.filter((l) => !raw.has(l.name));

  const plan = {
    source: path.resolve(photo), ratio, size, crop: box,
    model: opts.model || process.env.GEMINI_IMAGE_MODEL || '(pipeline default: gemini-nano-banana-3)',
    paidCalls: needApi.length,
    layers: layers.map((l) => ({ ...l, keepOriginal: keep.has(l.name), raw: raw.get(l.name) || null, prompt: layerPrompt(l) })),
  };
  if (needApi.length && !opts.confirmSpend) {
    console.log(JSON.stringify(plan, null, 2));
    console.log(`\nDry run: ${needApi.length} paid image call(s) planned, none made. Re-run with --confirm-spend once the owner has said yes.`);
    return { plan, dryRun: true };
  }

  await fsp.mkdir(path.join(out, 'work'), { recursive: true });
  const source = path.join(out, 'source.png');
  await sharp(photo).rotate().extract(box).png().toFile(source);

  let generateImage = null;
  if (needApi.length) {
    if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) {
      throw new Error('GEMINI_API_KEY is not set. Put it in a .env outside the repo and run: node --env-file=<that .env> unstack.mjs ...');
    }
    ({ generateImage } = await import(pathToFileURL(path.join(PIPELINE_DIR, 'layer_pipeline.mjs')).href));
  }

  const done = [];
  for (const l of layers) {
    let rawFile = raw.get(l.name);
    if (!rawFile) {
      rawFile = path.join(out, 'work', `${l.name}-raw.png`);
      const call = { aspectRatio: ratio, imageSize: size, background: l.background };
      if (opts.model) call.model = opts.model;
      await generateImage(layerPrompt(l), rawFile, [source], call);
    }
    const file = path.join(out, `${String(done.length).padStart(2, '0')}-${l.name}.png`);
    if (l.background === 'transparent' && !(await sharp(rawFile).metadata()).hasAlpha) {
      console.warn(`WARN  layer ${l.name}: ${rawFile} has no alpha channel. check will fail it; re-roll or fix the file.`);
    }
    if (keep.has(l.name)) {
      await keepOriginal(source, rawFile, file);
    } else {
      const { width, height } = await sharp(source).metadata();
      const img = await rgba(rawFile, width, height);
      let pipe = sharp(img.data, { raw: { width, height, channels: 4 } });
      if (l.background === 'opaque') pipe = pipe.removeAlpha();
      await pipe.png().toFile(file);
    }
    done.push({ name: l.name, background: l.background, text: l.text, file: path.basename(file), keepOriginal: keep.has(l.name), madeFrom: raw.has(l.name) ? 'raw file' : 'api' });
    console.log(`layer ${l.name} -> ${file}`);
  }

  const manifest = { source: 'source.png', original: path.basename(photo), ratio, size, crop: box, model: plan.model, createdAt: new Date().toISOString(), layers: done };
  await fsp.writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`manifest -> ${path.join(out, 'manifest.json')}\nNext: node unstack.mjs check ${out}`);
  return { manifest, dryRun: false };
}

export async function check(dir) {
  const sharp = loadSharp();
  const m = await readManifest(dir);
  const { width, height } = await sharp(path.join(dir, m.source)).metadata();
  const src = await rgba(path.join(dir, m.source), width, height);
  const n = width * height;
  const report = { width, height, layers: [], recomposition: null, passed: true };

  const imgs = [];
  for (const l of m.layers) imgs.push({ ...l, px: await rgba(path.join(dir, l.file), width, height) });

  // 1. Each transparent layer: do its opaque pixels match the photo?
  for (const l of imgs) {
    if (l.background !== 'transparent') continue;
    let count = 0, sum = 0, far = 0;
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      if (l.px.data[i + 3] < 200) continue;
      const d = (Math.abs(l.px.data[i] - src.data[i]) + Math.abs(l.px.data[i + 1] - src.data[i + 1]) + Math.abs(l.px.data[i + 2] - src.data[i + 2])) / 3;
      count++; sum += d; if (d > LIMITS.farDiff) far++;
    }
    const cover = count / n;
    const mean = count ? sum / count : 0;
    const farShare = count ? far / count : 0;
    const opaque = cover > LIMITS.maxCover;
    const ok = count > 0 && !opaque && (l.keepOriginal || (mean <= LIMITS.meanDiff && farShare <= LIMITS.farShare));
    if (!ok) report.passed = false;
    report.layers.push({
      name: l.name, cover: +cover.toFixed(4), meanDiff: +mean.toFixed(2), farShare: +farShare.toFixed(4), ok,
      note: count === 0 ? 'layer is empty' :
        opaque ? 'no transparency: the image came back opaque, so it would hide every layer behind it. Re-roll it' :
        l.keepOriginal ? 'photo pixels; check the outline by eye in preview.html' :
        ok ? 'aligned with the photo' :
        'redrawn or shifted: re-roll it, or --keep-original if it is a real person or product',
    });
  }

  // 2. The opaque plate must not still show what was cut out in front of it (parallax would reveal a double).
  const plate = imgs.find((l) => l.background === 'opaque');
  if (plate) {
    let count = 0, sum = 0;
    for (let p = 0; p < n; p++) {
      const i = p * 4;
      const covered = imgs.some((l) => l.background === 'transparent' && l.px.data[i + 3] >= 200);
      if (!covered) continue;
      count++;
      sum += (Math.abs(plate.px.data[i] - src.data[i]) + Math.abs(plate.px.data[i + 1] - src.data[i + 1]) + Math.abs(plate.px.data[i + 2] - src.data[i + 2])) / 3;
    }
    const mean = count ? sum / count : 0;
    const ok = count === 0 || mean > LIMITS.plateStillThere;
    if (!ok) report.passed = false;
    report.layers.unshift({ name: plate.name, plateDiffBehindCutouts: +mean.toFixed(2), ok, note: ok ? 'cut-out areas are filled' : 'the plate still shows the cut-out objects: re-roll it' });
  }

  // 3. Put the stack back together: it should look like the photo.
  const comp = Buffer.alloc(n * 3);
  for (const l of imgs) {
    for (let p = 0; p < n; p++) {
      const i = p * 4, o = p * 3;
      const a = l.background === 'opaque' ? 1 : l.px.data[i + 3] / 255;
      for (let c = 0; c < 3; c++) comp[o + c] = Math.round(l.px.data[i + c] * a + comp[o + c] * (1 - a));
    }
  }
  let sum = 0;
  for (let p = 0; p < n; p++) for (let c = 0; c < 3; c++) sum += Math.abs(comp[p * 3 + c] - src.data[p * 4 + c]);
  const mean = sum / (n * 3);
  report.recomposition = { meanDiff: +mean.toFixed(2), ok: mean <= LIMITS.meanDiff * 1.5 };
  if (!report.recomposition.ok) report.passed = false;
  await sharp(comp, { raw: { width, height, channels: 3 } }).png().toFile(path.join(dir, 'work-recomposed.png'));

  await fsp.writeFile(path.join(dir, 'check.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

export async function preview(dir) {
  const m = await readManifest(dir);
  const [rw, rh] = m.ratio.split(':').map(Number);
  const count = m.layers.length;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = m.layers.map((l, i) => {
    const depth = count > 1 ? (i / (count - 1)).toFixed(2) : '0';
    return `<label><input type="checkbox" checked data-i="${i}"> ${esc(l.name)}${l.keepOriginal ? ' (photo pixels)' : ''}
      <input type="range" min="0" max="1" step="0.05" value="${depth}" data-depth="${i}" aria-label="${esc(l.name)} depth"></label>`;
  }).join('\n');
  const imgs = m.layers.map((l, i) => `<img src="${encodeURI(l.file)}" alt="" data-layer="${i}" style="z-index:${i}">`).join('\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Layers: ${esc(m.original)}</title>
<style>
:root{color-scheme:dark;font:14px/1.4 system-ui,sans-serif;background:#121214;color:#ececec}
body{margin:0;display:grid;grid-template-columns:minmax(0,1fr) 280px;min-height:100dvh}
.stage{position:relative;overflow:hidden;align-self:center;margin:16px;aspect-ratio:${rw}/${rh};max-height:calc(100dvh - 32px)}
.stage img{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;will-change:transform}
.stage.solo img{opacity:.08}.stage.solo img.on{opacity:1}
aside{padding:16px;border-left:1px solid #2a2a2e;display:grid;gap:12px;align-content:start}
label{display:grid;gap:4px}input[type=range]{width:100%}
small{color:#9a9aa2}
@media (max-width:760px){body{grid-template-columns:1fr}aside{border-left:0;border-top:1px solid #2a2a2e}}
</style></head><body>
<div class="stage" id="stage">${imgs}</div>
<aside>
<strong>${esc(m.original)}</strong><small>${m.ratio}, ${count} layers, back to front. Depth 0 stays still, 1 moves most.</small>
${rows}
<label>Scroll <input type="range" id="scroll" min="0" max="1" step="0.01" value="0"></label>
<label><input type="checkbox" id="pointer" checked> Pointer parallax</label>
<small>Hover a layer name to see it alone.</small>
</aside>
<script>
const stage=document.getElementById('stage'),imgs=[...stage.querySelectorAll('img')];
const depth=i=>+document.querySelector('[data-depth="'+i+'"]').value;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let px=0,py=0;
function draw(){const s=+document.getElementById('scroll').value;
 imgs.forEach((im,i)=>{const d=depth(i);const ty=-s*d*8,tx=still?0:px*d*2.5,tyP=still?0:py*d*1.5;
  im.style.transform='translate('+tx+'%,'+(ty+tyP)+'%) scale('+(1+s*d*0.06)+')';});}
document.querySelectorAll('[data-i]').forEach(cb=>{cb.onchange=()=>{imgs[cb.dataset.i].hidden=!cb.checked};
 const lab=cb.closest('label');lab.onmouseenter=()=>{stage.classList.add('solo');imgs[cb.dataset.i].classList.add('on')};
 lab.onmouseleave=()=>{stage.classList.remove('solo');imgs[cb.dataset.i].classList.remove('on')};});
document.querySelectorAll('input[type=range]').forEach(r=>r.oninput=draw);
stage.onpointermove=e=>{if(!document.getElementById('pointer').checked)return;const b=stage.getBoundingClientRect();
 px=(e.clientX-b.left)/b.width-.5;py=(e.clientY-b.top)/b.height-.5;draw()};
stage.onpointerleave=()=>{px=py=0;draw()};draw();
</script></body></html>
`;
  const file = path.join(dir, 'preview.html');
  await fsp.writeFile(file, html);
  return file;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { values, positionals } = parseArgs({
    args: rest, allowPositionals: true,
    options: {
      out: { type: 'string' }, layer: { type: 'string', multiple: true }, raw: { type: 'string', multiple: true },
      'keep-original': { type: 'string', multiple: true }, ratio: { type: 'string' }, size: { type: 'string' },
      model: { type: 'string' }, 'confirm-spend': { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  if (!cmd || values.help || cmd === 'help') {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 27).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    return;
  }
  if (cmd === 'split') {
    if (!positionals[0] || !values.out) throw new Error('usage: split <photo> --out <dir> --layer ... (see --help)');
    await split(positionals[0], {
      out: values.out, layers: values.layer || [], raw: values.raw,
      keepOriginal: (values['keep-original'] || []).flatMap((v) => v.split(',')).map((s) => s.trim()).filter(Boolean),
      ratio: values.ratio, size: values.size, model: values.model, confirmSpend: values['confirm-spend'],
    });
  } else if (cmd === 'check') {
    const r = await check(positionals[0] || '.');
    for (const l of r.layers) console.log(`${l.ok ? 'ok  ' : 'FAIL'}  ${l.name.padEnd(16)} ${l.note}${l.meanDiff !== undefined ? ` (drift ${l.meanDiff}, far ${(l.farShare * 100).toFixed(1)}%, covers ${(l.cover * 100).toFixed(1)}%)` : ''}`);
    console.log(`${r.recomposition.ok ? 'ok  ' : 'FAIL'}  recomposed       stack vs photo, mean diff ${r.recomposition.meanDiff}`);
    if (!r.passed) process.exit(1);
  } else if (cmd === 'preview') {
    console.log(await preview(positionals[0] || '.'));
  } else {
    throw new Error(`unknown command "${cmd}" (split, check, preview)`);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((err) => { console.error(`Error: ${err.message}`); process.exit(1); });
}
