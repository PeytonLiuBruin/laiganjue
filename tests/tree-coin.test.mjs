// 第 130 轮：摇钱树铜钱放大到约 20pt、减到 8 枚，钱面深棕粗描边，外壳描边深棕
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import tree, { COIN } from '../src/ui/stage/scenes/tree.js';

const STAGE_W = 355, STAGE_ASPECT = 1.32; // iPhone 393 宽下舞台约 355×270
function cam(def, aspect = STAGE_ASPECT) {
  const c = new THREE.PerspectiveCamera(def.camera.fov, aspect, .05, 90);
  c.position.set(...def.camera.position); c.lookAt(new THREE.Vector3(...def.camera.target)); c.updateMatrixWorld(); c.updateProjectionMatrix();
  return c;
}
const pt = (c, r, y = .2, z = .3) => (new THREE.Vector3(r, y, z).project(c).x - new THREE.Vector3(-r, y, z).project(c).x) / 2 * STAGE_W;

test('铜钱在 393 宽舞台上直径 18pt 以上（原来约 12pt）', () => {
  const c = cam(tree);
  const now = pt(c, COIN.r), old = pt(c, .095);
  assert.ok(old < 14, `旧铜钱 ${old.toFixed(1)}pt`);
  assert.ok(now >= 18, `新铜钱 ${now.toFixed(1)}pt`);
});

test('铜钱数量减到 8 枚以内，钱面描边是深棕', () => {
  assert.ok(COIN.count <= 8 && COIN.count >= 6);
  assert.match(COIN.ink, /^#[0-6][0-9a-f]/i);
  const src = readFileSync(new URL('../src/ui/stage/scenes/tree.js', import.meta.url), 'utf8');
  assert.ok(!/createRadialGradient/.test(src.split('export function coinFace')[1].split('export default')[0]), '钱面不再用径向渐变');
  assert.match(src, /outlineColor = COIN\.ink/);
});

test('挂得最低的铜钱仍在花盆口之上，不和盆沿穿插', () => {
  // 最低叶簇 y .92 r .3，树组 y -.56；挂点在簇下 .6r，铜钱中心再下 drop，底边再减 r
  const lowest = -.56 + .92 - .3 * .6 - COIN.drop - COIN.r;
  assert.ok(lowest > -.97 + .45, `最低铜钱底边 ${lowest.toFixed(3)}`);
});
