// 第 127 轮揭晓帧对照：同心结「缘」章、红线上飘小红心、青云梯「青云」字与金星，手机上不再是糊字和噪点
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { KNOT_REVEAL, KNOT_MEDAL } from '../src/ui/stage/scenes/knot.js';
import { THREAD_HEARTS } from '../src/ui/stage/scenes/thread.js';
import { LADDER_WORDS, LADDER_STAR } from '../src/ui/stage/scenes/ladder.js';

const lum = (hex) => { const c = new THREE.Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const hsl = (hex) => { const o = {}; new THREE.Color(hex).getHSL(o, THREE.SRGBColorSpace); return o; };

test('「缘」章够大：章面直径不小于 0.36，字面占满章面，金边包住章面', () => {
  assert.ok(KNOT_MEDAL.face * 2 >= .36);
  assert.ok(KNOT_MEDAL.rim > KNOT_MEDAL.face);
  assert.ok(KNOT_MEDAL.label >= KNOT_MEDAL.face * 1.5 && KNOT_MEDAL.label <= KNOT_MEDAL.face * 2);
});

test('「缘」字在奶油章面上看得清，描边粗，发光不把字冲白', () => {
  assert.ok(contrast(KNOT_REVEAL.text, KNOT_MEDAL.faceColor) >= 4, contrast(KNOT_REVEAL.text, KNOT_MEDAL.faceColor).toFixed(1));
  assert.ok(contrast(KNOT_REVEAL.text, KNOT_REVEAL.textStroke) >= 3);
  assert.ok(KNOT_MEDAL.strokeRatio >= .16);
  assert.ok(KNOT_MEDAL.font >= 190 && KNOT_MEDAL.font * (1 + KNOT_MEDAL.strokeRatio) <= 256, '字占满贴图且描边不出界');
  assert.ok(KNOT_REVEAL.textPeak <= .25);
  assert.ok(KNOT_REVEAL.haloSize <= .4);
});

test('上飘小红心不小于 0.07，饱和色、哑光', async () => {
  assert.ok(THREAD_HEARTS.size >= .07);
  const c = hsl(THREAD_HEARTS.color);
  assert.ok(c.s >= .8 && c.l >= .45 && c.l <= .7, `饱和 ${c.s.toFixed(2)} 亮 ${c.l.toFixed(2)}`);
  const src = await readFile(new URL('../src/ui/stage/scenes/thread.js', import.meta.url), 'utf8');
  assert.ok(!src.includes("'#ff8fa0'"), '不再用浅粉小心');
});

test('「青云」字哑光放大、粗描边，金星有深棕描边', () => {
  assert.equal(LADDER_WORDS.metalness, 0);
  assert.ok(LADDER_WORDS.roughness >= .9);
  assert.ok(LADDER_WORDS.w >= 1 && LADDER_WORDS.w / LADDER_WORDS.h === 2);
  assert.ok(LADDER_WORDS.strokeRatio >= .16);
  assert.ok(LADDER_WORDS.size * (1 + LADDER_WORDS.strokeRatio) <= 256, '描边不出贴图');
  assert.ok(contrast('#ffc93c', LADDER_WORDS.stroke) >= 4);
  assert.ok(contrast('#ffc93c', LADDER_STAR.outline) >= 4);
});
