// 第 128 轮：3D 同心结在舞台里偏小，相机拉近、结身放大，结身宽度占舞台 30% 以上，流苏不垂进水里
import test from 'node:test';
import assert from 'node:assert/strict';
import knot, { KNOT_FRAME } from '../src/ui/stage/scenes/knot.js';

const RING_HALF_WIDTH = .165 + (.28 + .068) * Math.cos(.38); // 双环中心偏移 + 环外径（双环各转 0.38 弧度）
const TASSEL_DROP = .79 + KNOT_FRAME.tassel; // 结身原点到流苏底
const STAGE_ASPECT = 1.32; // iPhone 上舞台约 355×270，相机 fov 是竖直方向
const PIVOT_Y = 1.44;

test('相机读 KNOT_FRAME，比原来的 7.3 更近', () => {
  assert.equal(knot.camera.position[2], KNOT_FRAME.cameraZ);
  assert.ok(KNOT_FRAME.cameraZ < 7.3);
  assert.equal(knot.camera.target[1], KNOT_FRAME.targetY);
});

test('结身宽度占舞台宽度 30% 以上', () => {
  const dist = KNOT_FRAME.cameraZ;
  const visible = 2 * dist * Math.tan((knot.camera.fov / 2) * Math.PI / 180) * STAGE_ASPECT;
  const width = 2 * RING_HALF_WIDTH * KNOT_FRAME.scale;
  assert.ok(width / visible >= .3, `只占 ${(width / visible * 100).toFixed(1)}%`);
});

test('放大后流苏底仍在水面之上，挂绳不会短到双环顶住梅枝', () => {
  const bodyY = PIVOT_Y - KNOT_FRAME.drop;
  assert.ok(bodyY - TASSEL_DROP * KNOT_FRAME.scale * 1.08 > knot.waterY, '过冲时流苏垂进水里');
  assert.ok(bodyY + (.28 + .068) * KNOT_FRAME.scale < PIVOT_Y - .25, '双环顶到挂点');
  const ringTop = KNOT_FRAME.drop - (.28 + .068) * KNOT_FRAME.scale;
  assert.ok(Math.abs(KNOT_FRAME.cord - ringTop) < .04, '挂绳要刚好接到双环顶');
});
