// 第 106 轮：风水本命卦、飞星九宫格吉凶分色，体感卡跟着舞台隐藏，飞星立春提示不留孤字。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const toon = await readFile(new URL('../src/styles/toon-sections.css', import.meta.url), 'utf8');
const playful = await readFile(new URL('../src/styles/playful.css', import.meta.url), 'utf8');
const data = await readFile(new URL('../src/modules/fengshui/data.js', import.meta.url), 'utf8');

test('凶方星名是深墨字，不再和吉方一样用红字', () => {
  assert.match(toon, /\.fs-cell\[data-tone='bad'\] b \{ color: var\(--text\); \}/);
});

test('吉凶等级是描边小胶囊，大吉金底、凶深墨底', () => {
  assert.match(toon, /\.fs-cell\[data-tone\] i \{[^}]*border-radius: 999px[^}]*border: 1\.5px solid/);
  assert.match(toon, /\.fs-cell\[data-tone='great'\] i \{ background: #ffc93c/);
  assert.match(toon, /\.fs-cell\[data-tone='bad'\] i \{ background: #2b2640[^}]*color: #fff/);
});

test('舞台隐藏时体感卡一起隐藏', () => {
  assert.match(playful, /\.view-module > :has\(> \.stage\[hidden\]\) \+ \.motion-entry \{ display: none; \}/);
});

test('飞星立春提示收短到一行', () => {
  const m = /lichunYear: '([^']+)'/.exec(data);
  assert.ok(m && m[1].length <= 30, m?.[1]);
});
