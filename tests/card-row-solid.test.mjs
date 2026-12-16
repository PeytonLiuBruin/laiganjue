// 第 116 轮：卡内行与行之间统一 2px 实线（同第 113 轮黄历细目），虚线只留给空状态格、签纸折线、收据撕边。
// 付费卡权益、设置行、体感手势、四个速览卡、姻缘流年图例原来还是 2px 虚线。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('付费卡三条权益行间是实线', () => {
  const css = read('src/styles/toon-paywall.css');
  assert.match(css, /\.pw-benefits li \+ li \{ border-top: 2px solid var\(--line\); \}/);
  assert.doesNotMatch(css, /\.pw-benefits[^{]*\{[^}]*dashed/);
});

test('设置行与体感手势行间是实线', () => {
  const css = read('src/styles/toon-settings.css');
  assert.doesNotMatch(css, /\.setting-row \{[^}]*dashed/);
  assert.doesNotMatch(css, /\.setting-gestures \.hint \{[^}]*dashed/);
});

test('速览卡与姻缘流年图例行间是实线', () => {
  assert.doesNotMatch(read('src/styles/toon-receipt.css'), /qrow[^{]*\+ \* \{[^}]*dashed/);
  assert.doesNotMatch(read('src/styles/toon-reading.css'), /\.yy-notes-list li \{[^}]*dashed/);
});
