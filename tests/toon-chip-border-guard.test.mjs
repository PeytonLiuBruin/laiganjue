// 第 116 轮：第 49 轮选项行通用规则把未选中 .chip 的边框设成透明（特异度 0,4,0，引入较晚），
// 第 113 轮查到它盖掉了黄历择日胶囊的描边。第 116 轮用计算样式探针扫了 17 个玩法页与结果抽屉，
// 没有别处再被盖掉。这里守住：以后哪条样式给 .chip 加了可见描边，都要先确认没被通用规则盖掉，
// 再把选择器登记进下面的清单。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = path.join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.css') ? [p] : [];
});

// 已确认生效的 .chip 描边规则（选择器 → 为什么不会被通用规则盖掉）
const KNOWN = new Map([
  ['.chip', '基础样式，未选中项本来就该被选项行规则改成无边'],
  ['.chip.active', '选中项，通用规则同样给描边'],
  ['.chips:not(:is(.bf-row2, .bz-row2) .chips) .chip.active', '通用规则本身'],
  ['.m-almanac .chips .chip:is(.al-pick, .al-recent-chip)', '第 113 轮，写在通用规则之后'],
  ['.setting-row .chips .chip.chip:not(.active)', '叠 .chip 提高特异度'],
  ['.setting-row .chips .chip.chip:not(.active):not(:disabled)', '同上'],
  ['.m-zodiac .zd-picker .zd-strip .chip.active', '选中项'],
]);

const visibleBorderRules = () => {
  const out = [];
  for (const f of walk(path.join(root, 'src'))) {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(css))) {
      const sel = m[1].trim().replace(/\s+/g, ' ');
      if (!/\.chip(?![\w-])/.test(sel)) continue;
      const decls = (m[2].match(/border(-color)?\s*:[^;]*/g) || [])
        .filter((d) => !/transparent|none|:\s*0\s*$/.test(d));
      if (decls.length) out.push({ file: path.relative(root, f), sel });
    }
  }
  return out;
};

test('给 .chip 加可见描边的规则都已确认不会被选项行通用规则盖掉', () => {
  const found = visibleBorderRules();
  assert.ok(found.length >= 5, '扫描没找到规则，正则可能失效');
  const unknown = found.filter((r) => !KNOWN.has(r.sel));
  assert.deepEqual(unknown, [], '新的 .chip 描边规则：先用计算样式确认未选中时边框没变透明，再登记进 KNOWN');
});

test('黄历择日修正规则排在通用规则之后', () => {
  const css = readFileSync(path.join(root, 'src/styles/toon-buttons.css'), 'utf8');
  const general = css.indexOf('.chips:not(:is(.bf-row2, .bz-row2) .chips) .chip {');
  const fix = css.indexOf('.m-almanac .chips .chip:is(.al-pick, .al-recent-chip) {');
  assert.ok(general >= 0 && fix > general);
});
