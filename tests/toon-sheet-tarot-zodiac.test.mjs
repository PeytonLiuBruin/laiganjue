// 塔罗「指引」与星座运势抽屉分段进描边厚边卡（第 89 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 89 轮'));
const rule = (sel) => {
  const i = part.indexOf(sel);
  assert.ok(i >= 0, `缺少 ${sel}`);
  return part.slice(part.indexOf('{', i) + 1, part.indexOf('}', i));
};

test('塔罗解读、大牌分项与星座分段共用一张不透明描边厚边卡', () => {
  const r = rule('.m-zodiac .result .zd-sec {');
  for (const sel of ['.m-tarot .result .tr-read,', '.m-tarot .result .tr-read-more,']) assert.ok(part.indexOf(sel) < part.indexOf('.m-zodiac .result .zd-sec {'), `${sel} 不在共用卡里`);
  assert.match(r, /border:\s*2px solid var\(--line-strong\)/);
  assert.match(r, /background:\s*var\(--surface-strong\)/);
  assert.match(r, /box-shadow:\s*0 3px 0 var\(--edge-color\)/);
});

test('塔罗牌名圆体 900，正文深墨，英文名不再小型大写', () => {
  assert.match(rule('.m-tarot .result .tr-read-name'), /900 19px\/1\.35 var\(--font-round/);
  assert.match(rule('.m-tarot .result .tr-read-text'), /color:\s*var\(--text\)/);
  assert.match(rule('.m-tarot .result .tr-read-en'), /text-transform:\s*none/);
  assert.doesNotMatch(part, /font-serif/);
});

test('星座幸运色、数字、速配、关键词各是一枚描边小胶囊，深墨圆体（第 110 轮拆开）', async () => {
  const r = rule('.m-zodiac .result .zd-sec .zd-chip {');
  assert.match(r, /border:\s*2px solid var\(--line-strong\)/);
  assert.match(r, /--font-round/);
  assert.match(rule('.m-zodiac .result .zd-sec .zd-chip b {'), /color:\s*var\(--text\)/);
  assert.match(rule('.m-zodiac .result .zd-sec .zd-lucky-row {'), /flex-wrap:\s*wrap/);
  const view = await readFile(new URL('../src/modules/zodiac/view.js', import.meta.url), 'utf8');
  const sheet = view.slice(view.indexOf('function openSheet'));
  assert.match(sheet, /luckyChips\(f\)/, '抽屉要用拆开的胶囊');
  assert.doesNotMatch(sheet.slice(0, sheet.indexOf('resultCard(')), /luckyText\(f\)/, '抽屉不再用一整条长胶囊');
  for (const k of ["'幸运色'", "'幸运数字'", "'速配'", 'UI.keywords']) assert.ok(view.includes(`chip(${k}`), `缺少 ${k} 胶囊`);
});

test('两个玩法的分段去掉上下内边距，卡与卡之间不再空 44px', () => {
  assert.match(rule('.m-zodiac .result .result-sections > .result-section {'), /padding-block:\s*0/);
  assert.match(rule('.m-zodiac .result .result-sections {'), /gap:\s*18px/);
});

test('抽屉里字距不超过 .1em', () => {
  for (const m of part.matchAll(/letter-spacing:\s*\.(\d+)em/g)) assert.ok(Number('0.' + m[1]) <= 0.1, `字距 .${m[1]}em 过大`);
});
