// 第 121 轮：灵摆 2D 回退画法卡通化。盘沿深色轮廓、盘面刻线加粗、「是 / 否」立起来的粗白字深描边，
// 水晶锥改饱和薰衣草紫。toon=false 时保持旧画法。

import test from 'node:test';
import assert from 'node:assert/strict';
import { createPainter } from '../src/ui/models/painter.js';
import { drawPendulum, PENDULUM_2D, PENDULUM_BASE_FRONT } from '../src/ui/models/objects.js';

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

function record(state, palette) {
  const p = createPainter(fakeCtx(), 360, 360, { pitch: .38, ...(palette ? { palette } : {}) });
  const texts = [], lines = [], meshes = [], rings = [];
  const { text, line, mesh, ring } = p;
  p.ring = (r, y, color, op, width) => { rings.push({ r, y, color, width }); return ring(r, y, color, op, width); };
  p.text = (v, pos, o) => { texts.push({ v, pos, o }); return text(v, pos, o); };
  p.line = (pts, color, width, op, o) => { lines.push({ pts, color, width }); return line(pts, color, width, op, o); };
  p.mesh = (faces, o) => { meshes.push(faces); return mesh(faces, o); };
  drawPendulum(p, state, 0);
  return { p, texts, lines, meshes, rings };
}

test('卡通模式：是 / 否四个字是 800 粗白字、深色描边、立在盘面上', () => {
  const { texts } = record({ x: 0, y: 0 });
  assert.equal(texts.length, 4);
  for (const t of texts) {
    assert.equal(t.o.weight, PENDULUM_2D.label.weight);
    assert.ok(t.o.size >= 18);
    assert.equal(t.o.color, PENDULUM_2D.label.fill);
    assert.equal(t.o.stroke, PENDULUM_2D.rimOutline);
    assert.deepEqual(t.o.v, [0, 1, 0]);
  }
});

test('选中项换主色加粗', () => {
  const { p, texts } = record({ x: 0, y: 0, result: 'no' });
  const no = texts.filter((t) => t.v === '否');
  assert.ok(no.every((t) => t.o.color === p.palette.accent && t.o.weight === PENDULUM_2D.label.selectedWeight));
});

test('盘沿与盘底前半圈有深色粗轮廓，刻线不细于 2px', () => {
  const { lines, rings } = record({ x: 0, y: 0 });
  assert.ok(rings.some((l) => l.color === PENDULUM_2D.rimOutline && l.width >= 2.4 && l.r === 121));
  assert.ok(rings.filter((l) => l.color !== PENDULUM_2D.rimOutline).every((l) => l.width >= 2));
  assert.ok(lines.some((l) => l.pts === PENDULUM_BASE_FRONT && l.color === PENDULUM_2D.rimOutline));
  assert.ok(PENDULUM_BASE_FRONT.every(([, , z]) => z >= -1e-9));
  assert.ok(PENDULUM_2D.ringWidth >= 2);
});

test('水晶锥是薰衣草紫，不再是灰蓝', () => {
  const { meshes } = record({ x: 0, y: 0 });
  const colors = new Set(meshes.flat().map((f) => f.color));
  assert.ok(colors.has(PENDULUM_2D.crystal));
  assert.ok(!colors.has('#afbbca'));
});

test('toon=false 退回旧画法：平贴细字、灰蓝水晶锥', () => {
  const { texts, meshes } = record({ x: 0, y: 0 }, { metal: '#c9a45c', stone: '#e8dcc0', accent: '#8a473e', text: '#333', ink: '#333', glass: '#9cd', toon: false });
  assert.ok(texts.every((t) => t.o.weight === 400 && t.o.size === 16));
  assert.ok(meshes.flat().some((f) => f.color === '#afbbca'));
});
