// scripts/paywall-shot.sh 的两处保护（第 68 轮）：worktree 里软链接 node_modules 时的 Swift 包路径，以及 Mac 负载过高时不开模拟器
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sh = readFileSync(new URL('../scripts/paywall-shot.sh', import.meta.url), 'utf8');

test('镜像里的 Package.swift 改成 node_modules 的绝对真实路径，项目里的文件不动', () => {
  assert.match(sh, /NM_REAL=\$\(cd node_modules && pwd -P\)/);
  const line = sh.split('\n').find((l) => l.includes('Package.swift') && l.includes('sed'));
  assert.ok(line, '有改 Package.swift 的 sed');
  assert.ok(line.includes('$SRC_MIRROR/'), '只改镜像里的那份');
  // 同一个替换在 JS 里重放一遍：cap sync 在 worktree 里写出的相对路径应变成绝对路径
  const m = line.match(/"s#(.+?)#(.+?)#"/);
  const re = new RegExp(m[1].replace(/\\"/g, '"'));
  const out = '.package(name: "CapacitorApp", path: "../../../../laiganjue/node_modules/@capacitor/app"),'
    .replace(re, m[2].replace(/\\"/g, '"').replace('$NM_REAL', '/Users/x/laiganjue/node_modules'));
  assert.equal(out, '.package(name: "CapacitorApp", path: "/Users/x/laiganjue/node_modules/@capacitor/app"),');
});

test('1 分钟负载高于 MAX_LOAD 时跳过这台模拟器，并以 2 退出', () => {
  assert.match(sh, /MAX_LOAD:-8/);
  assert.match(sh, /vm\.loadavg/);
  assert.match(sh, /continue/);
  assert.match(sh, /SKIPPED:-0\}" = 1 \] && exit 2/);
});

test('每台跑完关掉模拟器，免得两台一起占 CPU', () => {
  assert.match(sh, /simctl shutdown "\$DEV"/);
});
