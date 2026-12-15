// 氛围：随皮肤变化的天空与雾、风场、随风飘的粒子（花瓣 / 落叶 / 金尘 / 微尘）、
// 岸边芦苇、浮萍荷叶、远山，以及只挂在指定材质上的柔光晕。
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, noise, petalGeometry, softDot, toonMountain, TOON_MOUNTAIN } from './organic.js';

/** 每套皮肤的天空、雾、水色与光照强度。 */
export const ATMOSPHERES = {
  // 浅色皮肤：晴天手游风（天蓝、碧水、暖白主光），参数见 docs/claude-plan/visual-direction.md
  paper:    { zenith: '#5ab8ff', horizon: '#b4e3ff', water: '#4cc3d9', deep: '#2789b8', sun: '#fff1d6', skyGlow: '#fff6c8', key: 1.5, hemi: 1.05, hemiSky: '#e8f6ff', hemiGround: '#ffd9a0', rimLight: .6, rim: '#fff4d6', env: .15, exposure: 1.05, stars: 0, dark: false, fogScale: 1.6 },
  celadon:  { zenith: '#4cc7ad', horizon: '#bff0dd', water: '#45c9b0', deep: '#1f8f86', sun: '#fff4d8', skyGlow: '#fffbe0', key: 1.5, hemi: 1.05, hemiSky: '#ecfff6', hemiGround: '#ffe0a8', rimLight: .6, rim: '#fff8e0', env: .15, exposure: 1.05, stars: 0, dark: false, fogScale: 1.6 },
  // 深色皮肤：饱和的夜空紫蓝，星点保留
  ink:      { zenith: '#120d33', horizon: '#3f3380', water: '#3b3f8f', deep: '#151338', sun: '#ffe2a8', skyGlow: '#8a7cff', key: 1.9, hemi: .85, hemiSky: '#8fa0ff', hemiGround: '#3a2a5e', rimLight: 1.0, rim: '#b9a8ff', env: .15, exposure: 1.1, stars: 1, dark: true, fogScale: 1.4 },
  cinnabar: { zenith: '#2a0b1e', horizon: '#7a2f3a', water: '#6a2f45', deep: '#24101c', sun: '#ffc48a', skyGlow: '#ff7a5a', key: 1.9, hemi: .85, hemiSky: '#ffa08a', hemiGround: '#4a1f30', rimLight: 1.0, rim: '#ffb4a0', env: .15, exposure: 1.1, stars: .6, dark: true, fogScale: 1.4 },
  nebula:   { zenith: '#0d0b33', horizon: '#4b3a9c', water: '#4a46a8', deep: '#14123d', sun: '#e6dcff', skyGlow: '#9b7cff', key: 1.8, hemi: .85, hemiSky: '#a49cff', hemiGround: '#2e2560', rimLight: 1.0, rim: '#c4b4ff', env: .15, exposure: 1.1, stars: 1, dark: true, fogScale: 1.4 },
};
export function atmosphereFor(theme) { return ATMOSPHERES[theme] || ATMOSPHERES.paper; }

/** 天空穹顶：天顶到地平线的渐变、太阳方向的柔光，深色皮肤带闪烁星点。 */
export function createSky(atm) {
  const uniforms = {
    zenith: { value: new THREE.Color(atm.zenith) }, horizon: { value: new THREE.Color(atm.horizon) },
    sunDir: { value: new THREE.Vector3(-.5, .35, -.8).normalize() }, sunColor: { value: new THREE.Color(atm.skyGlow || atm.sun) },
    stars: { value: atm.stars }, time: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 zenith; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunColor; uniform float stars; uniform float time;
      varying vec3 vDir;
      float hash(vec3 p){ p = fract(p*vec3(443.897,441.423,437.195)); p += dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(horizon, zenith, smoothstep(-.02, .55, h));
        float s = max(dot(d, sunDir), 0.);
        col += sunColor * (pow(s, 6.) * .12 + pow(s, 48.) * .25);
        if (stars > 0.) {
          vec3 cell = floor(d * 260.);
          float st = step(.9965, hash(cell));
          float tw = .55 + .45 * sin(time * 2.3 + hash(cell + 3.1) * 40.);
          col += vec3(1., .96, .88) * st * tw * stars * smoothstep(.04, .35, h) * .9;
        }
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(48, 32, 16), mat);
  mesh.renderOrder = -10; mesh.frustumCulled = false;
  return { mesh, update(t) { uniforms.time.value = t; } };
}

/** 风：基础风向缓慢摆动，叠加阵风。strength 约 0.2–1。 */
export function createWind(seed = 11) {
  const nz = noise(seed), dir = new THREE.Vector2(1, 0);
  const api = { dir, strength: .4, gust: 0, time: 0, push: 0,
    update(t, dt) {
      api.time = t;
      const a = -.25 + nz.n3(t * .05, 0, 0) * .6;
      dir.set(Math.cos(a), Math.sin(a));
      api.gust = Math.max(0, nz.n3(t * .35, 4, 0)) * .9;
      api.push = Math.max(0, api.push - dt * .8);
      api.strength = .3 + api.gust * .7 + api.push;
    },
    /** 动作触发时来一阵风（摇树、甩结）。 */
    blow(amount = .8) { api.push = Math.min(1.6, api.push + amount); },
    sway(phase = 0, speed = 1.3) { return Math.sin(api.time * speed + phase) * .5 * api.strength + api.gust * .35; },
  };
  return api;
}

/**
 * 飘浮粒子。kind：petals 花瓣、leaves 落叶（实体小片，随风翻转）；motes 金尘、dust 微尘（发光点）。
 * 粒子在一个盒子范围内循环，被风推着走，越出范围就从上风处重新出现。
 */
export function createParticles(kind, { count = 40, box = [6, 3.6, 4], center = [0, .4, 0], seed = 21, colors = null, glow = false } = {}) {
  const r = rng(seed), [bx, by, bz] = box;
  const items = Array.from({ length: count }, () => ({
    p: new THREE.Vector3(center[0] + (r() - .5) * bx, center[1] + (r() - .5) * by, center[2] + (r() - .5) * bz),
    v: new THREE.Vector3(), spin: new THREE.Vector3(r() * 6, r() * 6, r() * 6), rate: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1),
    fall: .05 + r() * .12, phase: r() * 10, size: .6 + r() * .7, burst: 0,
  }));
  const solid = kind === 'petals' || kind === 'leaves';
  let object, update;
  if (solid) {
    // 落叶：圆胖小叶（压扁的椭球）配深绿描边，和卡通树冠、厚描边石台一套；花瓣照旧
    const leaf = kind === 'leaves';
    const geo = leaf ? chubbyLeafGeometry() : petalGeometry({ length: .065, width: .05 });
    const mat = new THREE.MeshStandardMaterial({ side: leaf ? THREE.FrontSide : THREE.DoubleSide, roughness: .55, metalness: 0 });
    object = new THREE.InstancedMesh(geo, mat, count);
    object.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (leaf) { mat.userData.noOutline = true; object.add(toonHull(object, geo, TOON_LEAF.outline, TOON_LEAF.outlineWidth)); }
    const palette = (colors || (kind === 'petals' ? ['#ffc4cf', '#ff9fb2', '#fff0f2', '#ffb3c1'] : TOON_LEAF.colors)).map(c => new THREE.Color(c));
    items.forEach((it, i) => object.setColorAt(i, palette[i % palette.length]));
    object.castShadow = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
    update = (dt, t, wind) => {
      items.forEach((it, i) => {
        const w = wind.strength;
        it.v.x += ((wind.dir.x * (.35 + w * .9)) - it.v.x) * Math.min(1, dt * 1.5);
        it.v.z += ((wind.dir.y * (.25 + w * .5)) - it.v.z) * Math.min(1, dt * 1.5);
        it.v.y = -it.fall + Math.sin(t * 1.7 + it.phase) * .08 + it.burst;
        it.burst = Math.max(0, it.burst - dt * 1.2);
        it.p.addScaledVector(it.v, dt);
        it.spin.addScaledVector(it.rate, dt * (1.2 + w * 2));
        wrap(it);
        e.set(it.spin.x, it.spin.y, it.spin.z); q.setFromEuler(e); s.setScalar(it.size);
        m.compose(it.p, q, s); object.setMatrixAt(i, m);
      });
      object.instanceMatrix.needsUpdate = true;
    };
  } else {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(count * 3), sizes = new Float32Array(count), phases = new Float32Array(count);
    items.forEach((it, i) => { sizes[i] = it.size; phases[i] = it.phase; });
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
    const tint = new THREE.Color(colors?.[0] || (kind === 'motes' ? '#ffd27a' : '#ffffff'));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: softDot(64, .1) }, color: { value: tint }, time: { value: 0 }, scale: { value: 60 }, intensity: { value: kind === 'motes' ? 1.6 : .55 } }]),
      vertexShader: `attribute float size; attribute float phase; uniform float time; uniform float scale; varying float vTw;
        #include <fog_pars_vertex>
        void main(){ vec4 mvPosition = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mvPosition; vTw = .55 + .45 * sin(time * 2.2 + phase * 6.);
          gl_PointSize = size * scale / -mvPosition.z;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 color; uniform float intensity; varying float vTw;
        #include <fog_pars_fragment>
        void main(){ vec4 tex = texture2D(map, gl_PointCoord); gl_FragColor = vec4(color * intensity, tex.a * vTw);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    if (glow) mat.userData.glow = true;
    object = new THREE.Points(geo, mat);
    object.frustumCulled = false;
    update = (dt, t, wind) => {
      mat.uniforms.time.value = t;
      items.forEach((it, i) => {
        it.v.x += ((wind.dir.x * (.12 + wind.strength * .35)) - it.v.x) * Math.min(1, dt);
        it.v.z += ((wind.dir.y * (.08 + wind.strength * .2)) - it.v.z) * Math.min(1, dt);
        it.v.y = Math.sin(t * .6 + it.phase) * .05 + (kind === 'motes' ? .03 : -.01) + it.burst;
        it.burst = Math.max(0, it.burst - dt * 1.5);
        it.p.addScaledVector(it.v, dt);
        wrap(it);
        pos[i * 3] = it.p.x; pos[i * 3 + 1] = it.p.y; pos[i * 3 + 2] = it.p.z;
      });
      geo.attributes.position.needsUpdate = true;
    };
  }
  function wrap(it) {
    const hx = bx / 2, hy = by / 2, hz = bz / 2;
    if (it.p.x > center[0] + hx) it.p.x -= bx; if (it.p.x < center[0] - hx) it.p.x += bx;
    if (it.p.z > center[2] + hz) it.p.z -= bz; if (it.p.z < center[2] - hz) it.p.z += bz;
    if (it.p.y < center[1] - hy) { it.p.y += by; it.p.x = center[0] - hx + r() * bx * .4; }
    if (it.p.y > center[1] + hy) it.p.y -= by;
  }
  return {
    object, kind, count,
    update,
    /** 从某点向外迸散（开箱、落印、摇树时用）。 */
    burst(at, power = 1) {
      items.forEach((it, i) => {
        if (i % 2) return;
        it.p.set(at[0] + (r() - .5) * .5, at[1] + r() * .3, at[2] + (r() - .5) * .4);
        it.v.set((r() - .5) * 1.4 * power, 0, (r() - .5) * .8 * power);
        it.burst = (.4 + r() * .8) * power;
      });
    },
    setVisible(v) { object.visible = v; },
  };
}

/**
 * 卡通落叶与芦苇的参数（第 105 轮）：原来是写实尖叶片和几十根细草条，没有描边，
 * 和卡通叶团、厚描边石台不是一套。改成圆胖小叶、每丛几根粗胖草叶，都带深绿描边。
 */
export const TOON_LEAF = { size: [.055, .02, .07], colors: ['#7ccf4a', '#b4d43c', '#f2b13a', '#5db544'], outline: '#2c4f1c', outlineWidth: .012 };
export const TOON_REED = { perSpot: 5, bottom: .1, top: .03, flat: .55, color: '#6cbf45', outline: '#2c4f1c', outlineWidth: .016 };

/** 圆胖小叶：压扁的椭球，一头略尖。 */
export function chubbyLeafGeometry([w, h, l] = TOON_LEAF.size) {
  const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    p.setXYZ(i, p.getX(i) * w * (1 - Math.max(0, z) * .35), p.getY(i) * h, z * l);
  }
  g.computeVertexNormals();
  return g;
}

/** 粗胖草叶：扁圆锥，底宽顶尖，原点在根部。 */
export function chubbyBladeGeometry({ bottom = TOON_REED.bottom, top = TOON_REED.top, flat = TOON_REED.flat } = {}) {
  const g = new THREE.CylinderGeometry(top, bottom, 1, 10, 8);
  g.translate(0, .5, 0); g.scale(1, 1, flat);
  g.computeVertexNormals();
  return g;
}

/**
 * 实例化物体的描边外壳：共用本体的实例矩阵，背面朝外沿法线外推。
 * vertex 是附加在 begin_vertex 之后的同一段形变（芦苇随风弯），保证外壳跟着本体动。
 */
function toonHull(mesh, geo, color, width, vertex = '', uniforms = {}) {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true });
  mat.userData.outline = true;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = (vertex ? 'uniform float time; uniform float wind;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += normalize(normal) * ${width.toFixed(4)};${vertex}`);
  };
  mat.customProgramCacheKey = () => 'toonHull' + (vertex ? 'Bend' : '') + width;
  const hull = new THREE.InstancedMesh(geo, mat, mesh.instanceMatrix.count);
  hull.instanceMatrix = mesh.instanceMatrix;
  hull.frustumCulled = false; hull.castShadow = false; hull.receiveShadow = false;
  hull.userData.outline = true; hull.raycast = () => {};
  return hull;
}

const REED_BEND = `
      float ph = instanceMatrix[3].x * 2.1 + instanceMatrix[3].z * 1.3;
      float bend = position.y * position.y;
      transformed.x += bend * (wind * .22 + sin(time * 1.6 + ph) * .05 * (.5 + wind));
      transformed.z += bend * sin(time * 1.1 + ph * 1.7) * .03;`;

/** 芦苇：每丛几根粗胖草叶配深绿描边，顶点着色器里随风弯曲，越靠上弯得越多。 */
export function createReeds({ spots = [[-2.2, -1.25, -.6]], perSpot = TOON_REED.perSpot, seed = 31, height = 1.1, color = TOON_REED.color } = {}) {
  const r = rng(seed);
  const per = Math.min(perSpot, TOON_REED.perSpot);
  const blade = chubbyBladeGeometry();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .8 });
  mat.userData.noOutline = true;
  const uniforms = { time: { value: 0 }, wind: { value: .4 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'uniform float time; uniform float wind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + REED_BEND);
  };
  mat.customProgramCacheKey = () => 'reedBend';
  const n = spots.length * per;
  const mesh = new THREE.InstancedMesh(blade, mat, n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  let k = 0;
  for (const [x, y, z] of spots) for (let i = 0; i < per; i++) {
    // 一丛里中间高、两边矮，向外张开，像卡通草丛
    const side = per > 1 ? i / (per - 1) - .5 : 0;
    e.set((r() - .5) * .2, r() * Math.PI, side * .7 + (r() - .5) * .15); q.setFromEuler(e);
    const tall = height * (1 - Math.abs(side) * .7) * (.8 + r() * .25);
    s.set(1, tall, 1);
    m.compose(new THREE.Vector3(x + side * .3 + (r() - .5) * .08, y - .02, z + (r() - .5) * .12), q, s); mesh.setMatrixAt(k++, m);
  }
  mesh.castShadow = false; mesh.userData.noOutline = true;
  mesh.add(toonHull(mesh, blade, TOON_REED.outline, TOON_REED.outlineWidth, REED_BEND, uniforms));
  return { object: mesh, update(t, wind) { uniforms.time.value = t; uniforms.wind.value = wind.strength; } };
}

/**
 * 卡通荷叶参数（第 111 轮）：原来是双面薄圆片、暗橄榄绿、没有描边，远看像一张纸。
 * 改成带缺口的厚圆片：顶面亮草绿、侧面深一档，外圈深绿描边，和芦苇、落叶同一套。
 */
export const TOON_LILY = { top: '#66b843', side: '#3f8a2c', outline: '#2c4f1c', outlineWidth: .014, depth: .12, notch: .3, curl: .1 };

/** 厚荷叶：一张带 V 形缺口的圆饼，向上挤出成厚片，边缘微翘。半径 1，原点在中心、底面略低于水面。 */
export function lilyPadGeometry({ depth = TOON_LILY.depth, notch = TOON_LILY.notch, curl = TOON_LILY.curl } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, 1, notch, Math.PI * 2 - notch, false);
  shape.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 40, bevelEnabled: true, bevelThickness: .04, bevelSize: .05, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2); g.translate(0, -depth * .45, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = Math.min(1, Math.hypot(p.getX(i), p.getZ(i))); p.setY(i, p.getY(i) + d ** 4 * curl); }
  g.computeVertexNormals();
  return g;
}

/** 单个网格的描边外壳：按位置合并顶点后重算法线，挤出硬边处描边不裂开。width 是世界单位。 */
function solidHull(geo, color, width, scale) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', geo.attributes.position.clone());
  if (geo.index) g.setIndex(geo.index.clone());
  const merged = mergeVertices(g, 1e-4); g.dispose(); merged.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true });
  mat.userData.outline = true;
  const u = { hullWidth: { value: width / scale } };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.hullWidth = u.hullWidth;
    sh.vertexShader = 'uniform float hullWidth;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\ttransformed += normalize(normal) * hullWidth;');
  };
  mat.customProgramCacheKey = () => 'solidHull';
  const hull = new THREE.Mesh(merged, mat);
  hull.userData.outline = true; hull.castShadow = false; hull.receiveShadow = false; hull.raycast = () => {};
  return hull;
}

/**
 * 卡通荷花参数（第 112 轮）：原来是两圈双面薄花瓣、浅粉、无描边，393 宽下只有几个像素。
 * 改成两圈胖水滴花瓣（有厚度），饱和粉色、深玫红描边，黄色花心带描边，整朵约荷叶一半宽。
 */
export const TOON_LOTUS = { petal: '#ff8fb1', outline: '#9c2f5a', outlineWidth: .012, length: .26, width: .1, thick: .045, rings: [[6, .8, 1], [5, .25, .8]], heart: .06 };

/** 胖水滴花瓣：压扁的椭球，根部在原点、尖端朝 +Y 收窄，向 +Z 微微外翻。 */
function chubbyPetalGeometry({ length = TOON_LOTUS.length, width = TOON_LOTUS.width, thick = TOON_LOTUS.thick } = {}) {
  const g = new THREE.SphereGeometry(1, 14, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 1) / 2; // 0 根部 … 1 尖端
    const taper = 1 - .55 * t * t;
    p.setXYZ(i, p.getX(i) * width * taper, t * length, p.getZ(i) * thick * taper + t * t * length * .18);
  }
  g.computeVertexNormals();
  return g;
}

/** 整朵荷花合成一个网格（一次绘制），外圈张开、内圈收拢。 */
export function lotusGeometry() {
  const parts = [], m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), s = new THREE.Vector3();
  TOON_LOTUS.rings.forEach(([count, tilt, scale], ring) => {
    for (let i = 0; i < count; i++) {
      e.set(tilt, i / count * Math.PI * 2 + ring * .5, 0); q.setFromEuler(e); s.setScalar(scale);
      parts.push(chubbyPetalGeometry().applyMatrix4(m.compose(new THREE.Vector3(), q, s)));
    }
  });
  const g = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  parts.forEach((p) => p.dispose());
  return g;
}

/** 荷叶：带缺口的厚圆叶，顶面亮绿、侧面深绿、深绿描边，在水面轻轻起伏。 */
export function createLilyPads({ pads = [[1.6, .6, .32]], seed = 41, color = TOON_LILY.top, flower = true } = {}) {
  const r = rng(seed), group = new THREE.Group(), items = [];
  const top = new THREE.MeshStandardMaterial({ color, roughness: .7 });
  const side = new THREE.MeshStandardMaterial({ color: TOON_LILY.side, roughness: .8 });
  top.userData.noOutline = side.userData.noOutline = true;
  const geo = lilyPadGeometry();
  for (const [x, z, size] of pads) {
    const pad = new THREE.Mesh(geo, [top, side]); pad.scale.setScalar(size); pad.position.set(x, 0, z); pad.rotation.y = r() * 6.28;
    pad.userData.noOutline = true;
    pad.add(solidHull(geo, TOON_LILY.outline, TOON_LILY.outlineWidth, size));
    group.add(pad); items.push({ mesh: pad, phase: r() * 6 });
  }
  if (flower) {
    const lotus = new THREE.Group();
    const petals = new THREE.Mesh(lotusGeometry(), new THREE.MeshStandardMaterial({ color: TOON_LOTUS.petal, roughness: .6 }));
    petals.userData.noOutline = true;
    petals.add(solidHull(petals.geometry, TOON_LOTUS.outline, TOON_LOTUS.outlineWidth, 1));
    const heartGeo = new THREE.SphereGeometry(TOON_LOTUS.heart, 14, 10);
    const heart = new THREE.Mesh(heartGeo, new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: .6 }));
    heart.position.y = TOON_LOTUS.heart * .9; heart.userData.noOutline = true;
    heart.add(solidHull(heartGeo, '#9a5a12', TOON_LOTUS.outlineWidth, 1));
    lotus.add(petals, heart);
    const [x, z] = pads[0]; lotus.position.set(x - .05, .05, z + .02);
    group.add(lotus); items.push({ mesh: lotus, phase: 1.3 });
  }
  return { object: group, update(t) { for (const it of items) { it.mesh.position.y = Math.sin(t * .9 + it.phase) * .006 + (it.mesh.isGroup ? .05 : 0); it.mesh.rotation.z = Math.sin(t * .7 + it.phase) * .02; } } };
}

/**
 * 远山：雾里两排卡通山形，给画面纵深（visual-direction.md 第 2 节「远山」）。
 * 后排偏天蓝、前排薄荷绿，平面着色切面 + 浅色峰帽，深色皮肤乘一层夜色。
 */
export const MOUNTAIN_ROWS = [
  // [x, z, 宽, 高, 是否后排]
  [-13, -27, 7, 4.6, true], [-1, -30, 9, 5.4, true], [12, -28, 8, 4.8, true],
  [-8, -21, 5.5, 3.2, false], [3, -23, 6, 3.6, false], [15, -22, 6, 3.0, false],
];
export const MOUNTAIN_NIGHT = '#6a64b4';
export function createMountains(atm, seed = 51) {
  const group = new THREE.Group();
  const back = { ...TOON_MOUNTAIN, body: '#9fd2e8', foot: '#86bfdc', cap: '#f4fbff' };
  const mats = [];
  MOUNTAIN_ROWS.forEach(([x, z, w, h, far], i) => {
    const g = toonMountain({ seed: seed + i * 7, palette: far ? back : TOON_MOUNTAIN, shoulder: i % 3 !== 1 });
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#ffffff', roughness: 1, metalness: 0, flatShading: true });
    mats.push(mat);
    const m = new THREE.Mesh(g, mat); m.scale.set(w, h, w * .45); m.position.set(x, -1.6, z);
    m.userData.ground = true;
    group.add(m);
  });
  const tint = (a) => mats.forEach((m) => m.color.set(a?.dark ? MOUNTAIN_NIGHT : '#ffffff'));
  group.userData.tint = tint; tint(atm);
  return { object: group };
}

/**
 * 指定发光：只给传入的物体挂一个加色光晕精灵，并调它材质的 emissiveIntensity。
 * 场景里只有登记过的材质会发光，其余一律不自发光。
 */
export function createGlowRegistry(parent = null) {
  const tex = softDot(128, 0);
  const entries = new Map();
  return {
    texture: tex,
    add(key, { object = null, materials = [], color = '#ffd27a', size = .6, base = 0, peak = 1.6, haloAt = null } = {}) {
      let sprite = null;
      if (object || haloAt) {
        sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: true }));
        sprite.scale.setScalar(size); sprite.material.userData.glow = true;
        if (haloAt) sprite.position.set(...haloAt);
        (object || parent)?.add(sprite);
      }
      for (const m of materials) { m.userData.glow = true; if (!m.emissive) continue; m.emissive.set(color); m.emissiveIntensity = base; }
      const e = { sprite, materials, base, peak, value: 0, size };
      entries.set(key, e);
      return e;
    },
    /** v 为 0–1：0 时只保留 base，1 时达到 peak。 */
    set(key, v) {
      const e = entries.get(key); if (!e) return; e.value = v;
      for (const m of e.materials) if (m.emissive) m.emissiveIntensity = e.base + (e.peak - e.base) * v;
      if (e.sprite) { e.sprite.material.opacity = Math.min(1, v) * .5; e.sprite.visible = v > .01; }
    },
    get(key) { return entries.get(key)?.value || 0; },
    keys() { return [...entries.keys()]; },
  };
}
