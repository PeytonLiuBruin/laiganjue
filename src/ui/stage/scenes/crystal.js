// 水晶球：青铜爪座托着一颗透光的玻璃球，球里一团缓慢翻涌的星雾（指定发光）。
// 摩擦充能时星雾变亮、转快，揭晓时雾气散开、球体变清；倒影里能看到球与座。
import { THREE, MAT, plinth, damp, clamp } from './common.js';
import { taperedTube } from '../organic.js';

const NebulaShader = {
  uniforms: { time: { value: 0 }, intensity: { value: .2 }, clear: { value: 0 }, colorA: { value: new THREE.Color('#b9a2ff') }, colorB: { value: new THREE.Color('#7fd3ff') } },
  vertexShader: `varying vec3 vPos; varying vec3 vN; varying vec3 vView;
    void main(){ vPos = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.); vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float time; uniform float intensity; uniform float clear; uniform vec3 colorA; uniform vec3 colorB;
    varying vec3 vPos; varying vec3 vN; varying vec3 vView;
    vec3 hash3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
      float n = mix(mix(mix(hash3(i).x, hash3(i+vec3(1,0,0)).x, f.x), mix(hash3(i+vec3(0,1,0)).x, hash3(i+vec3(1,1,0)).x, f.x), f.y),
                    mix(mix(hash3(i+vec3(0,0,1)).x, hash3(i+vec3(1,0,1)).x, f.x), mix(hash3(i+vec3(0,1,1)).x, hash3(i+vec3(1,1,1)).x, f.x), f.y), f.z); return n; }
    float fbm(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.07; a *= .5; } return s; }
    void main(){
      float core = pow(max(dot(vN, vView), 0.), 1.6);
      vec3 p = vPos * 2.4; float t = time * .35;
      float n = fbm(p + vec3(t, -t * .7, t * .4) + fbm(p * 1.7 - t) * 1.3);
      float wisps = smoothstep(.38, .78, n);
      vec3 col = mix(colorB, colorA, n) * (.3 + wisps * .85);
      float a = core * (.25 + wisps * .75) * intensity * (1. - clear * .9);
      gl_FragColor = vec4(col * a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/**
 * 第 131 轮卡通化参数（visual-direction.md 第 2 节「水晶球」）：
 * 原来球是 0.5 透明的浅紫玻璃、没有描边（透明材质不走 toon.js 的外壳描边），在浅蓝天空前几乎看不见，
 * 托爪是金属度 1 的金色，暗面发橄榄绿。改为：饱和一档的薰衣草紫玻璃、一圈始终朝向镜头的深紫描边环、
 * 左上一块白色硬高光，托爪改哑光亮金配深棕描边（同第 130 轮摇钱树铜钱）。
 */
export const CRYSTAL_TOON = {
  glass: { color: '#cbb6ff', opacity: .62 },
  outline: { color: '#3b2470', width: .045 },
  highlight: { color: '#ffffff', opacity: .92, x: -.27, y: .29, rx: .13, ry: .07, tilt: .6 },
  claw: { color: '#ffc93c', metalness: .2, roughness: .55, outlineColor: '#6b3f12' },
  // 第 134 轮：底座原来是一整条平滑车削曲线，卡通三段明暗在弧面上连成渐变，像一滩紫色软胶，
  // 描边按包围球只算出约 1px，在玄墨皮肤里看不见。改为四段硬边圆柱（底盘、金色腰带、收腰颈、托盘），
  // 平顶面受光成一整块亮色，侧面落在中段，台阶处自然断开，描边加粗到 0.022 的深紫。
  base: {
    tiers: [
      // [底半径, 顶半径, 高, 颜色]，自下而上叠放，总高 0.38（托圈落在石台顶面上方 0.38）
      [.5, .46, .1, '#7b4ae6'],
      [.44, .44, .04, 'gold'],
      [.28, .2, .16, '#8a5cf0'],
      [.24, .32, .08, '#a37bff'],
    ],
    outlineColor: '#2a1458', outlineWidth: .022,
    ringTube: .042,
  },
};

export default {
  camera: { position: [0, .45, 7.0], target: [0, -.1, 0], fov: 30 },
  fog: [9, 26],
  pivot: -.98, // 动作弹性的不动点：石台顶面
  waterY: -1.18,
  build(api) {
    const { world, glow } = api;
    world.add(plinth(api, { radius: .95, height: .48, seed: 81, top: -.98 }));
    // 第 21 轮：底座原来是青铜，卡通化后成了一大块发亮的橙色塑料。改为哑光紫底座配金色粗托爪，和紫色星雾呼应
    // 哑光：漆面硬高光在弧形底座上会连成一条亮带
    const CL = CRYSTAL_TOON.claw, BS = CRYSTAL_TOON.base;
    const gold = new THREE.MeshStandardMaterial({ color: CL.color, metalness: CL.metalness, roughness: CL.roughness });
    gold.userData.outlineColor = CL.outlineColor;
    // 第 134 轮：分段硬边底座（见 CRYSTAL_TOON.base），每段描边加粗、统一深紫
    let y = -.98;
    for (const [r0, r1, h, color] of BS.tiers) {
      const mat = color === 'gold' ? new THREE.MeshStandardMaterial({ color: CL.color, metalness: CL.metalness, roughness: CL.roughness }) : MAT.matte(color);
      mat.userData.outlineColor = BS.outlineColor; mat.userData.outlineWidth = BS.outlineWidth;
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 48), mat);
      tier.position.y = y + h / 2; y += h; world.add(api.shadows(tier));
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.31, BS.ringTube, 12, 64), gold); ring.rotation.x = Math.PI / 2; ring.position.y = -.6; world.add(ring);
    const center = new THREE.Vector3(0, .02, 0), R = .66;
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      const claw = new THREE.Mesh(taperedTube([[c * .28, -.6, s * .28], [c * .48, -.53, s * .48], [c * .62, -.4, s * .62], [c * .68, -.22, s * .68], [c * .64, -.12, s * .64]], (t) => .075 - t * .04, { radial: 10, segments: 24, bark: 0, seed: 90 + i }), gold);
      world.add(api.shadows(claw));
    }
    // 卡通玻璃：半透明浅蓝 + 硬高光 + 边缘光（由 toon.js 统一着色），不用透射（透射在卡通光照下会发黑）
    const glass = new THREE.MeshPhysicalMaterial({ color: CRYSTAL_TOON.glass.color, roughness: .1, metalness: 0, clearcoat: 1, transparent: true, opacity: CRYSTAL_TOON.glass.opacity });
    glass.depthWrite = false;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), glass); ball.position.copy(center); ball.castShadow = true; world.add(ball);
    // 描边环与硬高光：挂在一个每次渲染前转向当前相机的小组里（倒影相机也一样），透明球也有一圈清楚的轮廓
    const face = new THREE.Group(); face.position.copy(center); world.add(face);
    const OL = CRYSTAL_TOON.outline, HL = CRYSTAL_TOON.highlight;
    const ringMat = new THREE.MeshBasicMaterial({ color: OL.color, fog: true, side: THREE.DoubleSide });
    ringMat.userData.outline = true;
    const rim = new THREE.Mesh(new THREE.RingGeometry(R * .985, R + OL.width, 96, 1), ringMat);
    rim.userData.outline = true; rim.renderOrder = 3; rim.raycast = () => {};
    const hiMat = new THREE.MeshBasicMaterial({ color: HL.color, transparent: true, opacity: HL.opacity, depthWrite: false, fog: true });
    hiMat.userData.outline = true;
    const hi = new THREE.Mesh(new THREE.CircleGeometry(1, 32), hiMat);
    hi.scale.set(HL.rx, HL.ry, 1); hi.rotation.z = HL.tilt; hi.position.set(HL.x, HL.y, R * .9); hi.renderOrder = 4; hi.userData.outline = true; hi.raycast = () => {};
    face.add(rim, hi);
    const faceCamera = (r, s, cam) => { face.quaternion.copy(cam.quaternion); face.updateMatrixWorld(true); };
    rim.onBeforeRender = faceCamera; hi.onBeforeRender = faceCamera;
    const nebulaMat = new THREE.ShaderMaterial({ ...NebulaShader, uniforms: THREE.UniformsUtils.clone(NebulaShader.uniforms), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    nebulaMat.userData.glow = true;
    const nebula = new THREE.Mesh(new THREE.SphereGeometry(R * .9, 48, 32), nebulaMat); nebula.position.copy(center); nebula.renderOrder = 2; world.add(nebula);
    const inner = new THREE.PointLight('#b9a2ff', 0, 2.6, 2); inner.position.copy(center); world.add(inner);
    glow.add('ball', { haloAt: center.toArray(), color: '#c7b4ff', size: 2.0 });

    api.lilies({ pads: [[1.4, 1.1, .3], [-1.6, 1.3, .26], [1.9, .2, .2]] });
    api.reeds({ spots: [[-2.6, api.water.y, -1.4], [2.7, api.water.y, -1.8]], perSpot: 12, height: 1.1 });
    api.mountains();
    const motes = api.particles('motes', { count: 26, box: [4, 2.8, 2.4], center: [0, .1, .2], glow: true, colors: ['#cdbfff'] });
    api.particles('dust', { count: 16, box: [6, 3, 3], center: [0, .3, .4] });

    let energy = .2, clearMix = 0, spin = 0;
    const hero = api.gather();
    return {
      hero,
      onState(prev, next) { if (next.revealed && !prev.revealed) motes.burst([0, 0, .3], .9); },
      update(dt, t, s) {
        const p = clamp(s.progress || 0);
        energy = damp(energy, s.revealed ? .25 : .18 + p * .82 + (s.glow ? .2 : 0), 3, dt);
        clearMix = damp(clearMix, s.revealed ? 1 : 0, 1.6, dt);
        spin += dt * (.15 + energy * 1.2);
        const u = nebulaMat.uniforms; u.time.value = spin; u.intensity.value = energy; u.clear.value = clearMix;
        nebula.rotation.y = spin * .3;
        inner.intensity = energy * 2.4 * (1 - clearMix * .6);
        glow.set('ball', Math.max(0, energy - .2) * .6);
      },
    };
  },
};
