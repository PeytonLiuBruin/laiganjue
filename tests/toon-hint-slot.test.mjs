// 第 117 轮：水晶球提示行与卢恩槽位小字卡通化。
// 水晶球 .cr-hint 的擦拭进度条原来占 44px 横向位置，整句偏左；卢恩槽位字是 11px 宋体常规字。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/toon-buttons.css', import.meta.url), 'utf8');
const block = (sel) => {
  const i = css.lastIndexOf(sel + ' {');
  assert.ok(i >= 0, sel + ' 规则不存在');
  return css.slice(i, css.indexOf('}', i));
};

test('水晶球提示行用圆体 700 13px，和其他玩法提示行一致', () => {
  const b = block('.m-crystal .cr-hint');
  assert.match(b, /font-weight: 700/);
  assert.match(b, /font-size: 13px/);
  assert.match(b, /position: relative/);
});

test('水晶球擦拭进度条绝对定位，不占横向位置', () => {
  assert.match(block('.m-crystal .cr-hint-track'), /position: absolute/);
});

test('卢恩槽位小字改圆体 800 并补齐左侧字距', () => {
  const b = block('.m-runes .rn-slot-label');
  assert.match(b, /font-weight: 800/);
  assert.match(b, /font-family: var\(--font-round/);
  assert.match(b, /padding-left: \.2em/);
});
