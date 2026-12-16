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

// 第 118 轮：底座硬边三段明暗，金色托圈加粗
import { bandColor, BAND_STOPS } from '../src/ui/models/painter.js';
import { BALL_BASE_RING } from '../src/ui/models/objects.js';

test('底座分段明暗只有三种颜色，不再逐面渐变出竖纹', () => {
  const colors = new Set();
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2;
    for (const y of [-.9, -.3, 0, .4, .9]) {
      const k = Math.sqrt(1 - y * y);
      colors.add(bandColor('#8a5cf0', [Math.cos(a) * k, y, Math.sin(a) * k]));
    }
  }
  assert.ok(colors.size <= 3, `实际 ${colors.size} 种`);
  assert.ok(BAND_STOPS.dark < BAND_STOPS.light);
});

test('水晶球底座用 banded 网格，托圈 2px 以上并带深色轮廓', () => {
  assert.ok(BALL_BASE_RING >= 2);
  const { ctx, strokes } = fakeCanvas();
  drawBall(createPainter(ctx, 360, 360), { progress: 0 }, 0);
  assert.ok(strokes.some((s) => s.color === '#ffc93c' && s.width >= 2), '金色托圈加粗');
  assert.ok(!strokes.some((s) => s.color === '#ffc93c' && s.width < 2), '没有 1px 金线');
});
