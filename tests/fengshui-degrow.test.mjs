// 第 104 轮：风水罗盘页左右转按钮挪到度数两侧同一行，393 宽下「记录此方位」回到首屏内。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const view = await readFile(new URL('../src/modules/fengshui/view.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/modules/fengshui/style.css', import.meta.url), 'utf8');

test('度数夹在左右转按钮中间，不再单独占一行', () => {
  assert.match(view, /class: 'fs-turn fs-degrow' \}, leftBtn, readDeg, rightBtn\)/);
  assert.doesNotMatch(view, /readout, h\('div', \{ class: 'fs-turn' \}/);
});

test('同一行的按钮按内容宽、不折行，度数留够三位数宽度', () => {
  assert.match(css, /\.fs-turn\.fs-degrow \.btn \{[^}]*min-width: 0[^}]*white-space: nowrap/);
  assert.match(css, /\.fs-turn\.fs-degrow \.fs-deg \{[^}]*min-width: 2\.3em/);
});
