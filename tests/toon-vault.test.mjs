// 财库卡通化（第 26 轮）：内衬与金堆不再是近黑色，元宝是哑光饱和金
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VAULT_TOON } from '../src/ui/stage/scenes/vault.js';

const hsl = (hex) => { const o = {}; new THREE.Color(hex).getHSL(o, THREE.SRGBColorSpace); return o; };

test('内衬与金堆明度 ≥ 45%（原来的丝绒明度 18%，开库后箱口是一个黑洞）', () => {
  for (const k of ['lining', 'pile']) assert.ok(hsl(VAULT_TOON[k]).l >= .45, `${k} ${hsl(VAULT_TOON[k]).l.toFixed(2)}`);
});

test('元宝是饱和金色（色相 35° 到 55°，饱和度 ≥ 85%），发光峰值 ≤ 0.2', () => {
  const c = hsl(VAULT_TOON.ingot);
  assert.ok(c.h * 360 >= 35 && c.h * 360 <= 55, `色相 ${(c.h * 360).toFixed(0)}`);
  assert.ok(c.s >= .85);
  assert.ok(VAULT_TOON.glowPeak <= .2);
});

// 第 133 轮：揭晓时元宝糊成一团、箱盖内侧有细竖纹
import { readFileSync } from 'node:fs';
import { yuanbaoGeometry } from '../src/ui/stage/organic.js';

test('元宝 3 到 5 只，同一排左右不重叠，前后两排不重叠', () => {
  const ingots = VAULT_TOON.ingots;
  assert.ok(ingots.length >= 3 && ingots.length <= 5, `${ingots.length} 只`);
  const g = yuanbaoGeometry(VAULT_TOON.ingotScale); g.computeBoundingBox();
  const size = new THREE.Vector3(); g.boundingBox.getSize(size);
  // 元宝会绕 y 转一点，按转过后的投影宽度算
  for (let i = 0; i < ingots.length; i++) for (let j = i + 1; j < ingots.length; j++) {
    const [x1, z1] = ingots[i], [x2, z2] = ingots[j];
    const sameRow = Math.abs(z1 - z2) < size.z;
    if (sameRow) assert.ok(Math.abs(x1 - x2) > size.x * .98, `第 ${i + 1}、${j + 1} 只左右间距 ${Math.abs(x1 - x2).toFixed(2)} 小于宽 ${size.x.toFixed(2)}`);
  }
  // 箱口内宽 1.48，元宝不伸出箱沿
  for (const [x] of ingots) assert.ok(Math.abs(x) + size.x / 2 <= .74 + .02, `x ${x}`);
});

test('金堆与元宝不同色系（金堆不是金黄），元宝有深棕描边', () => {
  const pile = hsl(VAULT_TOON.pile), ingot = hsl(VAULT_TOON.ingot);
  assert.ok(Math.abs(pile.h - ingot.h) * 360 >= 20, `色相差 ${(Math.abs(pile.h - ingot.h) * 360).toFixed(0)}°`);
  const o = hsl(VAULT_TOON.ingotOutline);
  assert.ok(o.l <= .25, `描边明度 ${o.l.toFixed(2)}`);
});

test('箱盖内衬是不受光的平涂材质（不走卡通三段明暗）', () => {
  const src = readFileSync(new URL('../src/ui/stage/scenes/vault.js', import.meta.url), 'utf8');
  assert.match(src, /new THREE\.MeshBasicMaterial\(\{ color: VAULT_TOON\.lining, side: THREE\.BackSide/);
});

test('箱盖金包边不带半圆封口（封口开盖后横在箱盖里，正对镜头是两道细竖纹）', async () => {
  const { halfDome } = await import('../src/ui/stage/scenes/vault.js');
  assert.equal(halfDome(.5, .15, 32, true).groups.length, 1, '开口半圆柱只有侧面一组');
  assert.equal(halfDome(.5, .15, 32).groups.length, 3, '默认仍带两端封口（箱盖本体要封口）');
  const src = readFileSync(new URL('../src/ui/stage/scenes/vault.js', import.meta.url), 'utf8');
  assert.match(src, /halfDome\(\.5, \.15, 32, true\)/);
});
