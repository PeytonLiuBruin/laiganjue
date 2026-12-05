import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// 第 83 轮：黄历纸面下半截卡通化
const css = await readFile(new URL('../src/styles/toon-buttons.css', import.meta.url), 'utf8');
const tail = css.slice(css.indexOf('第 83 轮'));

test('冲煞四格与细印名目改圆体，不再半透明宽字距', () => {
  assert.ok(css.includes('第 83 轮'), '第 83 轮一节存在');
  assert.match(tail, /\.al-cell i,\s*\.m-almanac \.al-fine \.al-fine-row i \{[^}]*font-family: var\(--font-round[^}]*letter-spacing: 0\.04em[^}]*opacity: 1/);
  assert.match(tail, /\.al-grid \.al-cell b \{[^}]*font-weight: 800/);
});

test('吉神方位是 2px 描边加厚边的小卡，方位字圆体 900，按下下沉', () => {
  assert.match(tail, /\.al-pos \.al-pos-item \{[^}]*border: 2px solid[^}]*border-radius: 10px[^}]*box-shadow: 0 2px 0/);
  assert.match(tail, /\.al-pos \.al-pos-item:active \{[^}]*translateY\(2px\)/);
  assert.match(tail, /\.al-pos \.al-pos-item b \{[^}]*font-weight: 900/);
});

test('时辰地支与每日一言不再用宋体', () => {
  assert.match(tail, /\.al-hours \.al-hour b \{[^}]*font-round[^}]*font-weight: 900/);
  assert.match(tail, /\.m-almanac \.al-quote \{[^}]*font-round/);
  assert.doesNotMatch(tail, /font-serif/);
});
