// 第 64 轮：筊杯平面不再是一整片同色，外弧一条硬边亮带、内弧一条暗带。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBlockMesh } from '../src/modules/jiaobei/model.js';
import { jiaobeiMaterial } from '../src/modules/jiaobei/physical.js';
import { toonSolidColor } from '../src/ui/solid-scene.js';

const lum = (css) => { const [r, g, b] = css.match(/\d+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test('筊杯平面分出亮带、本色、暗带三种材质，弧背仍是 wood', () => {
  const mesh = createBlockMesh(28, 10);
  const counts = {};
  for (const f of mesh) { const m = jiaobeiMaterial(f); counts[m] = (counts[m] || 0) + 1; }
  assert.ok(counts['cut-hi'] >= 10, '亮带至少 10 个面');
  assert.ok(counts['cut-lo'] >= 28, '内弧暗带至少一整圈');
  assert.ok(counts.cut > counts['cut-hi'], '本色仍占平面大部分');
  assert.ok(mesh.filter((f) => !f.flat).every((f) => jiaobeiMaterial(f) === 'wood'));
});

test('同一法线下亮带比本色亮、暗带比本色暗，差别肉眼可见', () => {
  const n = [-0.35, -0.45, 0.82].map((v, _, a) => v / Math.hypot(...a));
  const hi = lum(toonSolidColor('cut-hi', n)), mid = lum(toonSolidColor('cut', n)), lo = lum(toonSolidColor('cut-lo', n));
  assert.ok(hi - mid > 25, `亮带 ${hi} 本色 ${mid}`);
  assert.ok(mid - lo > 8, `本色 ${mid} 暗带 ${lo}`);
});
