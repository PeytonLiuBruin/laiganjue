// 第 105 轮：WebGL 舞台两侧芦苇从几十根写实细条改成每丛几根粗胖草叶，飘落叶片改成圆胖小叶，都带深绿描边。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = await readFile(new URL('../src/ui/stage/atmosphere.js', import.meta.url), 'utf8');
const { TOON_REED, TOON_LEAF, chubbyBladeGeometry, chubbyLeafGeometry, createReeds } = await import('../src/ui/stage/atmosphere.js');

test('芦苇不再是细平面草条', () => {
  assert.doesNotMatch(src, /PlaneGeometry\(\.035/);
  const g = chubbyBladeGeometry(); g.computeBoundingBox();
  const size = g.boundingBox.max.clone().sub(g.boundingBox.min);
  assert.ok(size.x >= .12, '草叶根部够胖');
  assert.ok(size.z >= .06, '草叶有厚度，能出描边');
});

test('每丛最多几根，调用方传 12、14 也会收住', () => {
  assert.ok(TOON_REED.perSpot >= 3 && TOON_REED.perSpot <= 6);
  const r = createReeds({ spots: [[0, 0, 0], [1, 0, 0]], perSpot: 14 });
  assert.equal(r.object.count, 2 * TOON_REED.perSpot);
});

test('芦苇带随风同步弯曲的描边外壳', () => {
  const r = createReeds({ spots: [[0, 0, 0]] });
  const hull = r.object.children.find((c) => c.userData.outline);
  assert.ok(hull, '有描边外壳');
  assert.equal(hull.instanceMatrix, r.object.instanceMatrix, '外壳与本体共用实例矩阵');
  assert.equal(hull.material.side, 1, '外壳背面朝外');
  assert.match(src, /toonHull\(mesh, blade, TOON_REED\.outline, TOON_REED\.outlineWidth, REED_BEND, uniforms\)/);
});

test('落叶是圆胖小叶，单面实体，带描边', () => {
  assert.doesNotMatch(src, /leafGeometry\(/);
  const g = chubbyLeafGeometry(); g.computeBoundingBox();
  const size = g.boundingBox.max.clone().sub(g.boundingBox.min);
  assert.ok(size.y > .03, '叶子有厚度');
  assert.ok(size.x / size.z > .6, '叶形圆胖，不是细尖叶');
  assert.match(src, /if \(leaf\) \{ mat\.userData\.noOutline = true; object\.add\(toonHull/);
  for (const c of TOON_LEAF.colors) assert.match(c, /^#[0-9a-f]{6}$/i);
});
