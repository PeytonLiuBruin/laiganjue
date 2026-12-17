// 第 126 轮：3D 青云梯的云不再是米灰碎石块，麻绳扎结不再是发丝细圈，横档点亮后不变金属
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LADDER_CLOUD, LADDER_ROPE } from '../src/ui/stage/scenes/ladder.js';
import { CLOUD_2D } from '../src/ui/models/fortune.js';

test('3D 云和 2D 云同一套颜色：白亮面、淡蓝暗面、深靛描边', () => {
  assert.equal(LADDER_CLOUD.fill, CLOUD_2D.fill);
  assert.equal(LADDER_CLOUD.shade, CLOUD_2D.shade);
  assert.equal(LADDER_CLOUD.edge, CLOUD_2D.edge);
  assert.ok(LADDER_CLOUD.shadeLift >= .3 && LADDER_CLOUD.shadeLift <= .6, '暗面垫一层淡蓝，但不把亮暗压平');
});

test('云团是小幅单层起伏的圆胖形状', () => {
  assert.ok(LADDER_CLOUD.bump <= .1, '起伏不超过 0.1');
  assert.equal(LADDER_CLOUD.octaves, 1);
});

test('麻绳扎结不细于 0.02，横档点亮后保持哑光', async () => {
  assert.ok(LADDER_ROPE.tube >= .02);
  const src = await readFile(new URL('../src/ui/stage/scenes/ladder.js', import.meta.url), 'utf8');
  assert.ok(!/metalness = k \*/.test(src), '横档点亮不再把金属度拉高');
  assert.ok(src.includes('userData.outlineColor = LADDER_CLOUD.edge'));
});

test('卡通描边认材质指定的描边色', async () => {
  const src = await readFile(new URL('../src/ui/stage/toon.js', import.meta.url), 'utf8');
  assert.match(src, /userData\?\.outlineColor/);
});
