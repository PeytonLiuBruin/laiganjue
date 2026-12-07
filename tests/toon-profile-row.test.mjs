// 姻缘、财运、事业出结果前首屏：生辰行两种写法统一，体感提示行圆体（第 99 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const css = await read('../src/styles/toon-buttons.css');
const at = css.indexOf('第 99 轮');
const tail = css.slice(at);

test('财运、事业的生辰行文案和姻缘、八字一致，都是「我的生辰 · …」', async () => {
  for (const m of ['caiyun', 'shiye']) {
    const data = await read(`../src/modules/${m}/data.js`);
    assert.match(data, /profileLine: '我的生辰 · \{birth\}'/, m);
    assert.ok(!data.includes('已按你的生辰计算'), m);
  }
});

test('生辰行与生辰折叠卡同一套内边距与高度，「修改」胶囊都是 44px', () => {
  assert.ok(at > 0);
  const card = tail.match(/:is\(\.m-caiyun \.cy-profile, \.m-shiye \.sy-profile, \.view-module \.birth-fold-toggle\) \{([^}]*)\}/)[1];
  assert.match(card, /min-height:\s*60px/);
  assert.match(card, /padding:\s*6px 6px 6px 16px/);
  const caret = tail.match(/\.view-module \.birth-fold-caret \{([^}]*)\}/)[1];
  assert.match(caret, /min-height:\s*44px/);
  assert.match(caret, /font-size:\s*14px/);
  const btn = tail.match(/\.sy-profile\) \.btn \{([^}]*)\}/)[1];
  assert.match(btn, /font-size:\s*14px/);
});

test('体感提示行是圆体 700 13px，图标 22px', () => {
  const hint = tail.match(/\.view-module \.hint \{([^}]*)\}/)[1];
  assert.match(hint, /font-weight:\s*700/);
  assert.match(hint, /font-size:\s*13px/);
  assert.match(hint, /--font-round/);
  assert.match(tail, /\.view-module \.hint-glyph \{ width: 22px; height: 22px; \}/);
});

test('生辰表单「男 / 女」分段用 ::before 把点按区域扩到 44px', async () => {
  const touch = await read('../src/styles/touch.css');
  assert.match(touch, /\.bz-row2\) \.chip::before \{ content: ''; position: absolute; inset: -2px 0; \}/);
});
