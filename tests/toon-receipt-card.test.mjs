// 结果条文字卡片化（第 84 轮）：眉标、标题、正文放进不透明描边厚边卡，去掉上方 1px 细线
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-receipt.css', import.meta.url), 'utf8');
const part = css.slice(css.indexOf('第 84 轮'));

test('结果文字是不透明底、2px 描边、4px 厚边的圆角卡', () => {
  const card = part.match(/\.ritual-receipt-copy\s*\{([^}]*)\}/)[1];
  assert.match(card, /border:\s*2px solid var\(--line-strong\)/);
  assert.match(card, /box-shadow:\s*0 4px 0 var\(--edge-color\)/);
  // 深色皮肤的 --surface 只有约 5% 白，必须用不透明的 --surface-strong
  assert.match(card, /background:\s*var\(--surface-strong\)/);
  assert.ok(Number(card.match(/border-radius:\s*(\d+)px/)[1]) >= 16);
});

test('结果条上方不再画 1px 细线', () => {
  const rule = part.match(/\.ritual-receipt\s*\{([^}]*)\}/)[1];
  assert.match(rule, /border-top:\s*0/);
});

test('眉标是带描边的小胶囊，不再是一行裸字', () => {
  const kicker = part.match(/\.ritual-kicker\s*\{([^}]*)\}/)[1];
  assert.match(kicker, /display:\s*inline-block/);
  assert.match(kicker, /border:\s*2px solid/);
  assert.match(kicker, /max-width:\s*100%/);
});
