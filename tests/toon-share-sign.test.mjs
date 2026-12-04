// 第 78 轮：财运、事业分享卡「财运签 · 上签「聚沙成塔」：签句」签名单独深墨粗字，签句按签诗另起一行。
import test from 'node:test';
import assert from 'node:assert/strict';
import { signRows, layoutBody } from '../src/ui/share-card.js';
import { WEALTH_SIGNS } from '../src/modules/caiyun/data.js';
import { CAREER_SIGNS } from '../src/modules/shiye/data.js';

const len = (s) => [...s].length * 42; // 诗句与结论行每字 42 像素
const body = (s) => [...s].length * 38;
const W = 888;
const line = (kind, s) => `${kind}签 · ${s.level}签「${s.title}」：${s.verse.replace('\n', '，')}`;

test('签名单独一行深墨粗字，签句整句一行', () => {
  const rows = signRows('财运签 · 上签「聚沙成塔」：一粒一粒不嫌少，沙聚成塔水成河', W, body, len);
  assert.deepEqual(rows, [
    { t: '财运签 · 上签「聚沙成塔」', poem: true },
    { t: '一粒一粒不嫌少，沙聚成塔水成河', poem: true },
  ]);
});

test('窄卡放不下时签句按逗号拆两行，不逐字折', () => {
  const rows = signRows('事业签 · 上签「青云直上」：一朝风起扶摇上，九万里路看青云', 500, body, len);
  assert.deepEqual(rows.map((r) => r.t), ['事业签', '上签「青云直上」', '一朝风起扶摇上，', '九万里路看青云。']);
  for (const r of rows) assert.ok(len(r.t) <= 500);
});

test('财运、事业 48 支签在分享卡宽度下都是签名一行加签句一行', () => {
  for (const [kind, list] of [['财运', WEALTH_SIGNS], ['事业', CAREER_SIGNS]]) {
    for (const s of list) {
      const rows = layoutBody([line(kind, s)], W, body, len);
      assert.equal(rows.length, 2, `${kind}第${s.no}签：${rows.map((r) => r.t).join(' | ')}`);
      assert.ok(rows.every((r) => r.poem));
      assert.ok(rows.every((r) => len(r.t) <= W), `${kind}第${s.no}签超宽`);
    }
  }
});

test('签句不是七言时签名照样单独一行，签句灰字折行且不多空', () => {
  const rows = signRows('财运签 · 中签「细水长流」：慢慢来，比较快，今天不宜冲动消费也不宜借钱给别人，留点余地给自己', W, body, len);
  assert.ok(rows.length >= 3);
  assert.equal(rows[0].poem, true);
  assert.ok(rows.slice(1).every((r) => !r.poem && r.cont));
});

test('其他行不当成签名行', () => {
  assert.equal(signRows('财神正东 · 求财吉时 子时 午时', W, body, len), null);
  assert.equal(signRows('【今日财运】12月3日 · ★★★★☆ 财气渐旺', W, body, len), null);
  assert.equal(signRows('签语：静守多年，一朝得遇，所求皆遂。', W, body, len), null);
});
