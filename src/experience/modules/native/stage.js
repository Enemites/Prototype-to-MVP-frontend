// PLATFORM · the table: one real place for every new Lab surface.
//
// Everything a player touches here is a thing with a material, standing in the
// light of a room, with a shadow that says where it is. Nothing glows, nothing
// floats, nothing moves unless a hand or gravity moves it. The stage only draws
// while something is moving; at rest it costs nothing.
//
// createStage(canvas) gives: a camera that fits what matters between the HUD
// (`frame`), the way back and forth between screen and table (`toScreen`,
// `onPlane`), things that move with weight (`mover`), and materials.

import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import roomUrl from './assets/room.exr?url';

export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ── the light of a room (Poly Haven "Lebombo" apartment, CC0) ─────── */
let room = null;
/** The photograph was taken with warm lamps on; paper has to stay white on this table. */
function cool(t) {
  const d = t.image.data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const m = (r + g + b) / 3;
  const k = [m / r, m / g, m / b].map((x) => 1 + (x - 1) * 1.06);
  for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] *= k[j];
}
const loadRoom = () => (room ??= new Promise((ok) => new EXRLoader().setDataType(THREE.FloatType).load(roomUrl, (t) => { cool(t); t.mapping = THREE.EquirectangularReflectionMapping; ok(t); }, undefined, () => ok(null))));
/** The printing on cards and mats needs its typeface before it is drawn. */
const loadType = () => Promise.race([
  Promise.all(['700 40px Archivo', '800 40px Archivo', '600 40px Archivo'].map((f) => document.fonts?.load?.(f))).catch(() => null),
  new Promise((ok) => setTimeout(ok, 1500)),
]);
export const prepare = () => Promise.all([loadRoom(), loadType()]);

/* Sun through a window with a tree in front of it: a picture the lamp projects. */
function windowLight() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#b4b8bd';
  g.fillRect(0, 0, S, S);
  g.filter = 'blur(3px)';
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) g.fillRect(-34 + i * 118, -30 + j * 150, 111, 143);
  let a = 7;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  g.filter = 'blur(6px)';
  g.fillStyle = 'rgba(140,150,156,0.42)';
  for (let k = 0; k < 70; k++) {
    const u = r();
    const x = S * (0.66 + 0.42 * u) + (r() - 0.5) * 60, y = S * (0.02 + 0.5 * r() * (0.4 + u));
    g.beginPath();
    g.ellipse(x, y, 7 + r() * 13, 3 + r() * 6, r() * 3.1, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createStage(canvas, { calm = false, onFrame } = {}) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1;
  gl.autoClear = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9c4ba');
  scene.environmentIntensity = 0.8;
  const cam = new THREE.PerspectiveCamera(26, 1, 1, 900);
  const lamp = new THREE.SpotLight('#fffdfa', 3.0, 0, 0.3, 0.2, 0);
  lamp.map = windowLight();
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 3.4;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.03;
  scene.add(lamp, lamp.target);

  const s = {
    gl, scene, cam, lamp, calm, w: 1, h: 1, safe: { l: 0, t: 0, r: 0, b: 0 }, overlays: [],
    /** Put the sun: where it looks, from which side, how wide the lit patch is. */
    light({ at = V(), from = V(-0.42, 1, -0.36), reach = 62, far = 210, power = 3.0 }) {
      lamp.position.copy(at).addScaledVector(from.clone().normalize(), far);
      lamp.target.position.copy(at);
      lamp.angle = Math.atan(reach / far);
      lamp.intensity = power;
      lamp.shadow.camera.near = far * 0.45;
      lamp.shadow.camera.far = far * 1.6;
      lamp.shadow.camera.updateProjectionMatrix();
    },
  };

  /* ── time: only while something moves ─────────────────────────────── */
  const movers = new Set();
  const ticks = new Set();
  let raf = 0;
  let last = 0;
  let dead = false;
  const draw = () => {
    gl.clear();
    gl.setViewport(0, 0, s.w, s.h);
    gl.render(scene, cam);
    for (const o of s.overlays) { gl.clearDepth(); gl.render(o.scene, o.cam); }
    onFrame?.(s);
  };
  /* a slow machine draws coarser while things move, and sharp again once they lie still */
  let full = 1, low = 1, cur = 0, slow = 16, seen = 0;
  const ratio = (r) => { if (r !== cur) { cur = r; gl.setPixelRatio(r); } };
  const loop = (now) => {
    raf = 0;
    if (dead) return;
    const gone = now - last;
    const dt = Math.min(0.034, gone / 1000 || 0.016);
    last = now;
    if (seen++ > 1) slow += (Math.min(120, gone) - slow) * 0.2;
    if (slow > 27 && seen > 9 && low > 1) { low = Math.max(1, low * 0.72); seen = 0; slow = 16; }
    let busy = false;
    for (const m of movers) if (m.step(dt)) busy = true; else movers.delete(m);
    for (const f of ticks) if (f(dt, now / 1000)) busy = true;
    ratio(busy ? low : full);
    draw();
    if (busy) raf = requestAnimationFrame(loop);
  };
  s.wake = () => { if (!raf && !dead) { seen = 0; last = performance.now(); raf = requestAnimationFrame(loop); } };
  /** f(dt, t) is called on every frame; it keeps the stage awake while it returns true. */
  s.tick = (f) => { ticks.add(f); s.wake(); return () => ticks.delete(f); };

  /**
   * A thing with weight. to({ x, y, z, rx, ry, rz, s }, { k, c, delay }) sends it
   * somewhere: k is the pull of the hand, c how much it resists. The default is
   * critically damped, because wood does not bounce like a bubble.
   */
  s.mover = (o, first = {}) => {
    const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's'];
    const now = { x: o.position.x, y: o.position.y, z: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x, ...first };
    const v = Object.fromEntries(KEYS.map((q) => [q, 0]));
    const goal = { ...now };
    let k = 160, c = 1, wait = 0, after = null;
    const apply = () => { o.position.set(now.x, now.y, now.z); o.rotation.set(now.rx, now.ry, now.rz); o.scale.setScalar(Math.max(0.0001, now.s)); };
    apply();
    const m = {
      o, now, goal,
      step(dt) {
        if (wait > 0) { wait -= dt; return true; }
        let live = false;
        const damp = 2 * Math.sqrt(k) * c;
        const n = Math.max(1, Math.ceil(dt / 0.008));
        for (let i = 0; i < n; i++) for (const q of KEYS) { v[q] += ((goal[q] - now[q]) * k - v[q] * damp) * (dt / n); now[q] += v[q] * (dt / n); }
        for (const q of KEYS) {
          const eps = q[0] === 'r' ? 0.0006 : 0.002;
          if (Math.abs(goal[q] - now[q]) > eps || Math.abs(v[q]) > eps * 6) live = true;
        }
        if (!live) { Object.assign(now, goal); KEYS.forEach((q) => { v[q] = 0; }); }
        apply();
        if (!live && after) { const f = after; after = null; f(); }
        return live;
      },
      to(g, opt = {}) {
        Object.assign(goal, g);
        k = opt.k ?? 160; c = opt.c ?? 1; wait = s.calm ? 0 : opt.delay ?? 0; after = opt.then ?? null;
        if (s.calm) { Object.assign(now, goal); KEYS.forEach((q) => { v[q] = 0; }); apply(); const f = after; after = null; f?.(); }
        movers.add(m);
        s.wake();
        return m;
      },
      jump(g) { Object.assign(goal, g); Object.assign(now, goal); KEYS.forEach((q) => { v[q] = 0; }); apply(); s.wake(); return m; },
      push(q, x) { if (!s.calm) { v[q] += x; movers.add(m); s.wake(); } return m; },
    };
    return m;
  };

  /* ── the camera: everything that matters, between the HUD ─────────── */
  const q3 = V();
  let view = null, slid = 0;
  function fit() {
    if (!view || s.w < 2) return;
    const { points, dir, look, fov, fill = 1, up } = view;
    cam.fov = fov;
    cam.aspect = s.w / s.h;
    cam.up.copy(up ?? V(0, 1, 0));
    const box = () => {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const p of points) { q3.copy(p).project(cam); x0 = Math.min(x0, q3.x); x1 = Math.max(x1, q3.x); y0 = Math.min(y0, q3.y); y1 = Math.max(y1, q3.y); }
      return [x0, x1, y0, y1];
    };
    const sw = (2 * (s.w - s.safe.l - s.safe.r)) / s.w, sh = (2 * (s.h - s.safe.t - s.safe.b)) / s.h;
    let lo = 12, hi = 700;
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2;
      cam.position.copy(look).addScaledVector(dir, d);
      cam.lookAt(look);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      const [x0, x1, y0, y1] = box();
      if (x1 - x0 > sw * fill || y1 - y0 > sh * fill) lo = d; else hi = d;
    }
    // shift the lens, not the camera: the perspective stays that of the table
    const [x0, x1, y0, y1] = box();
    const cx = (s.safe.l - s.safe.r) / s.w, cy = (s.safe.b - s.safe.t) / s.h;
    cam.projectionMatrix.elements[8] += (x0 + x1) / 2 - cx;
    cam.projectionMatrix.elements[9] += (y0 + y1) / 2 - cy - (2 * slid) / s.h;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  /** points: what has to be seen · tilt: 90 = from straight above · yaw: from the side. */
  s.frame = ({ points, tilt = 62, yaw = 0, look = V(), fov = 26, fill = 1, up }) => {
    const a = THREE.MathUtils.degToRad(tilt), b = THREE.MathUtils.degToRad(yaw);
    view = { points, look, fov, fill, up, dir: V(Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a)) };
    fit();
    s.wake();
  };
  /** Pushes everything up the screen by px, the way a sheet is pushed up a table. seen() runs while it moves. */
  s.slide = (px, seen, now = false) => {
    if (s.unslide) s.unslide();
    const step = (dt) => {
      slid = now || Math.abs(px - slid) < 0.5 ? px : slid + (px - slid) * (1 - Math.exp(-dt * 11));
      fit();
      seen?.();
      if (slid !== px) return true;
      s.unslide?.();
      return false;
    };
    const off = s.tick(step);
    s.unslide = () => { off(); s.unslide = null; };
  };
  s.slid = () => slid;
  s.resize = (w, h, safe) => {
    s.w = Math.max(2, w);
    s.h = Math.max(2, h);
    s.safe = { ...s.safe, ...safe };
    const best = Math.min(2, window.devicePixelRatio || 1);
    if (best !== full) { full = best; low = best; }
    gl.setSize(s.w, s.h, false);
    ratio(full);
    fit();
    for (const o of s.overlays) o.resize?.(s);
    s.wake();
  };
  s.toScreen = (p) => { q3.copy(p).project(cam); return { x: ((q3.x + 1) / 2) * s.w, y: ((1 - q3.y) / 2) * s.h }; };
  const ray = new THREE.Raycaster();
  s.ray = (x, y) => { ray.setFromCamera({ x: (x / s.w) * 2 - 1, y: 1 - (y / s.h) * 2 }, cam); return ray; };
  const flat = new THREE.Plane();
  /** Where a screen point touches the level y = h (or any plane). */
  s.onPlane = (x, y, h = 0, n = V(0, 1, 0)) => { flat.set(n, -h); const o = V(); return s.ray(x, y).ray.intersectPlane(flat, o) ? o : null; };

  s.env = async () => {
    const t = await loadRoom();
    if (dead || !t) return;
    const p = new THREE.PMREMGenerator(gl);
    const e = p.fromEquirectangular(t).texture;
    scene.environment = e;
    s.envMap = e;
    for (const o of s.overlays) o.scene.environment = e;
    p.dispose();
    s.wake();
  };
  s.dispose = () => {
    dead = true;
    cancelAnimationFrame(raf);
    const seen = new Set();
    for (const sc of [scene, ...s.overlays.map((o) => o.scene)]) sc.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m && !seen.has(m)) { seen.add(m); m.map?.dispose(); m.dispose(); } });
    s.envMap?.dispose();
    lamp.map.dispose();
    lamp.shadow.dispose?.();
    gl.dispose();
  };
  return s;
}
