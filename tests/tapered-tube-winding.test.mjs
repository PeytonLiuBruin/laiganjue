// 第 132 轮：taperedTube 的三角形绕向原来和外法线相反，树干、梯杆、灵摆曲臂、红绳看到的都是管子远侧内壁，
// 带树皮的管按绕向重算的法线整根朝里，描边外壳往里长。在 organic.js 统一翻正后，正面与法线都朝外。
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { taperedTube } from '../src/ui/stage/organic.js';

const curvy = [[0, 0, 0], [.07, .35, .02], [-.06, .75, -.02], [.03, 1.15, 0]];

function stats(g, curve) {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  let faceOut = 0, normOut = 0, all = 0;
  for (let i = 0; i < ix.length; i += 3) {
    A.fromBufferAttribute(p, ix[i]); B.fromBufferAttribute(p, ix[i + 1]); C.fromBufferAttribute(p, ix[i + 2]);
    const f = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
    if (f.lengthSq() < 1e-12) continue;
    N.fromBufferAttribute(n, ix[i]); all++;
    if (f.dot(N) > 0) faceOut++;
    // 法线是否背离管轴：顶点减去曲线上最近点（用顶点所在环的参数近似）
    const t = Math.floor(ix[i] / (g.userData.radial + 1)) / g.userData.segments;
    const axis = curve.getPointAt(t);
    if (N.dot(A.clone().sub(axis)) > 0) normOut++;
  }
  return { face: faceOut / all, normal: normOut / all };
}

for (const bark of [0, .22]) {
  test(`taperedTube 正面朝外且法线背离管轴（bark ${bark}）`, () => {
    const radial = 12, segments = 40;
    const g = taperedTube(curvy, (t) => .1 - t * .05, { radial, segments, bark, seed: 46 });
    g.userData = { radial, segments };
    const curve = new THREE.CatmullRomCurve3(curvy.map((q) => new THREE.Vector3(...q)), false, 'centripetal');
    const s = stats(g, curve);
    assert.ok(s.face > .95, 'face ' + s.face);
    assert.ok(s.normal > .95, 'normal ' + s.normal);
  });
}

test('细绳（半径常数、radial 6）同样朝外', () => {
  const pts = [[0, .72, 0], [.12, .7, .1], [.3, .6, .2], [.36, .5, .24]];
  const g = taperedTube(pts, .013, { radial: 6, segments: 20 });
  g.userData = { radial: 6, segments: 20 };
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, 'centripetal');
  const s = stats(g, curve);
  assert.ok(s.face > .95 && s.normal > .95, JSON.stringify(s));
});
