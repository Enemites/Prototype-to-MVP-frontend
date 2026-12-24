// PLATFORM · Spatial: the living miniature.
//
// createWorld builds one scene from a pack and keeps it alive. React tells it
// what is true (owners, teams, ways, marks); it decides how that moves. It also
// answers where a point of the land is on the screen, so labels and buttons can
// be ordinary page elements that stand on the land.

import * as THREE from 'three';
import { buildGround } from './ground';
import { buildBridges, buildPeaks, buildTrees } from './props';
import { BUILD, PIECE, modelOf, pieceOf } from './models';
import { GROW } from './field';

const SOIL = { player: '#3d97ff', enemy: '#ff4a36', npc: '#a874ff' }; // the same colours, lit, for the ground
export const SIDES = { player: '#2f7df0', enemy: '#e8442a', npc: '#9a62e8', free: '#efe4cb' };
const SIDE_ID = { player: 1, enemy: 2, npc: 3 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t) => 1 - (1 - t) ** 3;
const spring = (t) => (t >= 1 ? 1 : 1 + 2 ** (-9 * t) * Math.sin((t * 9 - 0.75) * 2.1) * -1);

let shared = null; // models are the same for every pack
const models = () => {
  shared ??= { build: {}, piece: {} };
  return shared;
};
const buildOf = (id) => (models().build[id] ??= BUILD[id]());
const pieceGeo = (id) => (models().piece[id] ??= PIECE[id]());

export function createWorld({ canvas, field: f, pack, calm = false }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  gl.shadowMap.autoUpdate = false;
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1.06;
  const scene = new THREE.Scene();
  const sky = new THREE.Color('#bfe6ee');
  scene.background = sky.clone();
  const uTime = { value: 0 };

  // ── light: a warm sun from the upper left, cool light from the sky ──────
  const sun = new THREE.DirectionalLight('#fff0d0', 2.7);
  const hemi = new THREE.HemisphereLight('#d6ecff', '#a89468', 1.75);
  const mid = V(f.W / 2, 0, f.H / 2);
  const span = Math.hypot(f.W, f.H) / 2;
  sun.position.copy(mid).add(V(-0.66, 0.86, 0.34).multiplyScalar(1500));
  sun.target.position.copy(mid);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 200, far: 2900 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.2;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target, hemi);

  // ── land ────────────────────────────────────────────────────────────────
  const ground = buildGround(f, uTime);
  scene.add(ground.sea, ground.land, buildPeaks(f), buildTrees(f, uTime), buildBridges(f));
  const uMark = [];

  // ── materials the miniatures share ──────────────────────────────────────
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glass = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffc766', emissiveIntensity: 0 });
  const paint = Object.fromEntries(Object.entries(SIDES).map(([k, v]) => [k, new THREE.MeshLambertMaterial({ vertexColors: true, color: v })]));
  const blob = new THREE.MeshBasicMaterial({ color: '#1c2410', transparent: true, opacity: 0.3, depthWrite: false });
  const blobGeo = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);

  const flagGeo = new THREE.PlaneGeometry(26, 15, 8, 1).translate(13, 0, 0);
  const wave = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(position.x*.34 - uTime*5.)*position.x*.11; transformed.y += sin(position.x*.25 - uTime*4.)*position.x*.03;');
    };
    return mat;
  };
  const cloth = Object.fromEntries(Object.entries(SIDES).map(([k, v]) => [k, wave(new THREE.MeshLambertMaterial({ color: v, side: THREE.DoubleSide, emissive: v, emissiveIntensity: 0.18 }))]));

  // ── places ──────────────────────────────────────────────────────────────
  const plate = new THREE.CylinderGeometry(1, 1.1, 5, 40).translate(0, 0.6, 0);
  const plateMat = new THREE.MeshLambertMaterial({ color: '#d8bf8f' });
  plateMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }').replace(
      '#include <color_fragment>',
      `float r = length(vQ.xz); float a = atan(vQ.z, vQ.x);
      float ring = floor(r*7.); float n = floor(6.283*(ring+.6)*1.25); vec2 st = vec2(fract(a/6.283*n + ring*.37), fract(r*7.));
      float gap = smoothstep(.0,.09,st.x)*smoothstep(1.,.91,st.x)*smoothstep(.0,.13,st.y)*smoothstep(1.,.87,st.y);
      float t = h2(vec2(ring, floor(a/6.283*n + ring*.37)));
      diffuseColor.rgb *= mix(.66, .9+.26*t, gap);`
    );
  };
  const ringGeo = new THREE.RingGeometry(0.62, 1.5, 64, 1).rotateX(-Math.PI / 2);
  const ringMat = () =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime, uMode: { value: 0 }, uProg: { value: 0 }, uCol: { value: new THREE.Color(SIDES.free) }, uHot: { value: new THREE.Color(SIDES.player) }, uIn: { value: 0 } },
      vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
varying vec2 vQ; uniform float uTime, uMode, uProg, uIn; uniform vec3 uCol, uHot;
void main(){
  float r = length(vQ); float a = atan(vQ.x, -vQ.y)/6.28318 + .5;
  float edge = smoothstep(.98,1.,r)*(1.-smoothstep(1.07,1.09,r));
  vec4 c = vec4(uCol, edge);
  if (uMode > .5 && uMode < 1.5) { // a choice: marching dashes and a soft halo
    float dash = smoothstep(.3,.34,abs(fract(a*18. - uTime*.55)-.5)*2.*.8+.1);
    float band = smoothstep(1.1,1.13,r)*(1.-smoothstep(1.24,1.27,r));
    c = mix(c, vec4(vec3(1.), .95), band*dash*uIn);
    c = mix(c, vec4(uHot, .55*uIn), (1.-step(.02,c.a))*(1.-smoothstep(1.08,1.46,r)));
  } else if (uMode > 1.5 && uMode < 2.5) { // in the aim
    float band = smoothstep(1.1,1.12,r)*(1.-smoothstep(1.36,1.39,r));
    c = mix(c, vec4(mix(uHot, vec3(1.), .5+.5*sin(uTime*9.)), 1.), band);
  } else if (uMode > 2.5 && uMode < 3.5) { // under threat
    float t = fract(uTime*1.1); float w = 1.02 + t*.45;
    c = mix(c, vec4(uHot, 1.-t), smoothstep(w-.07,w-.05,r)*(1.-smoothstep(w,w+.02,r)));
    c = mix(c, vec4(uHot, .4), (1.-step(.02,c.a))*(1.-smoothstep(1.05,1.4,r)));
  } else if (uMode > 3.5) { // work under way
    float band = smoothstep(1.1,1.12,r)*(1.-smoothstep(1.33,1.35,r));
    c = mix(c, a < uProg ? vec4(uHot,1.) : vec4(1.,1.,1.,.82), band);
  }
  if (c.a < .01) discard;
  gl_FragColor = c;
  #include <colorspace_fragment>
}`,
    });
  const places = {};
  const lamp = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,196,104,1)');
    g.addColorStop(0.4, 'rgba(255,170,80,0.42)');
    g.addColorStop(1, 'rgba(255,160,70,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(cv);
  })();
  const lampMat = new THREE.MeshBasicMaterial({ map: lamp, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const lampGeo = new THREE.PlaneGeometry(250, 250).rotateX(-Math.PI / 2).translate(0, 7, 14);
  const mesh = (geo, mat, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = cast;
    return m;
  };
  function raise(pl, model, side) {
    pl.body.clear();
    pl.wide = model === 'slot' ? 0.94 : 1.12;
    const b = buildOf(model);
    pl.model = model;
    pl.info = b;
    pl.own = [];
    pl.foot.scale.set(b.r * 0.9, 1, b.r * 0.9);
    pl.ring.scale.set(b.r * 0.9, 1, b.r * 0.9);
    if (b.base) pl.body.add(mesh(b.base, plain));
    if (b.glow) pl.body.add(mesh(b.glow, glass, false));
    if (b.own) {
      const m = mesh(b.own, paint[side]);
      pl.own.push(m);
      pl.body.add(m);
    }
    pl.spin = null;
    if (b.spin) {
      const g = new THREE.Group();
      g.position.set(...b.spin.at);
      if (b.spin.base) g.add(mesh(b.spin.base, plain));
      if (b.spin.own) {
        const m = mesh(b.spin.own, paint[side]);
        pl.own.push(m);
        g.add(m);
      }
      pl.body.add(g);
      pl.spin = { g, axis: b.spin.axis, speed: b.spin.speed };
    }
    pl.flag = null;
    if (b.flag) {
      const pole = mesh(new THREE.CylinderGeometry(0.9, 0.9, 27, 5).translate(b.flag[0], b.flag[1] + 11, b.flag[2]), plain, false);
      pole.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pole.geometry.attributes.position.count * 3).fill(0.32), 3));
      const cl = new THREE.Mesh(flagGeo, cloth[side]);
      cl.position.set(b.flag[0], b.flag[1] + 17, b.flag[2]);
      cl.castShadow = true;
      pl.body.add(pole, cl);
      pl.flag = cl;
    }
    pl.dress(side);
  }
  for (const x of pack.sites) {
    const at = f.pads.find((q) => Math.abs(q.x - x.at[0]) < 0.5 && Math.abs(q.y - x.at[1]) < 0.5) ?? { x: x.at[0], y: x.at[1], z: 12 };
    const g = new THREE.Group();
    g.position.set(at.x, at.z, at.y);
    const size = (0.94 + Math.min(4, x.value ?? 1) * 0.055) * GROW;
    g.scale.setScalar(size);
    const foot = mesh(plate, plateMat);
    foot.castShadow = false;
    const ring = new THREE.Mesh(ringGeo, ringMat());
    ring.position.y = 4.6;
    ring.renderOrder = 3;
    const body = new THREE.Group();
    body.position.y = 2.6;
    const light = new THREE.Mesh(lampGeo, lampMat);
    light.renderOrder = 3;
    if (x.kind !== 'slot') g.add(light);
    g.add(foot, ring, body);
    scene.add(g);
    const pl = (places[x.id] = {
      id: x.id,
      g,
      foot,
      ring,
      body,
      size,
      pos: V(at.x, at.z, at.y),
      side: null,
      pop: 1,
      dress(side) {
        for (const m of pl.own) m.material = paint[side];
        if (pl.flag) {
          pl.flag.material = cloth[side];
          pl.flag.visible = side !== 'free';
        }
        ring.material.uniforms.uCol.value.set(side === 'free' ? '#fff7e2' : SIDES[side]);
      },
    });
    uMark.push(ring.material.uniforms);
  }

  // ── teams ───────────────────────────────────────────────────────────────
  const teams = {};
  const rotorGeo = new THREE.BoxGeometry(21, 0.9, 2.4);
  const rotorMat = new THREE.MeshLambertMaterial({ color: '#3d3a36' });
  const haloGeo = new THREE.RingGeometry(0.74, 1, 40).rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false });
  function enlist(u) {
    const type = pieceOf(u);
    const b = pieceGeo(type);
    const g = new THREE.Group();
    const body = new THREE.Group();
    const side = u.side in SIDES ? u.side : 'free';
    if (b.base) body.add(mesh(b.base, plain));
    if (b.glow) body.add(mesh(b.glow, glass, false));
    if (b.own) body.add(mesh(b.own, paint[side]));
    body.traverse((m) => {
      m.castShadow = false;
      m.receiveShadow = false;
    });
    const rotors = (b.rotors ?? []).map((at) => {
      const m = new THREE.Mesh(rotorGeo, rotorMat);
      m.position.set(...at);
      body.add(m);
      return m;
    });
    const shade = new THREE.Mesh(blobGeo, blob);
    shade.renderOrder = 2;
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.renderOrder = 4;
    halo.visible = false;
    g.add(shade, halo, body);
    const k = u.side === 'npc' ? 0.72 : 1.06;
    g.scale.setScalar(k);
    scene.add(g);
    return { id: u.id, g, body, shade, halo, rotors, type, air: b.air ?? 0, tall: (b.tall + (b.air ?? 0)) * k, k, at: null, to: V(), yaw: u.side === 'enemy' ? Math.PI * 0.2 : -Math.PI * 0.2, want: null, step: 0, lift: 0, drop: 1, seed: Math.random() * 9 };
  }

  // ── ways: a band of chevrons that runs over the land ────────────────────
  const ways = new Map();
  const wayMat = (side, soft) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      uniforms: { uTime, uCol: { value: new THREE.Color(SIDES[side]) }, uSoft: { value: soft }, uLen: { value: 1 }, uAge: { value: 0 }, uPast: { value: 0 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
varying vec2 vU; uniform float uTime, uSoft, uLen, uAge, uPast; uniform vec3 uCol;
void main(){
  float y = abs(vU.y); float x = vU.x;
  if (x > uAge || x < uPast) discard;
  float chev = fract((x + y*9.)/30. - uTime*(uSoft > .5 ? .9 : 1.5));
  float tip = smoothstep(.0,.05,chev)*(1.-smoothstep(.42,.47,chev));
  float rim = smoothstep(.74,.8,y);
  vec3 c = mix(uCol, vec3(1.), tip*.86);
  c = mix(c, vec3(1.), rim*.9);
  float a = (1.-smoothstep(.94,1.,y)) * smoothstep(uPast,uPast+16.,x) * smoothstep(0.,16.,uLen-x);
  gl_FragColor = vec4(c, a*(uSoft > .5 ? .62 : 1.));
  #include <colorspace_fragment>
}`,
    });
  function ribbon(pts, half) {
    // even steps, so the band hugs the land
    const line = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 9));
      for (let t = i === 1 ? 0 : 1; t <= n; t++) line.push([a.x + ((b.x - a.x) * t) / n, a.y + ((b.y - a.y) * t) / n]);
    }
    if (line.length < 2) return null;
    const pos = [];
    const uv = [];
    const idx = [];
    let len = 0;
    line.forEach((q, i) => {
      const a = line[Math.max(0, i - 2)];
      const b = line[Math.min(line.length - 1, i + 2)];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / L) * half;
      const ny = ((b[0] - a[0]) / L) * half;
      if (i) len += Math.hypot(q[0] - line[i - 1][0], q[1] - line[i - 1][1]);
      const h = Math.max(f.heightAt(q[0], q[1]), f.heightAt(q[0] + nx, q[1] + ny), f.heightAt(q[0] - nx, q[1] - ny), 5) + 4;
      pos.push(q[0] + nx, h, q[1] + ny, q[0] - nx, h, q[1] - ny);
      uv.push(len, 1, len, -1);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.userData.len = len;
    return g;
  }

  // ── paper bits when a place is won ──────────────────────────────────────
  const BITS = 90;
  const bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 9), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS);
  bits.frustumCulled = false;
  bits.count = 0;
  const fly = [];
  scene.add(bits);
  const dummy = new THREE.Object3D();
  const throwBits = (at, side) => {
    const pal = [SIDES[side], '#ffd24a', '#ffffff', SIDES[side]];
    for (let i = 0; i < 40 && fly.length < BITS; i++) {
      const a = Math.random() * 6.28;
      const v = 40 + Math.random() * 90;
      fly.push({ p: at.clone().add(V(0, 40, 0)), v: V(Math.cos(a) * v, 150 + Math.random() * 130, Math.sin(a) * v), r: V(Math.random() * 6, Math.random() * 6, 0), w: 4 + Math.random() * 9, t: 0, life: 1.1 + Math.random() * 0.5, c: new THREE.Color(pal[i % 4]) });
    }
  };

  // ── drifting clouds at the rim ──────────────────────────────────────────
  const puff = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    for (const [x, y, r, a] of [[64, 74, 44, 0.9], [38, 80, 28, 0.8], [92, 80, 30, 0.8], [58, 54, 28, 0.8], [80, 60, 24, 0.7]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(255,255,255,${a * 0.55})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const clouds = [];
  const cloudMat = new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false });
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Sprite(cloudMat);
    const top = i < 5;
    const w = 330 + ((i * 137) % 220);
    s.scale.set(w, w * 0.62, 1);
    s.userData = { x0: -500 + ((i * 431) % (f.W + 900)), z: top ? -190 - ((i * 71) % 170) : f.H + 210 + i * 14, v: 5 + (i % 3) * 3 };
    s.position.set(s.userData.x0, 120, s.userData.z);
    s.renderOrder = 6;
    clouds.push(s);
    scene.add(s);
  }

  const storm = new THREE.Group();
  const stormMat = new THREE.SpriteMaterial({ map: puff, color: '#8b98ab', transparent: true, opacity: 0, depthWrite: false, depthTest: false });
  for (const [x, z, w] of [[-70, 10, 300], [80, -10, 330], [0, 50, 280], [10, -60, 300]]) {
    const q = new THREE.Sprite(stormMat);
    q.position.set(x, 150, z);
    q.scale.set(w, w * 0.6, 1);
    q.renderOrder = 6;
    storm.add(q);
  }
  storm.visible = false;
  scene.add(storm);
  let sky2 = null;

  // ── camera ──────────────────────────────────────────────────────────────
  const cam = new THREE.PerspectiveCamera(27, 1, 60, 12000);
  const size = { w: 1, h: 1 };
  const home = { t: V(), d: 3000 };
  const want = { zoom: 1, x: 0, z: 0 };
  const now = { zoom: calm ? 1 : 0.8, x: 0, z: 0 };
  let pitch = 0.92;
  let inset = { top: 0, bottom: 0, left: 0, right: 0 };
  let kick = 0;
  const rim = [];
  for (let i = 0; i < 72; i++) {
    // the outline of the island, seen from its middle
    const a = (i / 72) * Math.PI * 2;
    let best = 0;
    for (let r = 60; r < span; r += 10) if (f.shoreAt(f.W / 2 + Math.cos(a) * r, f.H / 2 + Math.sin(a) * r) > 0) best = r;
    rim.push(V(f.W / 2 + Math.cos(a) * best, 4, f.H / 2 + Math.sin(a) * best));
  }
  for (const pl of Object.values(places)) rim.push(pl.pos.clone().add(V(0, 128, 0)));
  for (const k of f.peaks) rim.push(V(k.x, f.heightAt(k.x, k.y) + k.size * 0.62, k.y));
  const aimCam = (t, d) => {
    cam.position.set(t.x, t.y + Math.sin(pitch) * d, t.z + Math.cos(pitch) * d);
    cam.lookAt(t);
    cam.updateMatrixWorld();
  };
  const p = V();
  function fit() {
    const t = V(f.W / 2, 10, f.H / 2);
    let d = 2600;
    const { w, h } = size;
    const boxW = w - inset.left - inset.right;
    const boxH = h - inset.top - inset.bottom;
    for (let n = 0; n < 14; n++) {
      aimCam(t, d);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const q of rim) {
        p.copy(q).project(cam);
        const x = ((p.x + 1) / 2) * w;
        const y = ((1 - p.y) / 2) * h;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      const s = Math.max((x1 - x0) / boxW, (y1 - y0) / boxH);
      const per = (2 * d * Math.tan((cam.fov * Math.PI) / 360)) / h; // world units per pixel at the target
      t.x += ((x0 + x1) / 2 - (inset.left + boxW / 2)) * per;
      t.z += (((y0 + y1) / 2 - (inset.top + boxH / 2)) * per) / Math.sin(pitch);
      d *= 1 + (s - 1) * 0.9;
    }
    home.t.copy(t);
    home.d = d;
  }
  const seat = () => {
    const d = home.d / (now.zoom * (1 + kick * 0.035));
    aimCam(p.set(home.t.x + now.x, home.t.y, home.t.z + now.z), d);
  };
  const limit = () => {
    const s = 1 - 1 / want.zoom;
    want.x = Math.max(-f.W * 0.56 * s, Math.min(f.W * 0.56 * s, want.x));
    want.z = Math.max(-f.H * 0.6 * s, Math.min(f.H * 0.6 * s, want.z));
  };

  // ── what React tells ────────────────────────────────────────────────────
  let regions = pack.regions.map((r) => r.id);
  let soil = {}; // region → what it is painted with
  let clock = 0;
  let awake = 0; // seconds of full frame rate still owed
  const wake = (s = 0.6) => (awake = Math.max(awake, s));
  const waves = new Map();
  let first = true;
  let night = 0;
  let nightGoal = 0;

  function setState(s) {
    // places
    const fallen = {};
    for (const x of Object.values(s.sites)) {
      const pl = places[x.id];
      if (!pl) continue;
      const side = x.owner ?? 'free';
      const model = modelOf(x);
      if (model !== pl.model) raise(pl, model, side);
      else if (side !== pl.side) pl.dress(side);
      if (side !== pl.side) {
        if (!first) {
          fallen[x.region] = pl;
          pl.pop = calm ? 1 : 0;
          if (side === 'player') throwBits(pl.pos, side);
          kick = calm ? 0 : 1;
          wake(1.6);
        }
        pl.side = side;
        gl.shadowMap.needsUpdate = true;
      }
    }
    // ground
    regions.forEach((id, i) => {
      if (i >= ground.u.uCol.value.length) return;
      const c = s.control[id];
      const lead = !c ? null : c.owner === 'contested' ? (c.player >= c.enemy && c.player > 0 ? 'player' : c.enemy > 0 ? 'enemy' : 'npc') : c.owner;
      const key = `${lead}|${c?.owner === 'contested' ? 1 : 0}`;
      if (soil[id] === key) return;
      soil[id] = key;
      const A = ground.u.uA.value[i];
      const W = ground.u.uFrom.value[i];
      ground.u.uWas.value[i].copy(ground.u.uCol.value[i]);
      A.y = A.x;
      if (lead) ground.u.uCol.value[i].set(SOIL[lead]);
      A.x = lead ? 1 : 0;
      A.z = lead && c.owner === 'contested' ? 1 : 0;
      ground.u.uSide.value[i] = SIDE_ID[lead] ?? 0;
      const from = fallen[id] ?? Object.values(places).find((q) => s.sites[q.id]?.region === id);
      if (first || calm || !from) W.z = 4000;
      else {
        W.set(from.pos.x, from.pos.z, 0);
        waves.set(i, 0);
        wake(1.6);
      }
    });
    // teams
    const seen = new Set();
    for (const u of Object.values(s.units)) {
      if (u.dead) continue;
      seen.add(u.id);
      const t = (teams[u.id] ??= enlist(u));
      t.home = u.at && !u.leg && !u.airTo ? u.at : null;
      t.u = u;
    }
    for (const id of Object.keys(teams))
      if (!seen.has(id)) {
        scene.remove(teams[id].g);
        delete teams[id];
      }
    // where they stand: mine to the left of a place, theirs to the right
    const row = {};
    for (const t of Object.values(teams)) {
      const u = t.u;
      let x = u.pos.x;
      let y = u.pos.y;
      if (t.home) {
        const n = (row[t.home] ??= { player: 0, enemy: 0, npc: 0 });
        const i = n[u.side]++;
        const w = (places[t.home]?.size ?? 1) * 68;
        if (u.side === 'npc') y -= 52;
        else {
          x += (u.side === 'player' ? -1 : 1) * (w + i * 40);
          y += 22 + i * 13;
        }
      }
      t.to.set(x, Math.max(f.heightAt(x, y), 4), y);
      if (!t.at) {
        t.at = t.to.clone();
        t.g.position.copy(t.at);
        if (!first) t.drop = calm ? 1 : 0;
      }
    }
    if (s.weather && !sky2) storm.position.set(s.weather.x, 0, s.weather.y);
    sky2 = s.weather;
    nightGoal = s.night > 0.1 ? s.night : 0;
    if (first) night = nightGoal;
    if (first) gl.shadowMap.needsUpdate = true;
    first = false;
    wake(0.4);
  }

  /** marks: { site: { mode: 'choice'|'aim'|'danger'|'work', side, prog } }, aim: region id */
  function setMarks(marks, aimed) {
    const MODE = { choice: 1, aim: 2, danger: 3, work: 4 };
    for (const pl of Object.values(places)) {
      const m = marks[pl.id];
      const u = pl.ring.material.uniforms;
      const mode = m ? MODE[m.mode] : 0;
      if (mode === 1 && u.uMode.value !== 1) u.uIn.value = 0;
      u.uMode.value = mode;
      u.uProg.value = m?.prog ?? 0;
      u.uHot.value.set(m?.mode === 'danger' ? SIDES.enemy : SIDES[m?.side ?? 'player']);
      pl.hot = m?.mode === 'aim';
    }
    regions.forEach((id, i) => ground.u.uA.value[i] && (ground.u.uA.value[i].w = id === aimed ? 1 : 0));
    wake(0.4);
  }

  function setHand(id) {
    for (const t of Object.values(teams)) t.inHand = t.id === id;
    wake(0.5);
  }

  /** list: [{ id, side, pts, soft }] */
  function setWays(list) {
    const keep = new Set();
    for (const w of list) {
      const key = `${w.id}:${w.soft ? 1 : 0}:${w.key}`;
      keep.add(key);
      const old = ways.get(key);
      if (old) {
        // the band stays where it was laid; only the walked part goes
        old.material.uniforms.uPast.value = Math.max(0, old.material.uniforms.uLen.value - w.left);
        continue;
      }
      const g = ribbon(w.pts, w.soft ? 7.5 : 9.5);
      if (!g) continue;
      const m = new THREE.Mesh(g, wayMat(w.side, w.soft ? 1 : 0));
      m.material.uniforms.uLen.value = g.userData.len;
      m.renderOrder = 2;
      scene.add(m);
      ways.set(key, m);
    }
    for (const [key, m] of ways)
      if (!keep.has(key)) {
        scene.remove(m);
        m.geometry.dispose();
        m.material.dispose();
        ways.delete(key);
      }
    wake(0.4);
  }

  // ── time ────────────────────────────────────────────────────────────────
  const COL = { day: [new THREE.Color('#fff0d0'), 2.7, new THREE.Color('#d6ecff'), new THREE.Color('#a89468'), 1.75], dark: [new THREE.Color('#9fc0ff'), 1.7, new THREE.Color('#6f8fe0'), new THREE.Color('#4a5688'), 2] };
  const nightSky = new THREE.Color('#24406e');
  function advance(dt) {
    clock += dt;
    uTime.value = calm ? 3 : clock;
    night += (nightGoal - night) * Math.min(1, dt * 1.5);
    sun.color.copy(COL.day[0]).lerp(COL.dark[0], night);
    sun.intensity = COL.day[1] + (COL.dark[1] - COL.day[1]) * night;
    hemi.color.copy(COL.day[2]).lerp(COL.dark[2], night);
    hemi.groundColor.copy(COL.day[3]).lerp(COL.dark[3], night);
    hemi.intensity = COL.day[4] + (COL.dark[4] - COL.day[4]) * night;
    glass.emissiveIntensity = night * 2.2;
    lampMat.opacity = night * 0.62;
    ground.u.uNight.value = night;
    scene.background.copy(sky).lerp(nightSky, night);
    cloudMat.opacity = 0.85 - night * 0.6;

    for (const [i, t] of waves) {
      const n = t + dt / 1.15;
      ground.u.uFrom.value[i].z = ease(Math.min(1, n)) * 760;
      if (n >= 1) {
        ground.u.uFrom.value[i].z = 4000;
        waves.delete(i);
      } else waves.set(i, n);
    }
    for (const pl of Object.values(places)) {
      if (pl.pop < 1) {
        pl.pop = Math.min(1, pl.pop + dt / 0.8);
        const s = spring(pl.pop);
        pl.body.scale.set(1 + (1 - s) * 0.35, Math.max(0.08, s), 1 + (1 - s) * 0.35).multiplyScalar(pl.wide);
        if (pl.pop === 1) gl.shadowMap.needsUpdate = true;
        wake(0.2);
      } else {
        const goal = (pl.hot ? 1.13 : 1) * pl.wide;
        const k = pl.body.scale.y + (goal - pl.body.scale.y) * Math.min(1, dt * 16);
        pl.body.scale.setScalar(k);
      }
      const u = pl.ring.material.uniforms;
      u.uIn.value = Math.min(1, u.uIn.value + dt * 5);
      if (pl.spin && !calm) pl.spin.g.rotation[pl.spin.axis] += dt * pl.spin.speed;
    }
    for (const t of Object.values(teams)) {
      const gx = t.to.x - t.at.x;
      const gz = t.to.z - t.at.z;
      const far = Math.hypot(gx, gz);
      const f1 = 1 - Math.exp(-dt * 8.5);
      t.at.x += gx * f1;
      t.at.z += gz * f1;
      t.at.y += (t.to.y - t.at.y) * f1;
      if (far > 1.6) {
        wake(0.25);
        const y = Math.atan2(gx, gz);
        let d = y - t.yaw;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        t.yaw += d * Math.min(1, dt * 7);
        t.step += dt * 13;
      } else {
        const rest = t.type === 'squad' ? 0 : (t.u.side === 'enemy' ? -1 : 1) * 0.7;
        t.yaw += (rest - t.yaw) * Math.min(1, dt * 3);
        t.step = 0;
      }
      if (t.drop < 1) {
        t.drop = Math.min(1, t.drop + dt / 0.5);
        wake(0.2);
      }
      const up = t.inHand ? 16 : 0;
      t.lift += (up - t.lift) * Math.min(1, dt * 14);
      const bob = calm ? 0 : t.air ? Math.sin(clock * 2.4 + t.seed) * 3 : t.step ? Math.abs(Math.sin(t.step)) * 5 : t.inHand ? Math.abs(Math.sin(clock * 4.2)) * 5 : 0;
      t.g.position.copy(t.at);
      t.body.position.y = t.air + t.lift + bob + (1 - ease(t.drop)) * 160;
      t.body.rotation.y = t.yaw;
      const sh = (t.air ? 17 : 21) * (1 - Math.min(0.4, t.lift * 0.012));
      t.shade.scale.set(sh, 1, sh * 0.8);
      t.shade.position.set(5, 2.4, 1);
      t.halo.visible = Boolean(t.inHand);
      if (t.inHand) {
        const hs = 32 + Math.sin(clock * 6) * 2.4;
        t.halo.scale.set(hs, 1, hs);
        t.halo.position.y = 3;
        wake(0.3);
      }
      for (const r of t.rotors) r.rotation.y += dt * 34;
    }
    for (const m of ways.values()) {
      const u = m.material.uniforms;
      u.uAge.value += dt * Math.max(900, u.uLen.value * 2.2);
    }
    if (fly.length) {
      wake(0.3);
      for (let i = fly.length - 1; i >= 0; i--) {
        const b = fly[i];
        b.t += dt;
        b.v.y -= 330 * dt;
        b.v.multiplyScalar(1 - dt * 0.9);
        b.p.addScaledVector(b.v, dt);
        b.r.x += b.w * dt;
        b.r.y += b.w * 0.7 * dt;
        if (b.t > b.life || b.p.y < 3) fly.splice(i, 1);
      }
      fly.forEach((b, i) => {
        dummy.position.copy(b.p);
        dummy.rotation.set(b.r.x, b.r.y, 0);
        dummy.scale.setScalar(Math.min(1, (b.life - b.t) * 4));
        dummy.updateMatrix();
        bits.setMatrixAt(i, dummy.matrix);
        bits.setColorAt(i, b.c);
      });
      bits.instanceMatrix.needsUpdate = true;
      if (bits.instanceColor) bits.instanceColor.needsUpdate = true;
    }
    bits.count = fly.length;
    if (!calm)
      for (const s of clouds) {
        s.position.x += s.userData.v * dt;
        if (s.position.x > f.W + 700) s.position.x = -700;
      }
    stormMat.opacity += ((sky2 ? 0.66 : 0) - stormMat.opacity) * Math.min(1, dt * 2);
    storm.visible = stormMat.opacity > 0.02;
    if (sky2) {
      storm.position.x += (sky2.x - storm.position.x) * Math.min(1, dt * 4);
      storm.position.z += (sky2.y - storm.position.z) * Math.min(1, dt * 4);
    }
    // camera glides
    const k = calm ? 1 : 1 - Math.exp(-dt * 7);
    for (const q of ['zoom', 'x', 'z']) {
      const d = want[q] - now[q];
      now[q] += d * k;
      if (Math.abs(d) > (q === 'zoom' ? 0.002 : 0.5)) wake(0.2);
    }
    if (kick > 0) kick = Math.max(0, kick - dt * 2.6);
    seat();
  }

  const listeners = new Set();
  let ratio = Math.min(2, window.devicePixelRatio || 1);
  let pace = 0.016;
  let paced = 0;
  let raf = 0;
  let then = 0;
  let dead = false;
  const frame = (t) => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.1, (t - then) / 1000)); // a slow start can hand us a frame from before we began
    // calm moments breathe at half the rate and save the battery
    if (awake <= 0 && dt < (calm ? 0.25 : 0.031)) return;
    then = t;
    awake = Math.max(0, awake - dt);
    advance(dt);
    gl.render(scene, cam);
    for (const fn of listeners) fn();
    // a phone that cannot keep up gets fewer pixels instead of fewer frames
    if (awake > 0 && dt > 0) {
      pace = pace * 0.9 + dt * 0.1;
      if (++paced > 24 && pace > 0.036 && ratio > 0.75) {
        ratio = ratio > 1.5 ? 1.5 : ratio > 1 ? 1 : 0.75;
        gl.setPixelRatio(ratio);
        gl.setSize(size.w, size.h, false);
        paced = 0;
        pace = 0.016;
      }
    }
  };

  const world = {
    places,
    teams,
    setState,
    setMarks,
    setHand,
    setWays,
    resize(w, h, box, tall) {
      size.w = w;
      size.h = h;
      inset = box;
      pitch = tall ? 0.98 : 0.9;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      gl.setPixelRatio(ratio);
      gl.setSize(w, h, false);
      fit();
      seat();
      wake(0.4);
    },
    /** where a point of the land is on the screen */
    project(x, y, up = 0, out = {}) {
      p.set(x, up, y).project(cam);
      out.x = ((p.x + 1) / 2) * size.w;
      out.y = ((1 - p.y) / 2) * size.h;
      return out;
    },
    /** which point of the land lies under a finger */
    under(px, py) {
      const r = V((px / size.w) * 2 - 1, 1 - (py / size.h) * 2, 0.5).unproject(cam).sub(cam.position).normalize();
      const t = (14 - cam.position.y) / r.y;
      return { x: cam.position.x + r.x * t, y: cam.position.z + r.z * t };
    },
    width: () => size.w,
    /** screen pixels one world unit takes in the middle of the board */
    scale: () => size.h / (2 * (home.d / now.zoom) * Math.tan((cam.fov * Math.PI) / 360)),
    zoomBy(k, px, py) {
      const a = world.under(px, py);
      const was = want.zoom;
      want.zoom = Math.max(1, Math.min(2.8, want.zoom * k));
      const s = 1 - was / want.zoom;
      want.x += (a.x - home.t.x - want.x) * s;
      want.z += (a.y - home.t.z - want.z) * s;
      limit();
      wake(0.5);
    },
    panBy(dx, dy) {
      const s = world.scale();
      want.x -= dx / s;
      want.z -= dy / s / Math.sin(pitch);
      limit();
      now.x = want.x;
      now.z = want.z;
      wake(0.4);
    },
    /** look at a place, keeping `low` pixels free at the bottom; null goes home */
    look(id, zoom = 1.6, low = 0) {
      const pl = places[id];
      if (!pl) Object.assign(want, { zoom: 1, x: 0, z: 0 });
      else {
        want.zoom = zoom;
        const per = 1 / (world.scale() * (zoom / now.zoom));
        want.x = pl.pos.x - home.t.x;
        want.z = pl.pos.z - home.t.z + ((low - inset.top) / 2) * per / Math.sin(pitch);
      }
      wake(0.8);
    },
    get zoom() {
      return want.zoom;
    },
    onFrame(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    start() {
      then = performance.now();
      raf = requestAnimationFrame(frame);
    },
    still(dt = 0.016) {
      advance(dt);
      gl.render(scene, cam);
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      ground.dispose();
      puff.dispose();
      for (const m of ways.values()) {
        m.geometry.dispose();
        m.material.dispose();
      }
      gl.dispose();
    },
    info: () => gl.info.render,
  };
  return world;
}
