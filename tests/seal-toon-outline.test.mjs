// 第 137 轮：事业页官印下的宣纸原来是双面平面，描边程序跳过平面，米色纸铺在草地上没有轮廓。
// 木轴、轴头金珠的自动描边约 1.5px。改为 0.02 厚纸板加深棕描边，木轴与金珠指定深色加粗描边。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { SEAL_TOON } from '../src/ui/stage/scenes/seal.js';
import { addOutline } from '../src/ui/stage/toon.js';

test('宣纸、木轴、金珠都指定了深色描边', () => {
  for (const k of ['paper', 'rod', 'cap']) {
    const h = {}; new THREE.Color(SEAL_TOON[k].outlineColor).getHSL(h);
    assert.ok(h.l < .25, k + ' lightness ' + h.l);
    assert.ok(SEAL_TOON[k].outlineWidth >= .015, k);
  }
});

test('薄纸板加 slab 后描边保持指定宽度，不被最细方向上限压到约 1px', () => {
  const geo = new THREE.BoxGeometry(2.1, SEAL_TOON.paperThickness, 1.22, 40, 1, 4);
  const make = (slab) => {
    const mat = new THREE.MeshStandardMaterial({ color: '#fff4d8' });
    mat.userData.outlineWidth = SEAL_TOON.paper.outlineWidth;
    if (slab) mat.userData.outlineSlab = true;
    const hull = addOutline(new THREE.Mesh(geo, mat));
    assert.ok(hull, '纸板应有描边');
    return hull.material;
  };
  const width = (m) => { const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>' }; m.onBeforeCompile(sh); return sh.uniforms.outlineWidth.value; };
  assert.ok(Math.abs(width(make(true)) - SEAL_TOON.paper.outlineWidth) < 1e-9);
  assert.ok(width(make(false)) < SEAL_TOON.paper.outlineWidth / 2, '不带 slab 时应被上限压细');
});

test('场景用纸板而不是双面平面，描边设置挂到三类材质上', async () => {
  const src = await readFile(new URL('../src/ui/stage/scenes/seal.js', import.meta.url), 'utf8');
  assert.match(src, /new THREE\.BoxGeometry\(2\.1, SEAL_TOON\.paperThickness/);
  assert.doesNotMatch(src, /DoubleSide/);
  for (const k of ['paper', 'rod', 'cap']) assert.match(src, new RegExp('SEAL_TOON\\.' + k + '\\)'), k);
});
