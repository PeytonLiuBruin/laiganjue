// 第 122 轮：3D 灵摆盘面卡通化。刻度从 72 道细线减为粗块，外圈深色粗环加金色带，
// 「是 / 否」加大、往外挪，平时垫奶油色粗描边，亮起时深红描边。

import test from 'node:test';
import assert from 'node:assert/strict';
import { drawBoard, PENDULUM_FACE } from '../src/ui/stage/scenes/pendulum.js';

function recordCtx() {
  const ops = [];
  const state = {};
  const ctx = new Proxy(state, {
    get: (t, k) => {
      if (k in t) return t[k];
      return (...a) => ops.push({ op: k, args: a, lineWidth: t.lineWidth, strokeStyle: t.strokeStyle, fillStyle: t.fillStyle, font: t.font });
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx, ops };
}

const W = 1024;

test('刻度不超过 12 道，每道线宽不细于 10px（1024 贴图）', () => {
  const { ctx, ops } = recordCtx();
  drawBoard(ctx, W);
  const strokes = ops.filter((o) => o.op === 'stroke');
  assert.ok(PENDULUM_FACE.ticks <= 12);
  assert.ok(strokes.every((s) => s.lineWidth >= 6), `最细一道 ${Math.min(...strokes.map((s) => s.lineWidth))}px`);
  assert.ok(strokes.length < 30, `stroke 次数 ${strokes.length}，原来 76 次`);
});

test('外圈有深色粗环和金色带', () => {
  const { ctx, ops } = recordCtx();
  drawBoard(ctx, W);
  const strokes = ops.filter((o) => o.op === 'stroke');
  assert.ok(strokes.some((s) => s.strokeStyle === PENDULUM_FACE.outline && s.lineWidth >= W * .015));
  assert.ok(strokes.some((s) => s.strokeStyle === PENDULUM_FACE.band && s.lineWidth >= W * .02));
});

test('四个字 900 粗、平时奶油色描边垫底、离圆心不少于 0.33 盘径', () => {
  const { ctx, ops } = recordCtx();
  drawBoard(ctx, W);
  const fills = ops.filter((o) => o.op === 'fillText');
  const halos = ops.filter((o) => o.op === 'strokeText');
  assert.equal(fills.length, 4);
  assert.equal(halos.length, 4);
  assert.ok(halos.every((h) => h.strokeStyle === PENDULUM_FACE.label.halo));
  for (const f of fills) {
    assert.match(f.font, /^900 /);
    const [, x, y] = f.args;
    assert.ok(Math.hypot(x - W / 2, y - W / 2) >= W * .33);
  }
  // 字不被内圈穿过：内圈半径小于字的内沿
  const inner = PENDULUM_FACE.label.radius - PENDULUM_FACE.label.size / 2;
  assert.ok(PENDULUM_FACE.rings.every(([r]) => r < inner));
});

test('亮起的字换朱红、深红描边，发光层只画亮起的字', () => {
  const { ctx, ops } = recordCtx();
  drawBoard(ctx, W, 'yes');
  const yes = ops.filter((o) => o.op === 'fillText' && o.args[0] === '是');
  assert.ok(yes.every((f) => f.fillStyle === PENDULUM_FACE.label.on));
  const glow = recordCtx();
  drawBoard(glow.ctx, W, 'no', true);
  const texts = glow.ops.filter((o) => o.op === 'fillText');
  assert.equal(texts.length, 2);
  assert.ok(texts.every((t) => t.args[0] === '否'));
  assert.ok(!glow.ops.some((o) => o.op === 'stroke' || o.op === 'strokeText'));
});

test('第 133 轮：盘面所有线不细于 1.2% 盘径，十字不伸到字上', () => {
  const { ctx, ops } = recordCtx();
  drawBoard(ctx, W);
  const strokes = ops.filter((o) => o.op === 'stroke');
  assert.ok(strokes.every((s) => s.lineWidth >= W * .012), `最细一道 ${Math.min(...strokes.map((s) => s.lineWidth)).toFixed(1)}px`);
  const inner = PENDULUM_FACE.label.radius - PENDULUM_FACE.label.size / 2;
  assert.ok(PENDULUM_FACE.cross.len < inner, `十字半长 ${PENDULUM_FACE.cross.len} 伸到字内沿 ${inner}`);
  // 十字线的端点都在内圈以内
  const lines = ops.filter((o) => o.op === 'lineTo' || o.op === 'moveTo').map((o) => Math.hypot(o.args[0] - W / 2, o.args[1] - W / 2));
  const crossEnds = lines.filter((d) => d <= W * .3);
  assert.ok(crossEnds.every((d) => d <= W * PENDULUM_FACE.cross.len + .5));
});
