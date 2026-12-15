// 第 111 轮：卢恩与塔罗「正位」小胶囊统一成主色字、半透明主色描边，逆位两边都是印章红。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');

test('卢恩与塔罗正位胶囊同色', () => {
  assert.match(css, /\.m-runes \.rn-tag,\n\.m-tarot \.tr-tag \{ color: var\(--accent-text\); border-color: color-mix\(in srgb, var\(--accent-text\) 55%, transparent\); \}/);
});

test('逆位胶囊仍是印章红，写在正位规则后面', () => {
  const up = css.indexOf('.m-tarot .tr-tag { color: var(--accent-text)');
  const rev = css.indexOf('.m-tarot .tr-tag.rev { border-color: var(--seal); color: var(--seal); }');
  assert.ok(up > 0 && rev > up);
});
