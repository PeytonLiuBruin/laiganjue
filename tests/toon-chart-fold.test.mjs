// 财库、事业格局第二页：存过生辰时表单折叠成「我的生辰 · …」一行，舞台提示改成摇一摇，速览标签列放宽（第 100 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');

test('财运、事业第二页的生辰表单放进折叠卡，存过生辰时默认收起', async () => {
  for (const m of ['caiyun', 'shiye']) {
    const view = await read(`../src/modules/${m}/view.js`);
    assert.match(view, /createBirthFold\(\{/, m);
    assert.match(view, /open: !profile\.has\(\)/, m);
    assert.match(view, /content: form\.el/, m);
    // 今日页的「修改」跳到第二页时直接展开表单
    assert.match(view, /showTab\(\); formFold\.setOpen\(true\);/, m);
    // 看完结果存下生辰后收起
    assert.match(view, /profile\.set\('self', form\.value\);\n\s*formFold\.update\(\);\n\s*formFold\.setOpen\(false\);/, m);
  }
});

test('舞台下的体感提示说摇一摇，不再和生辰卡重复说填生辰', async () => {
  const cy = await read('../src/modules/caiyun/data.js');
  const sy = await read('../src/modules/shiye/data.js');
  const yy = await read('../src/modules/yinyuan/data.js');
  assert.match(cy, /chart: '摇一摇，打开你的财库'/);
  assert.match(sy, /chart: '摇一摇，看你的事业格局'/);
  assert.match(yy, /self: '摇一摇，系紧同心结'/);
  for (const s of [cy, sy, yy]) assert.ok(!/stageHint:[^\n]*填好生辰/.test(s));
});

test('财库、事业格局速览标签列能放下六个字', async () => {
  const css = await read('../src/styles/toon-receipt.css');
  const tail = css.slice(css.indexOf('第 100 轮'));
  assert.match(tail, /:is\(\.m-caiyun \.cy-qlabel, \.m-shiye \.sy-qlabel\) \{ min-width: 6\.3em; \}/);
});
