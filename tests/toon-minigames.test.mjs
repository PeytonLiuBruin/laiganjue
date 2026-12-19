// 落球盘、转盘、硬币三个小玩法卡通化（第 45 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SLOT_TINTS, SLOT_TINTS_DARK, BOARD_FRAME } from '../src/modules/plinko/scene.js';

const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const css = await read('../src/styles/toon-minigames.css');
const index = await read('../src/styles/index.css');
const wheelView = await read('../src/modules/wheel/view.js');

test('样式入口引入 toon-minigames.css，排在次按钮之后、触控与对比度之前', () => {
  const at = index.indexOf("'./toon-minigames.css'");
  assert.ok(at > index.indexOf("'./toon-buttons.css'"));
  assert.ok(at < index.indexOf("'./touch.css'") && at < index.indexOf("'./contrast.css'"));
});

test('落球盘画布：底槽不透明饱和色，盘框深色实线', () => {
  assert.equal(BOARD_FRAME.slotAlpha, 1);
  assert.ok(BOARD_FRAME.width >= 3);
  for (const hex of SLOT_TINTS) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b);
    assert.ok(sat >= 0.4, `${hex} 饱和度 ${sat.toFixed(2)} 应 ≥ 0.4（原来是淡粉淡黄）`);
  }
});

test('落球盘选项格顶上的色条和画布色带同色，浅深两套都一致', () => {
  for (const hex of [...SLOT_TINTS, ...SLOT_TINTS_DARK]) assert.ok(css.includes(hex), hex);
  const slot = css.match(/\.m-plinko \.pl-slot \{\n([^}]*)\}/)[1];
  assert.match(slot, /border: 2px solid/);
  assert.match(slot, /box-shadow: 0 3px 0/);
  assert.match(slot, /font: 800/);
});

test('转盘有实心底盘，落定后未选中扇区只淡到 0.6 左右，字保持清楚', () => {
  assert.match(wheelView, /class="wh-base"/);
  assert.ok(wheelView.indexOf('wh-base') < wheelView.indexOf('<g class="wh-segs">'), '底盘画在扇区下面');
  const seg = Number(css.match(/revealed \.wh-seg:not\(\.hit\) \{ opacity: ([\d.]+)/)[1]);
  const label = Number(css.match(/revealed \.wh-label:not\(\.hit\) \{ opacity: ([\d.]+)/)[1]);
  assert.ok(seg >= 0.55, `扇区 ${seg}`);
  assert.ok(label >= 0.75, `文字 ${label}`);
  assert.match(css, /\.wh-seg \{ stroke: var\(--wh-ink\); stroke-width: 2\.4/);
});

test('硬币「清零」是描边胶囊按钮，统计行圆体粗字，不再是虚下划线', () => {
  const reset = css.match(/\.m-coin \.cn-reset \{([^}]*)\}/)[1];
  assert.match(reset, /border: 2px solid/);
  assert.match(reset, /border-radius: 999px/);
  assert.match(reset, /text-decoration: none/);
  assert.match(css, /\.m-coin \.cn-stats \{[^}]*font: 800/);
});
