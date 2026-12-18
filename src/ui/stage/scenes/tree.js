// 摇钱树：水中石上一只釉红花盆描金「福」，盘曲的树干撑起几团描边卡通叶团组成的树冠，红绳挂满方孔铜钱。
// 摇动时整棵树弹性摆动、叶子落下、铜钱一枚枚蹦进盆里；揭晓后铜钱泛出淡淡金光（指定发光），金尘升起。
import { THREE, MAT, plinth, textTexture, spring, damp, clamp, ease } from './common.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { taperedTube, coinGeometry, woodTexture, canvasTexture, FONT } from '../organic.js';

// 卡通树冠参数（visual-direction.md 第 3 节）：每簇一只主球（半径 = 叶簇半径 × core）
// 加几只鼓包（× bump，朝 bumps 里的方向推出 × push），光滑球面让三段明暗是大块干净色面，不出碎纹
export const CANOPY = {
  core: .78, bump: .5, push: .52, segments: [24, 16], color: '#4caa3c',
  bumps: [[-.7, .55, .2], [.7, .5, .15], [0, .2, 1], [0, .95, -.1]],
};

/** 卡通叶团几何：每个叶簇 [x, y, z, r] 生成一只主球和几只鼓包，合成一份几何。 */
export function canopyGeometry(clusters, opt = CANOPY) {
  const parts = [], d = new THREE.Vector3();
  for (const [x, y, z, r] of clusters) {
    const core = new THREE.SphereGeometry(r * opt.core, ...opt.segments); core.translate(x, y, z); parts.push(core);
    for (const b of opt.bumps) {
      d.set(...b).normalize().multiplyScalar(r * opt.push);
      const g = new THREE.SphereGeometry(r * opt.bump, ...opt.segments); g.translate(x + d.x, y + d.y, z + d.z); parts.push(g);
    }
  }
  return mergeGeometries(parts);
}

// 第 130 轮：铜钱是这页的「财」，原来半径 .095 在 393 宽下只有约 12pt、12 枚挤在叶团里看不出。
// 放大到半径 .14（约 20pt），减到 8 枚，钱面改平涂亮金加深棕粗描边与粗字，外壳描边也用深棕。
export const COIN = { r: .14, hole: .036, depth: .026, count: 8, drop: .25, string: .17, ink: '#6b3f12', face: '#ffcf4a' };

export function coinFace() {
  return canvasTexture(256, 256, (c, w) => {
    c.fillStyle = COIN.face; c.fillRect(0, 0, w, w);
    // 右下一道硬边月牙暗面，和 2D 器物的两段明暗一致，不用径向渐变
    c.save(); c.beginPath(); c.arc(w / 2, w / 2, w * .44, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#f2a93a'; c.beginPath(); c.arc(w * .62, w * .62, w * .44, 0, Math.PI * 2); c.arc(w * .5, w * .5, w * .4, 0, Math.PI * 2, true); c.fill('evenodd');
    c.restore();
    c.strokeStyle = COIN.ink; c.lineWidth = 18; c.beginPath(); c.arc(w / 2, w / 2, w * .44, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 12; c.strokeRect(w * .36, w * .36, w * .28, w * .28);
    c.fillStyle = COIN.ink; c.font = `900 60px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    [['招', .5, .2], ['进', .5, .8], ['财', .2, .5], ['宝', .8, .5]].forEach(([ch, x, y]) => c.fillText(ch, w * x, w * y));
  });
}

export default {
  camera: { position: [0, .4, 7.5], target: [0, .1, 0], fov: 31 },
  fog: [9, 27],
  pivot: -.97, // 动作弹性的不动点：石台顶面
  waterY: -1.2,
  build(api) {
    const { world, glow } = api;
    world.add(plinth(api, { radius: 1.0, height: .5, seed: 44, top: -.97 }));
    // 花盆
    const potGeo = new THREE.LatheGeometry([[0, 0], [.3, 0], [.38, .05], [.45, .17], [.47, .3], [.44, .38], [.47, .4], [.5, .43], [.47, .45], [.4, .44], [0, .44]].map(([x, y]) => new THREE.Vector2(x, y)), 64);
    const pot = new THREE.Mesh(potGeo, MAT.ceramic('#c4362e')); pot.position.y = -.97; world.add(api.shadows(pot));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.49, .022, 10, 64), MAT.gold()); rim.rotation.x = Math.PI / 2; rim.position.y = -.97 + .43; world.add(rim);
    const band = new THREE.Mesh(new THREE.TorusGeometry(.375, .012, 8, 64), MAT.gold()); band.rotation.x = Math.PI / 2; band.position.y = -.97 + .05; world.add(band);
    const fu = new THREE.Mesh(new THREE.PlaneGeometry(.24, .24), new THREE.MeshStandardMaterial({ map: textTexture('福', { size: 190, color: '#f3c768' }), transparent: true, metalness: .8, roughness: .3 }));
    fu.position.set(0, -.97 + .22, .465); fu.rotation.x = -.08; world.add(fu);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(.43, 40), MAT.matte('#5a3a24')); soil.rotation.x = -Math.PI / 2; soil.position.y = -.97 + .41; soil.receiveShadow = true; world.add(soil);

    // 树：盘曲树干与几根主枝，整体放在可摆动的 group 里
    const tree = new THREE.Group(); tree.position.y = -.56; world.add(tree);
    const bark = woodTexture('#9a6238', 45); bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.repeat.set(2, 3);
    const barkMat = MAT.wood(bark, '#e6c2a2');
    tree.add(new THREE.Mesh(taperedTube([[0, 0, 0], [.07, .35, .02], [-.06, .75, -.02], [.03, 1.15, 0]], (t) => .1 - t * .05, { radial: 14, segments: 40, bark: .22, seed: 46 }), barkMat));
    [[[0, .72, 0], [-.2, .92, .03], [-.36, 1.12, -.06]], [[0, .8, 0], [.2, .98, .02], [.34, 1.14, -.04]], [[.02, 1.1, 0], [.03, 1.28, -.08], [0, 1.4, -.1]], [[0, .9, 0], [-.05, 1.0, .12], [-.14, 1.12, .2]]].forEach((pts, i) => {
      tree.add(new THREE.Mesh(taperedTube(pts, (t) => .045 - t * .025, { radial: 8, segments: 16, bark: .15, seed: 50 + i }), barkMat));
    });
    // 树冠：卡通叶团。每簇一团起伏的胖球（和青云梯的云同一种几何），单面实体材质，
    // 卡通着色给三段明暗和硬高光，toonifyScene 自动加深绿外壳描边，和 2D 树冠两段明暗一致。
    const clusters = [[-.44, 1.08, -.12, .36], [.42, 1.1, -.1, .36], [0, 1.4, -.14, .4], [-.24, .92, .1, .3], [.26, .94, .12, .3], [0, 1.14, .16, .34]];
    const canopy = new THREE.Mesh(canopyGeometry(clusters), new THREE.MeshStandardMaterial({ color: CANOPY.color, roughness: .7, metalness: 0 }));
    canopy.userData.canopy = true;
    tree.add(canopy);
    api.shadows(tree, true, true);

    // 铜钱：正反面有钱文，侧边是金
    const face = coinFace();
    const coinMats = [new THREE.MeshStandardMaterial({ map: face, metalness: .2, roughness: .6, emissive: '#ffcf70', emissiveMap: face, emissiveIntensity: 0 }), new THREE.MeshStandardMaterial({ color: '#f2a93a', metalness: .2, roughness: .6 })];
    coinMats.forEach((m) => { m.userData.outlineColor = COIN.ink; });
    const coinGeo = coinGeometry({ r: COIN.r, hole: COIN.hole, depth: COIN.depth });
    const stringMat = MAT.silk('#cf3a30');
    const stringGeo = new THREE.CylinderGeometry(.009, .009, COIN.string, 6); stringGeo.translate(0, -COIN.string / 2, 0);
    const coins = [];
    for (let i = 0; i < COIN.count; i++) {
      const [cx, cy, cz, cr] = clusters[i % clusters.length];
      const a = i * 2.4 + .4, hang = new THREE.Vector3(cx + Math.cos(a) * cr * .75, cy - cr * .6, cz + .28 + Math.sin(a) * .08);
      const holder = new THREE.Group(); holder.position.copy(hang); tree.add(holder);
      const str = new THREE.Mesh(stringGeo, stringMat); holder.add(str);
      const coin = new THREE.Mesh(coinGeo, coinMats); coin.position.y = -COIN.drop; coin.castShadow = true;
      const falls = i % 3 === 0;
      if (falls) world.add(coin); else holder.add(coin);
      coins.push({ coin, holder, falls, phase: i * 1.3, ground: new THREE.Vector3((i % 5 - 2) * .14, -.97 + .43, .1 + (i % 2) * .1), str });
    }
    glow.add('coins', { materials: [coinMats[0]], color: '#ffcf70', base: 0, peak: .55 });

    api.lilies({ pads: [[1.35, 1.1, .3], [-1.6, 1.4, .26], [1.9, .25, .2]] });
    api.reeds({ spots: [[-2.6, api.water.y, -1.3], [2.7, api.water.y, -1.6]], perSpot: 12, height: 1.1 });
    api.mountains();
    const leaves = api.particles('leaves', { count: 22, box: [7, 3.4, 4], center: [0, .5, .4] });
    const motes = api.particles('motes', { count: 26, box: [3.4, 2.6, 2], center: [0, .2, .2], glow: true });

    const sway = spring(0), sway2 = spring(0);
    let mix = 0, fallT = 0;
    const tmp = new THREE.Vector3();
    const hero = api.gather({ except: coins.filter((c) => c.falls).map((c) => c.coin) });
    return {
      hero,
      onState(prev, next) {
        if (next.active && !prev.active) { sway.v += 1.6; api.wind.blow(1); leaves.burst([0, .6, 0], .8); }
        if (next.revealed && !prev.revealed) motes.burst([0, -.4, .2], 1);
      },
      update(dt, t, st) {
        const since = st.active ? t - (st.since || 0) : 0;
        let force = api.wind.sway(0, 1.2) * .03;
        if (st.active && since < 1.4) force += Math.sin(since * 13) * .09 * (1 - since / 1.4);
        tree.rotation.z = sway.step(force, 22, 3.2, dt);
        tree.rotation.x = sway2.step(Math.sin(t * .9) * .012 * api.wind.strength, 16, 3, dt);
        fallT = st.active ? clamp((since - .25) / 1.2) : st.revealed ? 1 : damp(fallT, 0, 8, dt);
        tree.updateMatrixWorld(true);
        coins.forEach((c, i) => {
          const swing = Math.sin(t * (st.active ? 9 : 1.4) + c.phase) * (st.active ? .35 : .12);
          if (!c.falls) { c.holder.rotation.z = swing - tree.rotation.z; c.coin.rotation.y = Math.sin(t * .8 + c.phase) * .6; return; }
          c.holder.rotation.z = swing;
          const local = clamp(fallT * 1.4 - (i % 4) * .12);
          c.str.visible = local <= 0;
          c.holder.localToWorld(tmp.set(0, -COIN.drop, 0));
          if (local <= 0) { c.coin.position.copy(tmp); c.coin.rotation.set(0, Math.sin(t * .8 + c.phase) * .6, swing); return; }
          c.coin.position.lerpVectors(tmp, c.ground, ease(local));
          c.coin.position.y += Math.sin(local * Math.PI) * .32;
          if (local >= 1) c.coin.rotation.set(-Math.PI / 2 + .35, 0, i);
          else c.coin.rotation.set(local * 9, local * 6, 0);
        });
        mix = damp(mix, st.revealed ? 1 : 0, 2.5, dt);
        glow.set('coins', mix * (.65 + .35 * Math.sin(t * 2.2)));
      },
    };
  },
};
