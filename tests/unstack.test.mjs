// Self-test for scripts/unstack.mjs: run with `node --test tests/`. Offline: synthetic images and
// --raw layers only, never the image API. Skips when the pipeline's sharp is not installed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const U = await import(path.join(KIT, 'scripts/unstack.mjs'));
let sharp = null;
try { sharp = U.loadSharp(); } catch { /* not installed */ }
const skip = sharp ? false : 'run install.sh --nano-banana first (sharp missing)';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dk-unstack-'));
const W = 400, H = 500;
const BOX = { x: 140, y: 150, w: 120, h: 220 }; // the "person"

// Draw an RGBA buffer: gradient backdrop (optional) + a red box (optional, offset dx).
async function draw(file, { backdrop = true, box = true, dx = 0, boxColor = [210, 40, 60] } = {}) {
  const buf = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (backdrop) { buf[i] = 60 + (x * 120) / W; buf[i + 1] = 40 + (y * 100) / H; buf[i + 2] = 160; buf[i + 3] = 255; }
    if (box && x >= BOX.x + dx && x < BOX.x + BOX.w + dx && y >= BOX.y && y < BOX.y + BOX.h) {
      buf[i] = boxColor[0]; buf[i + 1] = boxColor[1]; buf[i + 2] = boxColor[2]; buf[i + 3] = 255;
    }
  }
  await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).png().toFile(file);
  return file;
}

const LAYERS = ['backdrop|opaque|the sky and wall, person removed', 'person|transparent|the person'];
const f = (n) => path.join(TMP, n);

test('pickRatio and cropBox', () => {
  assert.equal(U.pickRatio(1080, 1350), '4:5');
  assert.equal(U.pickRatio(1920, 1080), '16:9');
  assert.equal(U.pickRatio(3024, 4032), '3:4');
  assert.equal(U.pickRatio(1000, 1000, '9:16'), '9:16');
  assert.throws(() => U.pickRatio(10, 10, '7:3'));
  assert.deepEqual(U.cropBox(1920, 1080, '16:9'), { left: 0, top: 0, width: 1920, height: 1080 });
  assert.deepEqual(U.cropBox(1000, 1000, '4:5'), { left: 100, top: 0, width: 800, height: 1000 });
  assert.deepEqual(U.cropBox(1000, 1000, '16:9'), { left: 0, top: 218, width: 1000, height: 563 });
});

test('parseLayer and prompts', () => {
  assert.deepEqual(U.parseLayer('sky|opaque|the sky | and hills'), { name: 'sky', background: 'opaque', text: 'the sky|and hills' });
  assert.throws(() => U.parseLayer('Sky|opaque|x'));
  assert.throws(() => U.parseLayer('sky|clear|x'));
  assert.match(U.layerPrompt({ name: 'p', background: 'transparent', text: 'the person' }), /completely transparent/);
  assert.match(U.layerPrompt({ name: 'b', background: 'opaque', text: 'the wall' }), /fill the uncovered areas/);
});

test('split without --confirm-spend calls nothing and writes nothing', { skip }, async () => {
  const photo = await draw(f('dry.png'));
  const out = f('dry-out');
  const r = await U.split(photo, { out, layers: LAYERS });
  assert.equal(r.dryRun, true);
  assert.equal(r.plan.paidCalls, 2);
  assert.equal(fs.existsSync(out), false);
});

test('aligned raw layers pass check; preview is written', { skip }, async () => {
  const photo = await draw(f('photo.png'));
  const out = f('good');
  const r = await U.split(photo, {
    out, layers: LAYERS,
    raw: [`backdrop=${await draw(f('plate.png'), { box: false })}`, `person=${await draw(f('person.png'), { backdrop: false })}`],
  });
  assert.equal(r.dryRun, false);
  const rep = await U.check(out);
  assert.equal(rep.passed, true, JSON.stringify(rep));
  const person = rep.layers.find((l) => l.name === 'person');
  assert.ok(Math.abs(person.cover - (BOX.w * BOX.h) / (W * H)) < 0.01);
  const html = fs.readFileSync(await U.preview(out), 'utf8');
  assert.match(html, /01-person\.png/);
  assert.match(html, /prefers-reduced-motion/);
});

test('a shifted (redrawn) subject fails check', { skip }, async () => {
  const photo = await draw(f('photo2.png'));
  const out = f('shifted');
  await U.split(photo, {
    out, layers: LAYERS,
    raw: [`backdrop=${await draw(f('plate2.png'), { box: false })}`, `person=${await draw(f('person2.png'), { backdrop: false, dx: 40 })}`],
  });
  const rep = await U.check(out);
  assert.equal(rep.passed, false);
  assert.equal(rep.layers.find((l) => l.name === 'person').ok, false);
});

test('a plate that still shows the subject fails check', { skip }, async () => {
  const photo = await draw(f('photo3.png'));
  const out = f('ghost');
  await U.split(photo, {
    out, layers: LAYERS,
    raw: [`backdrop=${photo}`, `person=${await draw(f('person3.png'), { backdrop: false })}`],
  });
  const rep = await U.check(out);
  assert.equal(rep.layers.find((l) => l.name === 'backdrop').ok, false);
  assert.equal(rep.passed, false);
});

test('--keep-original puts the photo pixels back under the model alpha', { skip }, async () => {
  const photo = await draw(f('photo4.png'));
  const out = f('keep');
  await U.split(photo, {
    out, layers: LAYERS, keepOriginal: ['person'],
    raw: [`backdrop=${await draw(f('plate4.png'), { box: false })}`, `person=${await draw(f('person4.png'), { backdrop: false, boxColor: [20, 200, 20] })}`],
  });
  const { data } = await sharp(path.join(out, '01-person.png')).raw().toBuffer({ resolveWithObject: true });
  const i = ((BOX.y + 10) * W + BOX.x + 10) * 4;
  assert.deepEqual([data[i], data[i + 1], data[i + 2], data[i + 3]], [210, 40, 60, 255]);
  const rep = await U.check(out);
  assert.equal(rep.passed, true, JSON.stringify(rep));
});

test('a "transparent" layer that came back opaque fails check', { skip }, async () => {
  const photo = await draw(f('photo5.png'));
  const out = f('opaque');
  await U.split(photo, {
    out, layers: LAYERS, keepOriginal: ['person'],
    raw: [`backdrop=${await draw(f('plate5.png'), { box: false })}`, `person=${photo}`],
  });
  const rep = await U.check(out);
  const person = rep.layers.find((l) => l.name === 'person');
  assert.equal(person.ok, false);
  assert.match(person.note, /no transparency/);
});

test('cleanup', () => fs.rmSync(TMP, { recursive: true, force: true }));
