// 第 129 轮：官印舞台相机拉近，印台不再只占舞台下半，玉印放大约 1.23 倍，落印抬起时印钮不出上沿
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import seal, { SEAL_FRAME } from '../src/ui/stage/scenes/seal.js';

const STAGE_ASPECT = 1.32; // iPhone 上舞台约 355×270
function cam(def, aspect = 1) {
  const c = new THREE.PerspectiveCamera(def.camera.fov, aspect, .05, 90);
  c.position.set(...def.camera.position); c.lookAt(new THREE.Vector3(...def.camera.target)); c.updateMatrixWorld(); c.updateProjectionMatrix();
  return c;
}
const ndc = (c, p) => new THREE.Vector3(...p).project(c);
const OLD = { camera: { position: [0, 1.25, 6.9], target: [0, -.5, 0], fov: 30 } };

test('相机读 SEAL_FRAME，比原来的 6.9 更近', () => {
  assert.deepEqual(seal.camera.position, [0, SEAL_FRAME.cameraY, SEAL_FRAME.cameraZ]);
  assert.equal(seal.camera.target[1], SEAL_FRAME.targetY);
  assert.ok(SEAL_FRAME.cameraZ < 6.9);
});

test('玉印在画面里放大到原来的 1.15 倍以上', () => {
  const width = (c) => ndc(c, [.3, -.6, .3]).x - ndc(c, [-.3, -.6, .3]).x;
  assert.ok(width(cam(seal)) / width(cam(OLD)) >= 1.15);
});

test('落印抬到最高时印钮仍在 ndc.y 0.9 以内，石台前沿不出下沿，左右不出框', () => {
  const c = cam(seal, STAGE_ASPECT);
  const top = ndc(c, [0, -.89 + .77 + .75, 0]); // 抬起最高 0.77，印身加钮高约 0.72，再加过冲余量
  assert.ok(top.y < .9, `印钮 ndc.y = ${top.y.toFixed(3)}`);
  const front = ndc(c, [0, -1.25, 1.08]);
  assert.ok(front.y > -.9, `石台前沿 ndc.y = ${front.y.toFixed(3)}`);
  for (const x of [-1.5, 1.5]) assert.ok(Math.abs(ndc(c, [x, -1, 0]).x) < .9, '石台左右出框');
});
