// 第 95 轮：舞台下体感卡的按钮改描边次按钮，出结果后体感卡收成一行，卡片里不再放浏览器长句。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('src/styles/toon-buttons.css');
const part = css.slice(css.indexOf('第 95 轮'));
const block = (sel) => {
  const i = part.indexOf(sel + ' {');
  assert.ok(i >= 0, '找不到 ' + sel);
  return part.slice(i, part.indexOf('}', i));
};

test('体感卡按钮固定白底描边厚边、主色字，不再是红色', () => {
  const b = block('.view-module .motion-entry:not(.ready) > .btn.primary');
  assert.match(b, /background: var\(--surface\)/);
  assert.match(b, /border: 2px solid var\(--line-strong\)/);
  assert.match(b, /color: var\(--accent-text\)/);
  assert.match(b, /text-shadow: none/);
  assert.match(part, /\.motion-entry:not\(\.ready\) > \.btn\.primary::after \{ display: none; \}/);
});

test('结果条出现展开解读后，体感卡说明文字隐藏', () => {
  const b = block(".view-module:has(.ritual-receipt:not([hidden]) [data-read]) .motion-entry:not(.ready) .motion-entry-desc");
  assert.match(b, /display: none/);
});

test('体感卡被拒后只显示一句短话，长说明留给弹窗', () => {
  const js = read('src/ui/motion-prompt.js');
  assert.match(js, /cardNote\(\)/);
  const notes = [...js.slice(js.indexOf('function cardNote'), js.indexOf('function sync')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(notes.length >= 2);
  for (const n of notes) assert.ok(n.length <= 18, n + ' 太长');
  assert.doesNotMatch(js.slice(js.indexOf('function sync')), /desc\.textContent = [^;]*instructions\(\)/);
});
