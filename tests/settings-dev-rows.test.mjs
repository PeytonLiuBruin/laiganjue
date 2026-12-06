// 第 93 轮：设置抽屉里的开发调试项（帧率显示）只在 dev.tools 打开时出现，未选中的分段项字色不能是最浅灰。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../src/ui/app.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/styles/toon-settings.css', import.meta.url), 'utf8');

test('帧率显示一行受 dev.tools 控制，普通用户看不到', () => {
  const line = app.split('\n').find((l) => l.includes("row('帧率显示'"));
  assert.ok(line, '帧率显示行仍在（开发者需要）');
  assert.match(line, /storage\.get\('dev\.tools', false\)/);
  assert.match(line, /\? null :/);
});

test('设置行未选中的分段项用二级正文色和深一档描边', () => {
  const m = /\.setting-row \.chips \.chip\.chip:not\(\.active\):not\(:disabled\) \{([^}]*)\}/.exec(css);
  assert.ok(m, '有未选中项的字色规则');
  assert.match(m[1], /color: var\(--text-2\)/);
  assert.match(m[1], /border-color: var\(--line-strong\)/);
});

test('塔罗英文牌名固定另起一行，不用最浅灰', async () => {
  const reading = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
  const m = /\.m-tarot \.tr-read-name \.tr-read-en \{([^}]*)\}/.exec(reading);
  assert.ok(m);
  assert.match(m[1], /flex-basis: 100%/);
  assert.match(m[1], /color: var\(--text-2\)/);
});
