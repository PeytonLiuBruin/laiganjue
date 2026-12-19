// 第 119 轮：2D 回退画法里多面车削体（罗盘盘身、灵摆底盘、天球底座、玉璧、摇钱树花盆）改硬边三段明暗，
// 侧面不再一条条变亮成细竖纹与台阶。banded 面描边加宽到 1.4，相邻同色面之间不再露出深色接缝。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPainter } from '../src/ui/models/painter.js';
import { drawCompass, drawPendulum, drawSky } from '../src/ui/models/objects.js';
import { drawThread, drawTree } from '../src/ui/models/fortune.js';

function fakeCanvas() {
  const fills = [], strokes = [];
  const grad = () => ({ addColorStop() {} });
  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return grad;
      if (k === 'measureText') return () => ({ width: 10 });
      if (k === 'fill') return () => fills.push(String(t.fillStyle));
      if (k === 'stroke') return () => strokes.push({ color: String(t.strokeStyle), width: t.lineWidth });
      return () => {};
    },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { ctx, fills, strokes };
}

// 包一层 mesh，记下每次调用是否 banded 以及面数
function spy(draw, pitch, state = { revealed: true, revealMix: 1 }) {
  const { ctx } = fakeCanvas();
  const p = createPainter(ctx, 360, 360, { pitch });
  const calls = [], mesh = p.mesh;
  p.mesh = (faces, o = {}) => { calls.push({ n: faces.length, banded: !!o.banded }); return mesh(faces, o); };
  draw(p, state, 0);
  return calls;
}

const CASES = [
  ['罗盘', drawCompass, .92],
  ['灵摆', drawPendulum, .38],
  ['天球', drawSky, .10],
  ['红线玉璧', drawThread, .12],
  ['摇钱树', drawTree, .16],
];

for (const [name, draw, pitch] of CASES) {
  test(`${name}：底座或主体车削体用 banded`, () => {
    const calls = spy(draw, pitch);
    const banded = calls.filter((c) => c.banded);
    assert.ok(banded.length >= 1, `${name} 至少一块 banded`);
    assert.ok(banded.some((c) => c.n >= 100), `${name} banded 的是多面车削体（≥100 面）`);
  });
}

test('banded 面描边 1.4 盖住接缝，普通面仍是 0.7', () => {
  const src = readFileSync(new URL('../src/ui/models/painter.js', import.meta.url), 'utf8');
  assert.match(src, /lineWidth=banded \? 1\.4 : \.7/);
});

test('灵签筒、御神签筒整体用 banded（签筒与签条同一次深度排序）', () => {
  const src = readFileSync(new URL('../src/ui/stick-scene.js', import.meta.url), 'utf8');
  assert.match(src, /p\.mesh\(faces, \{ banded: true(, edge: STICK_TOON\.edge)? \}\)/);
});
