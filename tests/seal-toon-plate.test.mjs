// 第 124 轮：3D 官印正面铭牌卡通化。原来是半透明深绿细框（2px）加 700 字重淡绿「印」，在玉色印身上看不清。
// 改为奶油底深绿粗描边铭牌，朱红 900「印」垫深红粗描边，贴图宽高比跟铭牌面一致。

import test from 'node:test';
import assert from 'node:assert/strict';
import { drawSealPlate, SEAL_PLATE } from '../src/ui/stage/scenes/seal.js';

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

const alphaOf = (col) => { const m = /rgba\([^)]*,\s*([\d.]+)\)/.exec(String(col)); return m ? Number(m[1]) : 1; };

test('铭牌底色不透明，描边不细于 10px 且不透明', () => {
  const { ctx, ops } = recordCtx();
  drawSealPlate(ctx, SEAL_PLATE.w, SEAL_PLATE.h);
  const fills = ops.filter((o) => o.op === 'fill');
  const strokes = ops.filter((o) => o.op === 'stroke');
  assert.ok(fills.some((f) => f.fillStyle === SEAL_PLATE.fill && alphaOf(f.fillStyle) === 1));
  assert.ok(strokes.length >= 1 && strokes.every((s) => s.lineWidth >= 10 && alphaOf(s.strokeStyle) === 1), '没有细线或半透明描边');
});

test('「印」900 粗字、先描深色粗边再填朱红', () => {
  const { ctx, ops } = recordCtx();
  drawSealPlate(ctx, SEAL_PLATE.w, SEAL_PLATE.h);
  const st = ops.find((o) => o.op === 'strokeText'), fi = ops.find((o) => o.op === 'fillText');
  assert.ok(st && fi && ops.indexOf(st) < ops.indexOf(fi));
  assert.match(fi.font, /^900 /);
  assert.ok(SEAL_PLATE.font >= SEAL_PLATE.h * .55, '字高至少占铭牌一半多');
  assert.ok(st.lineWidth >= 12 && st.strokeStyle === SEAL_PLATE.glyphStroke);
  assert.equal(fi.fillStyle, SEAL_PLATE.glyph);
});

test('贴图宽高比跟 0.5×0.34 的铭牌面一致，字不被拉宽', () => {
  const ratio = SEAL_PLATE.w / SEAL_PLATE.h;
  assert.ok(Math.abs(ratio - .5 / .34) < .06, `贴图 ${ratio.toFixed(2)}，面 ${(.5 / .34).toFixed(2)}`);
});
