// 第 108 轮：财运、事业抽屉的流年列表同姻缘改描边圆角条，三处年份说明从虚线裸字改成描边小卡。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const toon = await readFile(new URL('../src/styles/toon-sections.css', import.meta.url), 'utf8');
const caiyun = await readFile(new URL('../src/modules/caiyun/view.js', import.meta.url), 'utf8');
const shiye = await readFile(new URL('../src/modules/shiye/view.js', import.meta.url), 'utf8');

test('财运、事业流年每年一行描边圆角条，财星官印年浅主色底加厚边', () => {
  assert.match(toon, /:is\(\.m-caiyun \.cy-years, \.m-shiye \.sy-years\) li \{[^}]*border: 2px solid var\(--line\)[^}]*border-radius: 12px/);
  assert.match(toon, /:is\(\.m-caiyun \.cy-years, \.m-shiye \.sy-years\) li\.hot,[^{]*\{[^}]*box-shadow: 0 3px 0/);
});

test('财运、事业年份说明逐条渲染成标签加正文，不再拼成一整段浅灰字', () => {
  for (const [src, p] of [[caiyun, 'cy'], [shiye, 'sy']]) {
    assert.match(src, new RegExp(`h\\('ul', \\{ class: '${p}-notes-list' \\}, notes\\.map\\(\\(n\\) => h\\('li', null, h\\('b', null, n\\.short\\), h\\('span', null, n\\.text\\)\\)\\)\\)`));
    assert.doesNotMatch(src, /notes\.map\(\(n\) => `\$\{n\.short\}：\$\{n\.text\}`\)\.join/);
  }
});

test('三处年份说明每条是描边厚边小卡，不再用虚线分隔', () => {
  const rule = /\.m-shiye \.sy-notes-list\) li,[^{]*\{([^}]*)\}/.exec(toon)?.[1] || '';
  assert.match(rule, /border: 2px solid var\(--line-strong\)/);
  assert.match(rule, /box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(toon, /:is\(\.m-yinyuan \.yy-notes-list, \.m-caiyun \.cy-notes-list, \.m-shiye \.sy-notes-list\) li,/);
});
