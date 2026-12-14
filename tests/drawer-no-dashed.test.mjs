// 第 109 轮：御神签十二项目与六爻「象曰」在抽屉里已是描边厚边卡，早期留下的 2px 虚线上边框是死代码，删掉后不许再出现。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const css = await readFile(new URL('../src/styles/toon-reading.css', import.meta.url), 'utf8');

test('toon-reading.css 不再给象曰和御神签分项加虚线', () => {
  assert.doesNotMatch(css, /\.m-liuyao \.ly-xiang \{[^}]*dashed/);
  assert.doesNotMatch(css, /\.m-omikuji \.ok-item \{[^}]*dashed/);
});

test('象曰与御神签分项仍是 2px 实线描边加 3px 厚边的卡', () => {
  assert.match(css, /\.m-liuyao \.result \.ly-xiang,[^{]*\{[^}]*border: 2px solid var\(--line-strong\)[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
  assert.match(css, /\.m-omikuji \.ok-item \{[^}]*border: 2px solid var\(--line-strong\)[^}]*box-shadow: 0 3px 0 var\(--edge-color\)/);
});

test('象曰卡均衡末行，不留「事。」这样的单字末行', () => {
  assert.match(css, /\.m-liuyao \.result \.ly-xiang \{[^}]*text-wrap: pretty/);
});
