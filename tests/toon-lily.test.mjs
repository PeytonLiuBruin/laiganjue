// 第 111 轮：WebGL 舞台荷叶从双面薄圆片、暗橄榄绿、无描边，改成带缺口的厚圆片，顶面亮绿、侧面深绿、深绿描边。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = await readFile(new URL('../src/ui/stage/atmosphere.js', import.meta.url), 'utf8');
const { TOON_LILY, lilyPadGeometry, createLilyPads } = await import('../src/ui/stage/atmosphere.js');

test('荷叶不再是双面薄圆片', () => {
  assert.doesNotMatch(src, /CircleGeometry\(1, 40/);
  const g = lilyPadGeometry(); g.computeBoundingBox();
  const size = g.boundingBox.max.clone().sub(g.boundingBox.min);
  assert.ok(size.y >= .15, '荷叶有厚度');
  assert.ok(size.x > 1.9 && size.x < 2.3, '半径约 1');
});

test('荷叶两种颜色、单面材质，带深绿描边外壳', () => {
  const l = createLilyPads({ pads: [[0, 0, .3], [1, 1, .2]], flower: false });
  assert.equal(l.object.children.length, 2);
  for (const pad of l.object.children) {
    assert.ok(Array.isArray(pad.material) && pad.material.length === 2, '顶面与侧面两种材质');
    assert.equal(pad.material[0].color.getHexString(), TOON_LILY.top.slice(1));
    assert.equal(pad.material[1].color.getHexString(), TOON_LILY.side.slice(1));
    for (const m of pad.material) assert.equal(m.side, 0, '单面，避免双面薄片的穿帮');
    assert.ok(pad.userData.noOutline, '不让自动描边再套一层');
    const hull = pad.children.find((c) => c.userData.outline);
    assert.ok(hull, '有描边外壳');
    assert.equal(hull.material.side, 1, '外壳背面朝外');
    assert.equal('#' + hull.material.color.getHexString(), TOON_LILY.outline);
  }
});

test('荷叶花仍然浮在叶面上', () => {
  const l = createLilyPads({ pads: [[0, 0, .3]] });
  const lotus = l.object.children.find((c) => c.isGroup);
  assert.ok(lotus && lotus.position.y >= .04);
});
test('荷花放大成胖花瓣、单面、带描边（第 112 轮）', async () => {
  const { TOON_LOTUS, lotusGeometry } = await import('../src/ui/stage/atmosphere.js');
  const l = createLilyPads({ pads: [[0, 0, .32]] });
  const lotus = l.object.children.find((c) => c.isGroup);
  const petals = lotus.children.find((c) => c.isMesh && c.material.color.getHexString() === TOON_LOTUS.petal.slice(1));
  assert.ok(petals, '花瓣合成一个网格');
  assert.equal(petals.material.side, 0, '花瓣单面，不再是双面薄片');
  const hull = petals.children.find((c) => c.userData.outline);
  assert.ok(hull && hull.material.side === 1, '花瓣有描边外壳');
  assert.equal('#' + hull.material.color.getHexString(), TOON_LOTUS.outline);
  const heart = lotus.children.find((c) => c !== petals);
  assert.ok(heart.children.some((c) => c.userData.outline), '花心也有描边');
  const g = lotusGeometry(); g.computeBoundingBox();
  const size = g.boundingBox.max.clone().sub(g.boundingBox.min);
  assert.ok(size.x >= .32 * .9, `整朵约荷叶一半以上宽（${size.x.toFixed(2)}）`);
  assert.ok(size.y >= .12, '花瓣立起来，看得出是花');
});
