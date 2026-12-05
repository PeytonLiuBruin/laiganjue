// 水晶球 2D 回退画法（第 85 轮）：不透明球体、硬边两段明暗、硬边高光、3px 深紫描边

import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBall, BALL_2D } from '../src/ui/models/objects.js';
import { createPainter } from '../src/ui/models/painter.js';

function fakeCanvas() {
  const fills = [], strokes = [];
  const grad = () => ({ addColorStop() {} });
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return grad;
      if (k === 'fill') return () => fills.push(String(t.fillStyle));
      if (k === 'stroke') return () => strokes.push({ color: String(t.strokeStyle), width: t.lineWidth });
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx, fills, strokes };
}

test('球体先铺不透明暗段，再叠亮段，形成硬边月牙', () => {
  const { ctx, fills } = fakeCanvas();
  drawBall(createPainter(ctx, 360, 360), { progress: 0 }, 0);
  const shade = fills.indexOf(BALL_2D.shade), mid = fills.indexOf(BALL_2D.mid);
  assert.ok(shade >= 0 && mid > shade, '暗段在下、亮段在上');
  assert.ok(fills.includes(BALL_2D.highlight) && fills.includes(BALL_2D.spark), '硬边高光与小亮点');
});

test('外圈 3px 以上深紫描边，不再是 1.2px 浅蓝细边', () => {
  const { ctx, strokes } = fakeCanvas();
  drawBall(createPainter(ctx, 360, 360), { progress: 0 }, 0);
  const rim = strokes.find((s) => s.color === BALL_2D.outline);
  assert.ok(rim, '深紫描边');
  assert.ok(rim.width >= 3);
  assert.ok(!strokes.some((s) => s.width === 1.2), '旧细边已去掉');
});

test('球体颜色和浅色天空拉得开：亮段与天空 #8fd3ff 色相不同', () => {
  const hue = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (!d) return 0;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  for (const c of [BALL_2D.mid, BALL_2D.shade]) assert.ok(Math.abs(hue(c) - hue('#8fd3ff')) > 40, c);
});
