// 第 80 轮：姻缘「今日桃花 ★★★☆☆ · 平和相守」带短评的星级行也排成深墨粗字，和星座卡一致。
import test from 'node:test';
import assert from 'node:assert/strict';
import { isStarRow, layoutBody } from '../src/ui/share-card.js';
import { DAILY_LOVE } from '../src/modules/yinyuan/data.js';

const poem = (s) => [...s].length * 42;
const body = (s) => [...s].length * 38;
const row = (n, title) => `今日桃花 ${'★'.repeat(n)}${'☆'.repeat(5 - n)} · ${title}`;

test('「标签 + 星串 · 短评」算星级行，五档短评都识别', () => {
  DAILY_LOVE.forEach((d, i) => assert.ok(isStarRow(row(i + 1, d.title)), d.title));
  assert.ok(isStarRow('爱情 ★★★☆☆  事业 ★★★★☆'));
});

test('长句、无标签、多段短评不算星级行', () => {
  assert.ok(!isStarRow('★★★☆☆ · 吉'));
  assert.ok(!isStarRow('今日桃花 ★★★☆☆ · 单身宜把自己收拾好出门走走'));
  assert.ok(!isStarRow('今日桃花 ★★★☆☆ · 平和 · 相守'));
  assert.ok(!isStarRow('下一个感情节点：2030 庚戌年'));
});

test('卡片宽度下整行一行深墨粗字，太窄时短评另起一行，星串不拆', () => {
  const l = row(3, '平和相守');
  assert.deepEqual(layoutBody([l], 888, body, poem), [{ t: l, poem: true }]);
  const narrow = layoutBody([l], 500, body, poem);
  assert.deepEqual(narrow, [{ t: '今日桃花 ★★★☆☆', poem: true }, { t: '平和相守', poem: true }]);
  narrow.forEach((x) => assert.ok(poem(x.t) <= 500));
});
