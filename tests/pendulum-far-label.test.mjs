// 第 123 轮：3D 灵摆静止时紫晶不再压住远端「是」。
// 镜头在盘面前上方，远端的字和紫晶在画面上几乎同一个位置。这里沿镜头视线把远端「是」的上下沿
// 投到紫晶所在的 z=0 平面，要求紫晶底尖高于字的大半（至少八成字高露出）。

import test from 'node:test';
import assert from 'node:assert/strict';
import pendulum, { PENDULUM_FACE, PENDULUM_CHAIN, PENDULUM_ANCHOR_Y } from '../src/ui/stage/scenes/pendulum.js';

const FACE_Y = -.838, FACE_R = 1.12, BOB_SCALE = 1.4, GEM_TIP = .24;

test('静止时远端「是」至少露出八成字高', () => {
  const [, cy, cz] = pendulum.camera.position;
  const L = PENDULUM_FACE.label;
  const span = FACE_R * 2; // 贴图 0..1 对应盘径
  const zNear = -(L.radius - L.size / 2) * span, zFar = -(L.radius + L.size / 2) * span; // 字的近沿与远沿（远端在 -z）
  const atZ0 = (z) => cy + (FACE_Y - cy) * (cz / (cz - z)); // 镜头到盘面上一点的视线穿过 z=0 时的高度
  const lo = atZ0(zNear), hi = atZ0(zFar); // 字在 z=0 平面上占的高度区间
  const tip = PENDULUM_ANCHOR_Y - PENDULUM_CHAIN - GEM_TIP * BOB_SCALE;
  const hidden = Math.max(0, hi - Math.max(tip, lo)) / (hi - lo); // 紫晶占底尖以上，挡住字高于底尖的那一截
  assert.ok(hidden <= .2, `被挡 ${(hidden * 100).toFixed(0)}%`);
});

test('紫晶底尖不碰盘面，也不高出锚点太多', () => {
  const tip = PENDULUM_ANCHOR_Y - PENDULUM_CHAIN - GEM_TIP * BOB_SCALE;
  assert.ok(tip > FACE_Y + .1);
  assert.ok(PENDULUM_CHAIN >= 1.1, '链太短像吊在曲臂下的挂饰');
});
