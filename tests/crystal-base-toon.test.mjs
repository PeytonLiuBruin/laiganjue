// 第 134 轮：3D 水晶球底座原来是平滑车削曲线，卡通明暗在弧面上连成渐变、像一滩紫色软胶，
// 描边按包围球只算出约 1px，玄墨皮肤里看不见。改为分段硬边圆柱、加粗深紫描边、托圈加粗。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { CRYSTAL_TOON } from '../src/ui/stage/scenes/crystal.js';
import { addOutline } from '../src/ui/stage/toon.js';

const BS = CRYSTAL_TOON.base;

test('底座分段总高 0.38，托圈仍落在石台顶面上方 0.38', () => {
  const h = BS.tiers.reduce((s, t) => s + t[2], 0);
  assert.ok(Math.abs(h - .38) < 1e-9, 'total ' + h);
});

test('至少三段且相邻段半径有台阶，中间夹一段金色腰带', () => {
  assert.ok(BS.tiers.length >= 3);
  assert.ok(BS.tiers.some((t) => t[3] === 'gold'));
  for (let i = 1; i < BS.tiers.length; i++) assert.notEqual(BS.tiers[i][0], BS.tiers[i - 1][1], 'tier ' + i + ' 没有台阶');
});

test('托盘顶面半径接得住托爪根部（0.28）', () => {
  assert.ok(BS.tiers.at(-1)[1] >= .3);
});

test('描边深紫、宽度明显大于自动算出的约 0.011', () => {
  const h = {}; new THREE.Color(BS.outlineColor).getHSL(h);
  assert.ok(h.l < .2, 'lightness ' + h.l);
  assert.ok(BS.outlineWidth >= .02);
  assert.ok(BS.ringTube >= .04);
});

test('toon.js 尊重材质指定的描边宽度，仍受最细方向限制', () => {
  const mat = new THREE.MeshStandardMaterial({ color: '#8a5cf0' });
  mat.userData.outlineWidth = .022;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.46, .5, .1, 24), mat);
  const hull = addOutline(mesh);
  assert.ok(hull);
  const w = hull.material.onBeforeCompile && hull.material;
  const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>' };
  w.onBeforeCompile(sh);
  assert.ok(Math.abs(sh.uniforms.outlineWidth.value - .022) < 1e-9, 'width ' + sh.uniforms.outlineWidth.value);
  const thin = new THREE.MeshStandardMaterial({ color: '#ffc93c' });
  thin.userData.outlineWidth = .022;
  const band = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .04, 24), thin));
  const sh2 = { uniforms: {}, vertexShader: '#include <begin_vertex>' };
  band.material.onBeforeCompile(sh2);
  assert.ok(sh2.uniforms.outlineWidth.value <= .02 * .45 + 1e-9);
});

test('场景不再用车削曲线做底座', async () => {
  const src = await readFile(new URL('../src/ui/stage/scenes/crystal.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /LatheGeometry/);
  assert.match(src, /for \(const \[r0, r1, h, color\] of BS\.tiers\)/);
});
