// 抽屉里自带结构的分段也进描边厚边卡（第 87 轮）：八字十神、六爻象曰与动爻总说、卢恩解曰
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 87 轮'));
const rule = (sel) => {
  const i = part.indexOf(sel);
  assert.ok(i >= 0, `缺少 ${sel}`);
  return part.slice(part.indexOf('{', i) + 1, part.indexOf('}', i));
};

test('四处分段共用一张不透明描边厚边卡，正文深墨色', () => {
  const r = rule('.m-runes .result .rn-sec {');
  for (const sel of ['.m-bazi .result .bz-lines', '.m-liuyao .result .ly-xiang', '.m-liuyao .result .ly-mv-rule']) assert.ok(part.indexOf(sel) < part.indexOf('.m-runes .result .rn-sec {'), `${sel} 不在共用卡里`);
  assert.match(r, /border:\s*2px solid var\(--line-strong\)/);
  assert.match(r, /background:\s*var\(--surface-strong\)/);
  assert.match(r, /box-shadow:\s*0 3px 0 var\(--edge-color\)/);
  assert.match(r, /color:\s*var\(--text\)/);
});

test('十神分布与象曰的胶囊单独一列，折行不顶到胶囊下面', () => {
  for (const sel of ['.m-bazi .result .bz-lines:has(.bz-ss-k) {', '.m-liuyao .result .ly-xiang {']) {
    assert.match(rule(sel), /grid-template-columns:\s*max-content minmax\(0, 1fr\)/);
  }
  assert.match(rule('.bz-lines:has(.bz-ss-k) > p'), /display:\s*contents/);
});

test('卢恩名字和六爻白话提要不再用宋体', () => {
  assert.match(rule('.m-runes .result .rn-sec-head b'), /--font-round/);
  assert.match(rule('.m-liuyao .result .ly-gist'), /--font-round/);
  assert.doesNotMatch(part, /font-serif/);
});

test('这一节在第 86 轮之后，toon-reading.css 在模块样式之后引入', async () => {
  assert.ok(css.indexOf('第 87 轮') > css.indexOf('第 86 轮'));
  const idx = await readFile(new URL('../src/styles/index.css', import.meta.url), 'utf8');
  assert.ok(idx.includes("toon-reading.css"));
});
