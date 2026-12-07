// 舞台背景白云卡通化（第 103 轮）：浅色皮肤的两朵云改成描边底 + 淡蓝暗段 + 左上偏的白色亮段，
// 与 2D 青云梯 CLOUD_2D 同色，深色皮肤仍走星点。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLOUD_2D } from '../src/ui/models/fortune.js';

const css = readFileSync(new URL('../src/styles/toon-props.css', import.meta.url), 'utf8');
const rule = css.match(/:root:not\(\[data-theme='ink'\]\):not\(\[data-theme='cinnabar'\]\):not\(\[data-theme='nebula'\]\) \.stage::before \{([^}]*)\}/);

test('浅色皮肤单独一条云朵规则，深色皮肤三套都排除在外', () => {
  assert.ok(rule, '找到浅色皮肤的 .stage::before 规则');
});

test('每朵云三团，按 亮段 → 暗段 → 描边 → 地平线 的顺序叠', () => {
  const layers = rule[1].split(/\),\s*\n/).map((l) => l.trim());
  const kind = (l) => l.includes('--toon-cloud-fill') ? 'fill' : l.includes('--toon-cloud-shade') ? 'shade' : l.includes('--toon-cloud-edge') ? 'edge' : l.includes('--toon-ground-edge') ? 'ground' : '?';
  const seq = layers.map(kind);
  assert.deepEqual(seq, [...Array(6).fill('fill'), ...Array(6).fill('shade'), ...Array(6).fill('edge'), 'ground']);
  assert.doesNotMatch(rule[1], /calc\(/, 'radial-gradient 尺寸里写 calc 会让 Chromium 丢掉整条背景');
  const size = (k) => [...rule[1].matchAll(new RegExp(`ellipse ([\\d.]+)% ([\\d.]+)% at ([\\d.]+)% ([\\d.]+)%, var\\(--toon-cloud-${k}\\)`, 'g'))].map((m) => m.slice(1).map(Number));
  const edge = size('edge'), shade = size('shade');
  assert.equal(edge.length, 6);
  edge.forEach(([rx, ry, x, y], i) => {
    const [Rx, Ry, X, Y] = shade[i];
    assert.deepEqual([x, y], [X, Y], `第 ${i + 1} 团描边与暗段同心`);
    assert.ok(rx - Rx >= .8 && ry - Ry >= 1, `第 ${i + 1} 团描边外扩约 3px`);
  });
});

test('亮段比对应暗段小一圈并往左上偏，右下露出月牙', () => {
  const parse = (k) => [...rule[1].matchAll(new RegExp(`ellipse ([\\d.]+)% ([\\d.]+)% at ([\\d.]+)% ([\\d.]+)%, var\\(--toon-cloud-${k}\\)`, 'g'))].map((m) => m.slice(1).map(Number));
  const lit = parse('fill'), shade = parse('shade');
  assert.equal(lit.length, 6); assert.equal(shade.length, 6);
  lit.forEach(([rx, ry, x, y], i) => {
    const [Rx, Ry, X, Y] = shade[i];
    assert.ok(rx < Rx && ry < Ry, `第 ${i + 1} 团亮段更小`);
    assert.ok(x < X && y < Y, `第 ${i + 1} 团亮段往左上偏`);
    assert.ok(x - rx >= X - Rx && y - ry >= Y - Ry, `第 ${i + 1} 团亮段不越出暗段左上缘`);
  });
});

test('云朵三色与 CLOUD_2D 一致，硬边不留柔化带', () => {
  assert.match(css, new RegExp(`--toon-cloud-fill: ${CLOUD_2D.fill}`));
  assert.match(css, new RegExp(`--toon-cloud-shade: ${CLOUD_2D.shade}`));
  assert.match(css, new RegExp(`--toon-cloud-edge: ${CLOUD_2D.edge}`));
  for (const m of rule[1].matchAll(/var\(--toon-cloud-\w+\) 0 (\d+)%, transparent (\d+)%/g)) assert.ok(Number(m[2]) - Number(m[1]) <= 2);
});
