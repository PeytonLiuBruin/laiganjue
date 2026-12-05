// 抽屉顶部诗句框按玩法区分，六爻静卦本卦居中（第 88 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 88 轮'));
const rule = (sel) => {
  const i = part.indexOf(sel);
  assert.ok(i >= 0, `缺少 ${sel}`);
  return part.slice(part.indexOf('{', i) + 1, part.indexOf('}', i));
};

test('所有诗句框加粗、深墨色', () => {
  const r = rule('.result .result-verse {');
  assert.match(r, /font-weight:\s*700/);
  assert.match(r, /color:\s*var\(--text\)/);
});

test('白话类玩法的诗句框改圆体，签诗类不在名单里', () => {
  const i = part.indexOf('.m-runes .result .result-verse,');
  const block = part.slice(i, part.indexOf('}', i));
  for (const m of ['runes', 'crystal', 'zodiac']) assert.ok(block.includes(`.m-${m} .result .result-verse`), `${m} 没改圆体`);
  // 硬币的 m-coin 挂在 .result 自身上
  assert.ok(block.includes('.result.m-coin .result-verse'), 'coin 没改圆体');
  for (const m of ['qian', 'omikuji', 'tarot', 'almanac', 'caiyun', 'shiye', 'liuyao', 'jiaobei']) assert.ok(!block.includes(`.m-${m} `), `${m} 是签诗，应保留原字体`);
  assert.match(block, /--font-round/);
  assert.match(block, /font-weight:\s*800/);
});

test('卢恩第一行关键词用主色', () => {
  assert.match(rule('.m-runes .result .result-verse::first-line'), /--accent-text/);
});

test('六爻静卦时卦象竖排居中，皆静胶囊在下方', async () => {
  assert.match(rule('.ly-pair:has(.ly-pair-still)'), /flex-direction:\s*column/);
  assert.match(rule('.m-liuyao .result .ly-pair-still {'), /border:\s*2px solid var\(--line-strong\)/);
  assert.match(rule('.m-liuyao .result .ly-mini-name'), /--font-round/);
  const view = await readFile(new URL('../src/modules/liuyao/view.js', import.meta.url), 'utf8');
  assert.match(view, /class: 'ly-pair-still'/);
});

test('第 88 轮这一节在第 87 轮之后且不再引入宋体', () => {
  assert.ok(css.indexOf('第 88 轮') > css.indexOf('第 87 轮'));
  assert.doesNotMatch(part, /font-serif/);
});
