// 财运「财星」分段改成短语：带「颗」、不留句号后空格、五行单独一行（第 92 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { UI } from '../src/modules/caiyun/data.js';

test('财星文案每种情况都带量词或说明，不以句号收尾', () => {
  const t = UI.starsText;
  for (const k of ['both', 'zheng', 'pian', 'none']) {
    assert.ok(t[k], `缺少 ${k}`);
    assert.doesNotMatch(t[k], /。$/, `${k} 结尾不应是句号`);
    assert.doesNotMatch(t[k], /。 /, `${k} 句号后不应有空格`);
  }
  assert.match(t.zheng, /^正财 \{z\} 颗 · /);
  assert.match(t.pian, /^偏财 \{p\} 颗 · /);
  assert.match(t.both, /正财 \{z\} 颗 · 偏财 \{p\} 颗/);
  assert.equal(UI.starsElement.replace('{el}', '木'), '财星五行属木');
});

test('财星分段用 cy-sec 两行结构，不再拼一整句', async () => {
  const v = await readFile(new URL('../src/modules/caiyun/view.js', import.meta.url), 'utf8');
  assert.doesNotMatch(v, /你的财星五行为/);
  assert.match(v, /label: UI\.chartSections\.stars, node: h\('div', \{ class: 'cy-sec' \}/);
  assert.match(v, /UI\.starsElement\.replace\('\{el\}', w\.wealthEl\)/);
});
