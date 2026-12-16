import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
const tail = css.slice(css.indexOf('第 60 轮'));

test('黄历细目名目改主色描边小胶囊，整段收进描边厚边卡、行间 2px 实线（第 113 轮）', () => {
  assert.ok(tail.length > 100, '第 60 轮一节存在');
  assert.match(tail, /\.m-almanac \.al-dl \{[^}]*border: 2px solid var\(--line-strong\)[^}]*border-radius: 16px[^}]*background: var\(--surface-strong\)[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(tail, /\.m-almanac \.al-dl-row \{[^}]*grid-template-columns: minmax\(0, 1fr\)[^}]*border-top: 2px solid var\(--line\)/);
  assert.doesNotMatch(tail, /\.al-dl-row \{[^}]*dashed/, '细目行间不再用虚线');
  assert.match(tail, /\.m-almanac \.al-dl-label \{[^}]*border: 2px solid[^}]*border-radius: 999px[^}]*font: 800 12px[^}]*white-space: nowrap/);
});

test('宜忌、吉神、凶煞词条是 2px 描边加 3px 厚边的圆体胶囊，按下下沉', () => {
  assert.match(tail, /\.m-almanac \.al-term \{[^}]*min-height: 32px[^}]*border: 2px solid var\(--line-strong\)[^}]*box-shadow: 0 3px 0 var\(--edge-color\)[^}]*font: 800 13px/);
  assert.match(tail, /\.m-almanac \.al-term:active \{[^}]*translateY\(2px\)/);
  assert.match(tail, /\.m-almanac \.al-term\.ji \{[^}]*var\(--danger\)/);
});

test('「此刻」时辰提示从左竖线引文条改为描边厚边小卡', () => {
  assert.match(tail, /\.m-almanac \.al-now \{[^}]*border: 2px solid var\(--line-strong\)[^}]*border-radius: 14px[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(tail, /\.m-almanac \.al-now b \{[^}]*font: 800 13px/);
});

test('「择日」事项行改描边厚边胶囊，横向滚动行留出厚边', () => {
  assert.match(tail, /\.m-almanac \.al-picks \{ padding-bottom: 5px; \}/);
  assert.match(tail, /\.m-almanac \.al-pick \{[^}]*border: 2px solid var\(--line-strong\)[^}]*border-radius: 999px[^}]*box-shadow: 0 3px 0 var\(--edge-color\)[^}]*font: 800 14px/);
});

test('择日与最近翻到的胶囊不被选项行「未选中项边框透明」盖掉（第 113 轮）', async () => {
  const btn = await readFile(new URL('../src/styles/toon-buttons.css', import.meta.url), 'utf8');
  const generic = btn.indexOf('.chips:not(:is(.bf-row2, .bz-row2) .chips) .chip {');
  const fix = btn.indexOf('.m-almanac .chips .chip:is(.al-pick, .al-recent-chip) {');
  assert.ok(generic >= 0 && fix > generic, '修正规则写在通用规则之后，同特异度靠顺序取胜');
  const rule = btn.slice(fix, btn.indexOf('}', fix));
  assert.match(rule, /border: 2px solid var\(--line-strong\)/);
  assert.match(rule, /box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(rule, /font: 800 14px/);
  const index = await readFile(new URL('../src/styles/index.css', import.meta.url), 'utf8');
  assert.ok(index.indexOf("toon-buttons.css") > index.indexOf("toon-reading.css"), 'toon-buttons 在 toon-reading 之后引入');
});

test('冲煞方位说明与罗盘进同一张描边厚边卡，罗盘线条加粗、方位字圆体 800（第 114 轮）', async () => {
  const sec = css.slice(css.indexOf('第 114 轮'));
  assert.match(sec, /\.m-almanac \.al-chong \{[^}]*border: 2px solid var\(--line-strong\)[^}]*border-radius: 16px[^}]*background: var\(--surface-strong\)[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(sec, /\.m-almanac \.al-legend-item \{[^}]*border: 2px solid var\(--line-strong\)[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
  const view = await readFile(new URL('../src/modules/almanac/view.js', import.meta.url), 'utf8');
  const fn = view.slice(view.indexOf('function compassNode'), view.indexOf('function pickNode'));
  assert.match(fn, /strokeWidth: 2\.5/, '罗盘刻度与圆圈 2.5px');
  assert.match(fn, /r="72" stroke-width="3"/, '主圈 3px');
  assert.doesNotMatch(fn, /stroke-dasharray/, '不再用虚线内圈');
  assert.match(fn, /font-size="12" font-weight="800"/, '方位字 12px 800');
  assert.doesNotMatch(fn, /var\(--text-3\)/, '方位字不再用最浅一档灰');
});

test('十二时辰小格改描边厚边圆角小卡，地支圆体 900，小字深一档（第 115 轮）', async () => {
  const sec = css.slice(css.indexOf('第 115 轮'));
  assert.match(sec, /\.m-almanac \.al-hgrid \.al-hcell \{[^}]*border: 2px solid var\(--line-strong\)[^}]*border-radius: 12px[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(sec, /\.m-almanac \.al-hgrid \.al-hcell b \{[^}]*font: 900 18px/);
  assert.match(sec, /\.m-almanac \.al-hgrid \.al-hcell span \{[^}]*color: var\(--text-2\)/);
  assert.match(sec, /\.m-almanac \.al-hgrid \.al-hcell small \{[^}]*color: var\(--text-2\)/);
  assert.doesNotMatch(sec, /--text-3/, '不再用最浅一档灰');
  const btn = await readFile(new URL('../src/styles/toon-buttons.css', import.meta.url), 'utf8');
  assert.match(btn, /\.m-almanac \.al-hgrid \.al-hcell\.now \{[^}]*border: 2px solid var\(--accent\)/, '当前时辰保留主色描边');
});
