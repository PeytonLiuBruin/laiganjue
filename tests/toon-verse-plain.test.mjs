// 白话诗句框改圆体、分数带单位、六爻「象曰」标签改描边胶囊（第 91 轮）
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (p) => readFile(new URL('../' + p, import.meta.url), 'utf8');
const css = await read('src/styles/toon-reading.css');
const part = css.slice(css.indexOf('第 91 轮'));
const rule = (sel) => {
  const i = part.indexOf(sel + ' {');
  assert.ok(i >= 0, `缺少 ${sel}`);
  return part.slice(part.indexOf('{', i) + 1, part.indexOf('}', i));
};

test('resultCard 支持 versePlain，给诗句框加 .plain', async () => {
  const kit = await read('src/ui/kit.js');
  assert.match(kit, /versePlain = false/);
  assert.match(kit, /class: \['result-verse', versePlain && 'plain'\]/);
});

test('姻缘、财运、事业的流年诗句框标成白话', async () => {
  for (const m of ['yinyuan', 'caiyun', 'shiye']) {
    const v = await read(`src/modules/${m}/view.js`);
    assert.match(v, /年\\n\$\{[^}]+\}` : '[^']+',\n\s*versePlain: true,/, `${m} 流年诗句框没有 versePlain`);
  }
});

test('白话诗句框圆体 800 深墨', () => {
  const r = rule('.result .result-verse.plain');
  assert.match(r, /font-family:\s*var\(--font-round/);
  assert.match(r, /font-weight:\s*800/);
  assert.match(r, /color:\s*var\(--text\)/);
});

test('星级后的分数带「分」，姻缘不再是孤立数字', async () => {
  const yy = await read('src/modules/yinyuan/view.js');
  assert.match(yy, /\$\{p\.daily\.index\} 分 · \$\{p\.daily\.title\}/);
  for (const m of ['caiyun', 'shiye']) {
    assert.match(await read(`src/modules/${m}/view.js`), /\$\{t\.index\} 分 · /);
  }
});

test('六爻「象曰」标签是 2px 描边加厚边的胶囊', () => {
  const r = rule('.m-liuyao .result .ly-xiang .ly-xiang-k');
  assert.match(r, /border:\s*2px solid/);
  assert.match(r, /box-shadow:\s*0 2px 0/);
});

test('财运、事业的建议段不再单独用宋体', () => {
  const r = rule('.result :is(.cy-advice, .sy-advice)');
  assert.match(r, /font-family:\s*var\(--font-sans\)/);
});
