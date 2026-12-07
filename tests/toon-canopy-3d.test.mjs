// 第 104 轮：WebGL 摇钱树树冠从 560 片写实小叶改成描边卡通叶团。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src = await readFile(new URL('../src/ui/stage/scenes/tree.js', import.meta.url), 'utf8');

test('摇钱树不再用几百片实例化叶片拼树冠', () => {
  assert.doesNotMatch(src, /leafGeometry/);
  assert.doesNotMatch(src, /LEAVES\s*=\s*\d{3}/);
});

test('树冠是单面实体材质，toonifyScene 才会给它加描边', () => {
  const line = src.split('\n').find((l) => l.includes('canopyGeometry(clusters)'));
  assert.ok(line, '树冠用 canopyGeometry 生成');
  assert.doesNotMatch(line, /DoubleSide|transparent/);
});

test('卡通树冠参数：主球比原叶簇小、鼓包更小，颜色是中等饱和的绿', async () => {
  const { CANOPY, canopyGeometry } = await import('../src/ui/stage/scenes/tree.js');
  assert.ok(CANOPY.core > .6 && CANOPY.core < 1);
  assert.ok(CANOPY.bump < CANOPY.core);
  assert.match(CANOPY.color, /^#[0-9a-f]{6}$/i);
  const g = canopyGeometry([[0, 0, 0, .3]]);
  assert.ok(g.attributes.position.count > 1000, '球面够细，明暗分段不出锯齿');
  assert.ok(g.attributes.normal, '带光滑法线');
  g.computeBoundingSphere();
  assert.ok(g.boundingSphere.radius < .3 * 1.2, '叶团不明显超出原叶簇范围');
});
