// 第 131 轮：3D 水晶球原来是 0.5 透明浅紫玻璃、没有描边，在浅蓝天空前几乎看不见，托爪金属度 1 暗面发橄榄绿。
// 改为饱和一档的薰衣草紫、朝向镜头的深紫描边环、左上白色硬高光，托爪哑光亮金配深棕描边。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { CRYSTAL_TOON, flipWinding } from '../src/ui/stage/scenes/crystal.js';

const lum = (hex) => { const c = new THREE.Color(hex); const h = {}; c.getHSL(h); return h; };

test('玻璃比原来更不透明、更饱和', () => {
  assert.ok(CRYSTAL_TOON.glass.opacity >= .6, 'opacity ' + CRYSTAL_TOON.glass.opacity);
  assert.ok(lum(CRYSTAL_TOON.glass.color).l < lum('#e2d8ff').l);
});

test('描边环是深紫、宽度约为球半径 0.66 的 6% 以上', () => {
  const h = lum(CRYSTAL_TOON.outline.color);
  assert.ok(h.l < .35, 'outline lightness ' + h.l);
  assert.ok(CRYSTAL_TOON.outline.width / .66 >= .06);
});

test('硬高光落在球轮廓内的左上方', () => {
  const { x, y, rx } = CRYSTAL_TOON.highlight;
  assert.ok(x < 0 && y > 0);
  assert.ok(Math.hypot(x, y) + rx < .66);
});

test('托爪哑光（金属度不超过 0.3）并指定深棕描边', () => {
  assert.ok(CRYSTAL_TOON.claw.metalness <= .3);
  assert.ok(lum(CRYSTAL_TOON.claw.outlineColor).l < .3);
});

test('场景里描边环与高光每次渲染前转向当前相机', async () => {
  const src = await readFile(new URL('../src/ui/stage/scenes/crystal.js', import.meta.url), 'utf8');
  assert.match(src, /face\.quaternion\.copy\(cam\.quaternion\)/);
  assert.match(src, /RingGeometry\(R \* \.985, R \+ OL\.width/);
  assert.doesNotMatch(src, /gold = MAT\.gold\(\)/);
});

test('taperedTube 原绕向朝里，flipWinding 后三角形正面和外法线同向', async () => {
  const { taperedTube } = await import('../src/ui/stage/organic.js');
  const pts = [[.28, -.6, 0], [.48, -.53, 0], [.62, -.4, 0], [.68, -.22, 0], [.64, -.12, 0]];
  const agree = (g) => {
    const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array; let ok = 0, all = 0;
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i < ix.length; i += 3) {
      A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]); C.fromBufferAttribute(p, ix[i + 2]);
      const f = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
      if (f.lengthSq() < 1e-12) continue;
      N.fromBufferAttribute(n, ix[i]); all++; if (f.dot(N) > 0) ok++;
    }
    return ok / all;
  };
  const g = taperedTube(pts, (t) => .075 - t * .04, { radial: 10, segments: 24 });
  assert.ok(agree(g) < .1, 'original agree ' + agree(g));
  assert.ok(agree(flipWinding(g)) > .9);
});
