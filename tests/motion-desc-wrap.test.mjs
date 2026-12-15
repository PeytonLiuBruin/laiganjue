// 第 112 轮：体感卡说明「摇动或倾斜手机，与水晶球和灵摆互动」在 430 宽下末行只剩「动」一个字，393 宽下把「灵摆」拆成两行。
// 改成只在逗号处断行（keep-all），每段不超过 12 个字，两种宽度都排成整齐的两行。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/atelier.css', import.meta.url), 'utf8');
const js = await readFile(new URL('../src/ui/motion-prompt.js', import.meta.url), 'utf8');

test('体感说明只在标点处断行，不留单字末行', () => {
  const rule = css.match(/^\.motion-entry-desc \{[^}]*\}/m)?.[0] || '';
  assert.match(rule, /word-break: keep-all/);
  assert.match(rule, /text-wrap: pretty/);
});

test('每条体感说明按逗号分段后每段不超过 12 个字，keep-all 下也排得下', () => {
  const lines = [...js.matchAll(/\['\w+', '([^']+)'\]/g)].map((m) => m[1]);
  assert.ok(lines.length >= 10);
  for (const s of lines) for (const seg of s.split('，')) assert.ok(seg.length <= 12, `${s} 的「${seg}」太长`);
});
