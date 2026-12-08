// 第 107 轮：风水八方、飞星详解抽屉的方位清单改成描边小卡，吉凶等级同九宫格的小胶囊；
// contrast-audit 支持 @tabN，iphone-shots 的 @read 在抽屉打开后不再反复点主按钮。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const toon = await readFile(new URL('../src/styles/toon-sections.css', import.meta.url), 'utf8');
const view = await readFile(new URL('../src/modules/fengshui/view.js', import.meta.url), 'utf8');
const audit = await readFile(new URL('../scripts/contrast-audit.mjs', import.meta.url), 'utf8');
const shots = await readFile(new URL('../scripts/iphone-shots.mjs', import.meta.url), 'utf8');

test('方位清单每行是描边厚边小卡，不再用虚线分隔', () => {
  const rule = /\.m-fengshui \.fs-dir-row \{([^}]*)\}/.exec(toon)?.[1] || '';
  assert.match(rule, /border: 2px solid var\(--line-strong\)/);
  assert.match(rule, /box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(rule, /background: var\(--surface-strong\)/);
  assert.doesNotMatch(toon, /\.fs-dir-row \{ border-top: 2px dashed/);
});

test('星名和吉凶等级分开渲染，等级是胶囊，凶方星名深墨字', () => {
  assert.match(view, /h\('span', null, h\('em', null, r\.star\), h\('i', null, r\.label\)\)/);
  assert.doesNotMatch(view, /head: `\$\{r\.star\} · \$\{r\.label\}`/);
  assert.match(toon, /\.fs-dir-row\[data-tone='great'\] i \{ background: #ffc93c/);
  assert.match(toon, /\.fs-dir-row\[data-tone='bad'\] i \{ background: #2b2640[^}]*color: #fff/);
  assert.match(toon, /\.fs-dir-row:is\(\[data-tone='warn'\], \[data-tone='bad'\]\) em \{ color: var\(--text\); \}/);
});

test('用法正文深墨，不再是浅灰细字', () => {
  assert.match(toon, /\.m-fengshui \.fs-dir-row small \{[^}]*color: var\(--text\)/);
});

test('contrast-audit 支持 @tabN 并在切换后继续执行后面的动作', () => {
  assert.match(audit, /const tabMatch = \/\^tab\(\\d\)\(\?:-\(\.\+\)\)\?\$\//);
  assert.match(audit, /\.view-module \.tabs \.tab/);
  assert.match(audit, /action = tabMatch\[2\]/);
});

test('iphone-shots 的 @read 遇到抽屉打开就停，点击有短超时', () => {
  assert.match(shots, /!\(await page\.locator\('\.sheet\.open'\)\.count\(\)\)/);
  assert.match(shots, /primary\.click\(\{ timeout: 3_000 \}\)/);
});
