// 第 120 轮：天球生肖铜牌正面原是 36 片扇形拼成的圆，2D 回退画法里片与片之间露出浅色放射细线。
// 现在画完铜牌后再盖一整块圆面，颜色与原正面一致，正面不再有拼缝。

import test from 'node:test';
import assert from 'node:assert/strict';
import { createPainter, shadeColor } from '../src/ui/models/painter.js';
import { drawSky, SKY_MEDALLION_FACE } from '../src/ui/models/objects.js';

function fakeCtx() {
  const grad = () => ({ addColorStop() {} });
  return new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return grad;
      if (k === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
}

function faces(state, palette) {
  const p = createPainter(fakeCtx(), 360, 360, { pitch: .10, ...(palette ? { palette } : {}) });
  const calls = [], face = p.face;
  p.face = (pts, color, o) => { calls.push({ pts, color }); return face(pts, color, o); };
  drawSky(p, state, 0);
  return { p, calls };
}

test('铜牌正面是一整块圆面：72 个顶点、半径 43、贴在正面 z≈41', () => {
  assert.equal(SKY_MEDALLION_FACE.length, 72);
  for (const [x, y, z] of SKY_MEDALLION_FACE) {
    assert.ok(Math.abs(Math.hypot(x, y - 7) - 43) < 1e-6);
    assert.ok(z > 41 && z < 42);
  }
});

test('生肖天球画出整块正面，颜色与原来正面同色', () => {
  const { p, calls } = faces({ kind: 'animal', glyph: '午' });
  const cover = calls.find((c) => c.pts === SKY_MEDALLION_FACE);
  assert.ok(cover, '盖了一整块正面');
  assert.equal(cover.color, shadeColor(p.palette.stone, p.view([0, 0, 1])));
});

test('星座天球与非卡通模式不画铜牌正面', () => {
  assert.ok(!faces({ kind: 'star', stars: [], lines: [] }).calls.some((c) => c.pts === SKY_MEDALLION_FACE));
  const { calls } = faces({ kind: 'animal', glyph: '子' }, { metal: '#c9a45c', stone: '#e8dcc0', accent: '#8a473e', text: '#333', ink: '#333', glass: '#9cd', toon: false });
  assert.ok(!calls.some((c) => c.pts === SKY_MEDALLION_FACE));
});
