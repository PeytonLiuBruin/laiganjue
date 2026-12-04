// 第 81 轮：分享卡末行孤字、超行时停在句号上（生肖卡「今日一句」「冲太岁」）
import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapText, layoutBody } from '../src/ui/share-card.js';

// 汉字和全角标点按 38，其余按 21，接近 38px 苹方
const m = (s) => [...s].reduce((w, ch) => w + (/[㐀-鿿（）「」：，。、·]/.test(ch) ? 38 : 21), 0);
const W = 888;

test('末行只剩「了」。」时从上一行挪一个字下来', () => {
  const rows = wrapText('今日一句：给三个月没联系的老朋友发一句「想起你了」。', W, m);
  assert.equal(rows.length, 2, rows.join(' | '));
  assert.equal(rows[1], '你了」。');
  assert.ok(rows[0].endsWith('「想起'), rows[0]);
  for (const r of rows) assert.ok(m(r) <= W + 38, r);
});

test('挪字后上一行不以开括号收尾', () => {
  // 22 个字加「正好占满一行，「乙」。」落到下一行：「和前一个字一起挪下来
  const rows = wrapText('甲'.repeat(22) + '「乙」。', W, m);
  assert.equal(rows.length, 2, rows.join(' | '));
  assert.ok(!rows[0].endsWith('「'), rows.join(' | '));
  assert.equal(rows[1], '甲「乙」。');
});

test('末行有两个字以上时不动', () => {
  const t = '甲'.repeat(23) + '乙丙。';
  const rows = wrapText(t, W, m);
  assert.equal(rows.join(''), t);
  assert.equal(rows[1], '乙丙。');
});

test('英文与数字末行不受影响', () => {
  assert.deepEqual(wrapText('幸运数字 47', W, m), ['幸运数字 47']);
});

test('超出行数时停在最后一个句号上，不留半句和省略号', () => {
  const lines = ['甲'.repeat(23 * 7), '丙午年 · 冲太岁：既然要动，就主动动，把变动安排在自己可控的范围内。重要文件、合约、出行多留一手；感情上少说气话。'];
  const items = layoutBody(lines, W, m, m, 9);
  const last = items[items.length - 1].t;
  assert.ok(last.endsWith('范围内。'), last);
  assert.ok(!items.some((it) => it.t.includes('…')));
  assert.ok(items.length <= 9);
  assert.ok(items.every((it) => !('src' in it)));
});

test('最后两行里没有句末标点时照旧以「…」收尾', () => {
  const items = layoutBody(['甲'.repeat(23 * 12)], W, m, m, 9);
  assert.equal(items.length, 9);
  assert.ok(items[8].t.endsWith('…'));
});
