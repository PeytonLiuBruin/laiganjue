// 第 136 轮：八字四柱命牌、金帽、供台、香炉的描边原来按包围球自动算，命牌只有约 1.5pt 暗红细线。
// 改为每类材质指定深色描边与加粗宽度。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { PILLARS_TOON } from '../src/ui/stage/scenes/pillars.js';
import { addOutline } from '../src/ui/stage/toon.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

test('四类材质都指定了深色描边', () => {
  for (const [k, v] of Object.entries(PILLARS_TOON)) {
    const h = {}; new THREE.Color(v.outlineColor).getHSL(h);
    assert.ok(h.l < .2, k + ' lightness ' + h.l);
  }
});

test('命牌描边宽于自动算出的约 0.017', () => {
  assert.ok(PILLARS_TOON.tablet.outlineWidth >= .025);
  const mat = new THREE.MeshPhysicalMaterial({ color: '#e8463c' });
  mat.userData.outlineWidth = PILLARS_TOON.tablet.outlineWidth;
  const hull = addOutline(new THREE.Mesh(new RoundedBoxGeometry(.52, 1.5, .2, 4, .04), mat));
  assert.ok(hull, '命牌应有描边');
});

test('场景把描边设置挂到命牌、金帽、供台、香炉材质上', async () => {
  const src = await readFile(new URL('../src/ui/stage/scenes/pillars.js', import.meta.url), 'utf8');
  for (const k of ['tablet', 'cap', 'deck', 'censer']) assert.match(src, new RegExp('PILLARS_TOON\\.' + k + '\\)'), k);
});
