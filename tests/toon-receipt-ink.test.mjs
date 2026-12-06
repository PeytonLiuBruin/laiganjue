// 第 98 轮：结果卡正文与速览卡取值深墨圆体 600，今日宜逐项不拆行
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-receipt.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 98 轮'));

test('结果卡正文改深墨圆体 600', () => {
  const rule = part.match(/\.ritual-receipt-copy > p\s*\{([^}]*)\}/)[1];
  assert.match(rule, /color:\s*var\(--text\)/);
  assert.match(rule, /font-weight:\s*600/);
});

test('速览卡取值深墨，四个玩法都覆盖', () => {
  const m = part.match(/:is\(([^)]*\.cy-qrow[^)]*)\)\s*\{([^}]*)\}/);
  for (const c of ['.yy-qrow', '.cy-qrow', '.sy-qrow', '.zd-qrow']) assert.ok(m[1].includes(c), c);
  assert.match(m[2], /color:\s*var\(--text\)/);
});

for (const [mod, cls] of [['caiyun', 'cy'], ['shiye', 'sy']]) {
  test(`${mod} 今日宜每项单独 nowrap，分隔点留在外面作断行处`, async () => {
    const js = await readFile(new URL(`../src/modules/${mod}/view.js`, import.meta.url), 'utf8');
    assert.match(js, new RegExp(`UI\\.quick\\.yi, h\\('span', null, t\\.yi\\.length \\? t\\.yi\\.flatMap\\(\\(x, i\\) => \\[i \\? ' · ' : null, h\\('span', \\{ class: '${cls}-nowrap' \\}, x\\)\\]`));
  });
}
