// 第 79 轮：分享卡括注整段不拆、罗盘副标题度数、背景星点不压日期
import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapText, tidySub, BG_DOTS, CARD_W } from '../src/ui/share-card.js';

// 汉字和全角标点按 38，其余按 21，接近 38px 苹方
const m = (s) => [...s].reduce((w, ch) => w + (/[㐀-鿿（）「」：，。·]/.test(ch) ? 38 : 21), 0);

test('姻缘「下一个感情节点」的括注整段换行，不留孤字', () => {
  const line = '下一个感情节点：2030 庚戌年（天喜临门 · 夫妻宫逢冲）';
  const rows = wrapText(line, 888, m);
  assert.equal(rows.length, 2, rows.join(' | '));
  assert.equal(rows[1], '（天喜临门 · 夫妻宫逢冲）');
  for (const r of rows) assert.ok(m(r) <= 888, r);
});

test('放得下时括注照常跟在同一行', () => {
  assert.deepEqual(wrapText('桃花位 正北（坎）', 888, m), ['桃花位 正北（坎）']);
});

test('超过 12 字的括注仍逐字折行，不会整段出框', () => {
  const long = '甲'.repeat(18) + '（' + '乙'.repeat(20) + '）';
  for (const r of wrapText(long, 888, m)) assert.ok(m(r) <= 888 + 38, r);
});

test('罗盘副标题「0°」在卡片上写成「0 度」', () => {
  assert.equal(tidySub('朝向 0° · 子山 · 正北（坎 ☵）'), '朝向 0 度 · 子山 · 正北（坎）');
  assert.equal(tidySub('坐南朝北 ☲ 离宅'), '坐南朝北 离宅');
  assert.equal(tidySub('朝向 275° · 庚山'), '朝向 275 度 · 庚山');
  assert.equal(tidySub('上签「聚沙成塔」'), '上签「聚沙成塔」');
  assert.equal(tidySub(''), '');
});

test('背景星点不压品牌行日期，也不进白卡', () => {
  // 日期右对齐到 1008、字高 32，中线 y 107；白卡从 y 196 开始
  const dateBox = { x0: 820, x1: CARD_W - 72, y0: 88, y1: 126 };
  for (const [x, y, r] of BG_DOTS(1350).slice(0, 2)) {
    const hitDate = x + r > dateBox.x0 && x - r < dateBox.x1 && y + r > dateBox.y0 && y - r < dateBox.y1;
    assert.ok(!hitDate, `星点 ${x},${y} 压到日期`);
    assert.ok(y + r < 196, `星点 ${x},${y} 进了白卡`);
    assert.ok(x + r <= CARD_W && y - r >= 0, `星点 ${x},${y} 出画布`);
  }
});
