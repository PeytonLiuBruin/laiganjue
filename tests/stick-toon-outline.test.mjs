// 第 135 轮：签筒外轮廓只露出约 1.3px，筒里的签挤成一团分不清。
// painter.mesh 支持 edge 线宽倍数与面上的 seam 深色面边，签筒用 2 倍以上外轮廓，签条每个面描深色细线。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPainter, edgeColor } from '../src/ui/models/painter.js';
import { box } from '../src/ui/models/geometry.js';
import { paintStickScene, STICK_TOON } from '../src/ui/stick-scene.js';
import { createStickPhysics } from '../src/core/stick-physics.js';

function fakeCanvas() {
  const strokes = [];
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'stroke') return () => strokes.push({ color: String(t.strokeStyle), width: t.lineWidth });
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx, strokes };
}

test('签筒外轮廓至少 2 倍、签条面边描深色、金箍加高', () => {
  assert.ok(STICK_TOON.edge >= 2);
  assert.ok(STICK_TOON.seam >= 1 && STICK_TOON.seam <= 1.6);
  assert.ok(STICK_TOON.ring >= 8);
});

test('mesh 的 edge 把外轮廓线宽按倍数放大', () => {
  const widths = (edge) => {
    const { ctx, strokes } = fakeCanvas();
    createPainter(ctx, 360, 360).mesh(box(40, 40, 40, '#e8463c'), { edge });
    return Math.max(...strokes.map((s) => s.width));
  };
  assert.ok(Math.abs(widths(2.4) / widths(1) - 2.4) < 1e-6);
});

test('带 seam 的面用轮廓色描边，不带的仍用本色', () => {
  const { ctx, strokes } = fakeCanvas();
  const faces = box(40, 40, 40, '#f6d68a').map((f) => ({ ...f, seam: 1.1 }));
  createPainter(ctx, 360, 360).mesh(faces, { banded: true, outlined: false });
  assert.ok(strokes.length > 0 && strokes.every((s) => s.width === 1.1 && s.color === edgeColor('#f6d68a')));
});

test('灵签舞台：签条带深色面边，签筒外轮廓按 STICK_TOON.edge 画', () => {
  const { ctx, strokes } = fakeCanvas();
  paintStickScene(ctx, 360, 400, createStickPhysics({ kind: 'qian' }));
  assert.ok(strokes.some((s) => s.width === STICK_TOON.seam && s.color === edgeColor('#f6d68a')), '签条没有深色面边');
  const ow = 2.6 * Math.max(.75, Math.min(360 / 350, 400 / 340, 1.22));
  assert.ok(strokes.some((s) => Math.abs(s.width - ow * STICK_TOON.edge) < 1e-6), '外轮廓没有放大');
});

test('面带 bias 时排序靠前画在后面：签筒下金箍不再被筒身盖住', () => {
  assert.ok(STICK_TOON.ringBias > 0);
  const order = (biasOnGold) => {
    const fills = [];
    const t = {};
    const ctx = new Proxy(t, {
      get: (o, k) => (k in o ? o[k] : k === 'fill' ? () => fills.push(String(o.fillStyle)) : () => {}),
      set: (o, k, v) => { o[k] = v; return true; },
    });
    // 金面在红面后方 5 个单位：不带偏移时先画金、后画红（被盖住）
    const red = box(40, 40, 2, '#d8402e');
    const gold = box(40, 40, 2, '#ffc93c').map((f) => ({ ...f, points: f.points.map(([x, y, z]) => [x, y, z - 5]), bias: biasOnGold }));
    createPainter(ctx, 360, 360).mesh([...red, ...gold], { banded: true, outlined: false });
    return fills;
  };
  const isGold = (c) => { const [r, g, b] = c.match(/\d+/g).map(Number); return r > 150 && g > 110 && b < 100; };
  assert.equal(isGold(order(0).at(-1)), false, '不带偏移时最后画的是红面');
  assert.equal(isGold(order(STICK_TOON.ringBias).at(-1)), true, '带偏移后最后画的是金面');
});
