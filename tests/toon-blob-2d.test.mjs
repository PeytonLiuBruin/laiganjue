// 2D 回退画法的 blob（摇钱树树冠、同心结珠子、风铃铃铛）卡通化（第 102 轮）：
// 卡通模式不再用径向渐变，改成暗段整圆 + 左上偏的亮段，交界是硬边月牙。toon=false 仍退回渐变。

import test from 'node:test';
import assert from 'node:assert/strict';
import { createPainter, BLOB_TOON, DEFAULT_PALETTE } from '../src/ui/models/painter.js';
import { drawTree } from '../src/ui/models/fortune.js';

function fakeCanvas() {
  const fills = [], gradients = [], arcs = [];
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => { const g = { addColorStop() {} }; gradients.push(g); return g; };
      if (k === 'fill') return () => fills.push(typeof t.fillStyle === 'string' ? t.fillStyle : 'gradient');
      if (k === 'arc') return (...a) => arcs.push(a);
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx, fills, gradients, arcs };
}
const lum = (css) => { const [r, g, b] = css.match(/\d+/g).map(Number); return .2126 * r + .7152 * g + .0722 * b; };

test('卡通模式 blob 不建渐变，先铺暗段再铺更亮的亮段', () => {
  const { ctx, fills, gradients } = fakeCanvas();
  createPainter(ctx, 360, 360).blob([0, 0, 0], 30, '#5fbf4a', { shine: false });
  assert.equal(gradients.length, 0, '没有径向渐变');
  assert.equal(fills.length, 2);
  assert.ok(fills.every((f) => f.startsWith('rgb(')), '两段都是纯色');
  assert.ok(lum(fills[1]) > lum(fills[0]) + 20, '亮段明显比暗段亮');
});

test('亮段完整落在暗段圆内，留出右下月牙', () => {
  const [dx, dy] = BLOB_TOON.lift;
  assert.ok(Math.hypot(dx, dy) + BLOB_TOON.litScale <= 1);
  assert.ok(dx < 0 && dy < 0, '亮段往左上偏');
  const { ctx, arcs } = fakeCanvas();
  createPainter(ctx, 360, 360).blob([0, 0, 0], 30, '#d94b3a', { shine: false });
  const [[x0, y0, r0], [x1, y1, r1]] = arcs;
  assert.ok(Math.hypot(x1 - x0, y1 - y0) + r1 <= r0 + 1e-6);
  assert.ok(x1 < x0 && y1 < y0);
});

test('toon=false 仍走旧的渐变画法', () => {
  const { ctx, gradients } = fakeCanvas();
  createPainter(ctx, 360, 360, { palette: { ...DEFAULT_PALETTE, toon: false } }).blob([0, 0, 0], 30, '#5fbf4a');
  assert.equal(gradients.length, 1);
});

test('摇钱树树冠六团都是纯色两段', () => {
  const { ctx, fills } = fakeCanvas();
  drawTree(createPainter(ctx, 360, 360), { revealMix: 0 }, 0);
  const greens = fills.filter((f) => f.startsWith('rgb(') && (() => { const [r, g, b] = f.match(/\d+/g).map(Number); return g > r && g > b; })());
  assert.ok(greens.length >= 12, `树冠暗段与亮段至少 12 次纯色填充，实际 ${greens.length}`);
});
