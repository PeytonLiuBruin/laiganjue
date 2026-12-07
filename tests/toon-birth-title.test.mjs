// 生辰折叠卡里的表单标题（第 101 轮）：单人表单不再重复「我的生辰」，合婚甲乙方标题改圆体粗字深墨

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-sections.css', import.meta.url), 'utf8');
const index = await readFile(new URL('../src/styles/index.css', import.meta.url), 'utf8');

test('折叠卡里的单人表单标题隐藏，合婚两张保留', () => {
  assert.match(css, /\.birth-fold-body > \.birth-form > \.birth-form-title,\s*\.yy-forms:not\(\.yy-pair\) > \.birth-form > \.birth-form-title \{ display: none; \}/);
});

test('表单标题改圆体 800 深墨，不再是 .12em 字距灰字', () => {
  const rule = css.match(/\.birth-form-title\.birth-form-title \{([^}]*)\}/);
  assert.ok(rule, '有提高特异度的标题规则');
  assert.match(rule[1], /font: 800 /);
  assert.match(rule[1], /color: var\(--text\)/);
  assert.doesNotMatch(rule[1], /letter-spacing: \.1/);
});

test('toon-sections.css 在 components.css 之后引入，覆盖才生效', () => {
  const a = index.indexOf('components.css'), b = index.indexOf('toon-sections.css');
  assert.ok(a >= 0 && b > a);
});
