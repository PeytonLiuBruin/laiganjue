// 抽屉文字分段卡片化（第 86 轮）：标签在上、正文占满卡宽，纯文字分段放进描边厚边卡
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 86 轮'));
const rule = (sel) => {
  const i = part.indexOf(sel);
  assert.ok(i >= 0, `缺少 ${sel}`);
  return part.slice(part.indexOf('{', i) + 1, part.indexOf('}', i));
};

test('所有分段改成单列，标签在正文上方', () => {
  const r = rule('.result .result-sections > .result-section:is(.stack, :not(.stack))');
  assert.match(r, /grid-template-columns:\s*minmax\(0, 1fr\)/);
});

test('纯文字分段是不透明底、2px 描边、厚边的圆角卡，自带小卡的分段不再套卡', () => {
  const sel = '.result .result-sections > .result-section:not(:has(> .result-section-text > :not(p, span, b, strong, em, br, .rs-plain)))';
  const r = rule(sel);
  assert.match(r, /border:\s*2px solid var\(--line-strong\)/);
  assert.match(r, /box-shadow:\s*0 3px 0 var\(--edge-color\)/);
  assert.match(r, /background:\s*var\(--surface-strong\)/);
  assert.ok(Number(r.match(/border-radius:\s*(\d+)px/)[1]) >= 14);
});

test('正文用深墨色，不再是灰字', () => {
  const r = rule('.result .result-sections > .result-section > .result-section-text {');
  assert.match(r, /color:\s*var\(--text\)/);
});

test('这一节在 toon-reading.css 末尾，能盖过转盘的 6.4em 标签列', () => {
  assert.ok(css.indexOf('第 86 轮') > css.indexOf('.m-wheel .result .result-section:not(.stack)'));
});
