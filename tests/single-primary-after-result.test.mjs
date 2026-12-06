// 第 94 轮：出结果后只留「展开解读」一个红色主按钮，页面主按钮与结果条里并排的红按钮降为描边次按钮。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('src/styles/toon-buttons.css');
const SEL_PAGE = ".view-module:has(.ritual-receipt:not([hidden]) [data-read]) .btn.primary[data-action='primary']";
const SEL_ROW = '.ritual-receipt-actions:has([data-read]) .btn.primary:not([data-read])';

test('结果条出现展开解读时，页面主按钮和并排红按钮改白底描边厚边、主色字', () => {
  const i = css.indexOf('第 94 轮');
  assert.ok(i >= 0, '找不到第 94 轮一节');
  const part = css.slice(i);
  assert.ok(part.includes(SEL_PAGE));
  assert.ok(part.includes(SEL_ROW));
  const block = part.slice(part.indexOf('{', part.indexOf(SEL_ROW)), part.indexOf('}', part.indexOf(SEL_ROW)));
  assert.match(block, /background: var\(--surface\)/);
  assert.match(block, /border: 2px solid var\(--line-strong\)/);
  assert.match(block, /box-shadow: 0 4px 0 var\(--edge-color\)/);
  assert.match(block, /color: var\(--accent-text\)/);
  assert.match(block, /text-shadow: none/);
  assert.match(part, /\)::after \{ display: none; \}/);
});

test('展开解读按钮自己带 data-read 且是 primary，不会被降级', () => {
  const ritual = read('src/ui/ritual.js');
  assert.match(ritual, /readBtn = button\(label\(\), \{ variant: 'primary', onClick: read \}\); readBtn\.dataset\.read = '1';/);
  // 展开解读按钮不带 data-action=primary，页面那条规则选不到它
  assert.doesNotMatch(ritual, /readBtn = button\([^)]*primary: true/);
});

test('降级规则写在 contrast.css 之后也能生效：特异度高于宣纸皮肤的白字规则', () => {
  // [data-theme='paper'] .view .btn.primary 是 (0,4,0)，页面规则至少 (0,7,0)
  const index = read('src/styles/index.css');
  assert.ok(index.indexOf("toon-buttons.css") > 0);
  const count = (s) => (s.match(/\.[a-z-]+|\[[^\]]+\]|:not|:has/g) || []).length;
  assert.ok(count(SEL_PAGE) >= 6);
});
