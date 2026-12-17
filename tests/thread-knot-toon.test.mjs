// 第 125 轮：红线、玉璧、同心结挂绳不再是手机上看不清的细线与小噪点
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { THREAD_TOON } from '../src/ui/stage/scenes/thread.js';
import { KNOT_TOON } from '../src/ui/stage/scenes/knot.js';

test('红线与玉璧金边够粗，谷纹是少量大圆钉', () => {
  assert.ok(THREAD_TOON.cord >= .03, '红线半径至少 0.03');
  assert.ok(THREAD_TOON.rim >= .025, '玉璧金边管径至少 0.025');
  assert.ok(THREAD_TOON.studR >= .03, '谷纹圆钉半径至少 0.03');
  const perSide = THREAD_TOON.rings.reduce((n, [, k]) => n + k, 0);
  assert.ok(perSide <= 24, '每面圆钉不超过 24 颗');
  for (const [r] of THREAD_TOON.rings) {
    assert.ok(r - THREAD_TOON.studR > .14, '圆钉不压进璧孔');
    assert.ok(r + THREAD_TOON.studR < .4, '圆钉不跑出璧沿');
  }
});

test('同心结挂绳、挂环、金线都不细于 0.018', () => {
  for (const [k, v] of Object.entries(KNOT_TOON)) assert.ok(v >= .018, k);
});

test('场景代码不再写死 0.016 细红线和 0.014 小谷粒', async () => {
  const src = await readFile(new URL('../src/ui/stage/scenes/thread.js', import.meta.url), 'utf8');
  assert.ok(!src.includes('SphereGeometry(.014'));
  assert.ok(!/\), \.016, \{ radial/.test(src));
});
