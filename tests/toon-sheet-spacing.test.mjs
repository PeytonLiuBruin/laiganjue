// 所有玩法抽屉的分段间距统一成 18px（第 90 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 90 轮'));
const rule = (sel) => {
  const i = part.indexOf(sel);
  assert.ok(i >= 0, `缺少 ${sel}`);
  return part.slice(part.indexOf('{', i) + 1, part.indexOf('}', i));
};

test('分段之间统一 18px，不只塔罗和星座', () => {
  assert.match(rule('.result .result-sections {'), /gap:\s*18px/);
});

test('分段本身不再带上下 16px 内边距', () => {
  assert.match(rule('.result .result-sections > .result-section {'), /padding-block:\s*0/);
});

test('纯文字卡自己的内边距规则仍在，且特异度高于统一规则', () => {
  assert.match(css, /\.result \.result-sections > \.result-section:not\(:has\([^)]*\)\)\)\s*\{[^}]*padding:\s*12px 14px 14px/);
});

const tail = part.slice(part.indexOf('财运、事业、姻缘抽屉里的文字分段也进卡'));

test('财运、事业、姻缘外包一层的文字分段整段进描边厚边卡，带列表或图形的不套', () => {
  const i = tail.indexOf(':is(.cy-sec, .sy-sec, .yy-sec):only-child)');
  assert.ok(i >= 0, '缺少 cy/sy/yy 分段卡选择器');
  const sel = tail.slice(tail.lastIndexOf('\n', i), tail.indexOf('{', i));
  assert.match(sel, /:not\(:has\(ul, ol, table, canvas/);
  // :has 不能嵌套，否则整条规则被浏览器丢掉
  assert.doesNotMatch(sel, /:has\([^)]*:has\(/);
  const body = tail.slice(tail.indexOf('{', i) + 1, tail.indexOf('}', i));
  assert.match(body, /border:\s*2px solid var\(--line-strong\)/);
  assert.match(body, /box-shadow:\s*0 3px 0 var\(--edge-color\)/);
});

test('分数、今日一事不再是浅灰细字，冲煞方位正文深墨', () => {
  assert.match(tail, /\.yy-tip, \.yy-notes\) \{\s*font:\s*700 13px\/1\.7 var\(--font-round[^}]*color:\s*var\(--text-2\)/);
  assert.match(tail, /\.m-almanac \.result \.al-chong-text \{ color: var\(--text\); \}/);
  assert.doesNotMatch(tail, /--text-3/);
});
