// 青云梯 2D 回退画法的云（第 101 轮）：深靛描边底连成一体、淡蓝暗段加纯白亮段的硬边月牙，不再是渐变珠光球

import test from 'node:test';
import assert from 'node:assert/strict';
import { drawLadder, CLOUD_2D } from '../src/ui/models/fortune.js';
import { createPainter } from '../src/ui/models/painter.js';

function fakeCanvas() {
  const fills = [], gradients = [];
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => { const g = { addColorStop() {} }; gradients.push(g); return g; };
      if (k === 'fill') return () => fills.push(typeof t.fillStyle === 'string' ? t.fillStyle : 'gradient');
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx, fills };
}

test('云分前后两团，每团先铺描边底再逐朵铺暗段与亮段', () => {
  const { ctx, fills } = fakeCanvas();
  drawLadder(createPainter(ctx, 360, 360), { revealMix: 0 }, 0);
  const edges = fills.filter((f) => f === CLOUD_2D.edge).length;
  const shades = fills.filter((f) => f === CLOUD_2D.shade).length;
  const lit = fills.filter((f) => f === CLOUD_2D.fill).length;
  assert.equal(edges, 7, '后团 4 朵、前团 3 朵的描边底');
  assert.equal(shades, 7);
  assert.ok(lit >= 7, '每朵都有纯白亮段');
  const firstShade = fills.indexOf(CLOUD_2D.shade);
  assert.ok(fills.slice(0, firstShade).filter((f) => f === CLOUD_2D.edge).length === 4, '后团 4 朵描边底都在第一朵暗段之前，外轮廓连成一体');
});

test('亮段完整落在暗段圆内，留出右下硬边月牙', () => {
  const [dx, dy] = CLOUD_2D.lift;
  assert.ok(Math.hypot(dx, dy) + CLOUD_2D.litScale <= 1, '亮段不越出暗段');
  assert.ok(dx < 0 && dy < 0, '亮段偏左上，暗段在右下');
});

test('云的配色：暗段偏冷淡蓝，描边深靛，和浅蓝天空拉得开', () => {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  assert.ok(ratio(CLOUD_2D.edge, '#8fd3ff') >= 4, '描边与天空对比 4:1 以上');
  assert.ok(lum(CLOUD_2D.shade) < lum(CLOUD_2D.fill), '暗段比亮段暗');
});
