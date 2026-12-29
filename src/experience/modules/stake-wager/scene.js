// PLATFORM · Stake Wager, the canyon: a model of a gorge, cut from boards.
//
// The land is a contour model, the kind an architect builds: sheets of wood on
// top of each other. A plank sticks out over the gap. Stones hold its near end
// down, a sack hangs from its far end, and you are the doll on it.

import { THREE, V } from '../native/stage';
import { PAINT, cloth, enamel, mesh, paint, printed, stone, turned, wood } from '../native/matter';
import { makeDoll } from '../native/doll';

export const LEN = 25; // the plank, from the edge to its end
const PWID = 4.2, TH = 0.5;
const LAY = 1.45; // one board of the model
const DEEP = 15;

const rnd = (seed) => { let a = seed * 7919 + 13; return () => ((a = (a * 16807) % 2147483647) / 2147483647); };
/** An edge that wanders, a little differently on every level. */
const wander = (z, k, s) => Math.sin(z * 0.16 + s) * 1.5 + Math.sin(z * 0.37 + s * 2.1 + k * 0.42) * 0.8 + Math.sin(z * 0.9 + k * 1.3 + s) * 0.28;

function sheet(edge, out, z0, z1) {
  // from `out` (far away) to a wandering edge, seen from above in x/z
  const s = new THREE.Shape();
  s.moveTo(out, z0);
  for (let z = z0; z <= z1; z += 0.7) s.lineTo(edge(z), z);
  s.lineTo(out, z1);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: LAY - 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1, curveSegments: 1 });
  return g.rotateX(Math.PI / 2);
}

function boulder(r, seed) {
  const q = rnd(seed);
  const g = new THREE.IcosahedronGeometry(r, 4);
  const p = g.attributes.position, v = V();
  const cuts = Array.from({ length: 11 }, () => [V(q() - 0.5, q() * 0.9 - 0.3, q() - 0.5).normalize(), 0.72 + q() * 0.2]);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(r);
    for (const [n, d] of cuts) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k * 0.92); }
    if (v.y < -0.6) v.y = -0.6;
    p.setXYZ(i, v.x * r * 1.08, v.y * r * 0.9, v.z * r);
  }
  g.computeVertexNormals();
  return g;
}

export function buildScene(stage, { pro, con, tiers }) {
  const { scene } = stage;
  const tall = window.innerHeight > window.innerWidth;
  scene.background.set('#a9c6cf');
  scene.fog = new THREE.Fog('#a9c6cf', 95, 230);

  /* two cliffs, board by board; lower boards are darker, as in a deep box */
  const kinds = ['#dcb98a', '#cfa673', '#c79a66', '#d6b07e'].map((c, i) => c);
  const land = new THREE.Group();
  for (let k = 0; k < DEEP; k++) {
    const f = 1 - (k / DEEP) * 0.62;
    const c = new THREE.Color(kinds[k % 4]).multiplyScalar(f), d = new THREE.Color('#8f6238').multiplyScalar(f);
    // the top sheet is flocked, like the grass of a model railway
    const m = k ? wood({ light: c, dark: d, ring: 0.7, axis: k % 2 ? 'z' : 'x', seed: k + 2, bump: 0.03 }) : cloth('#7f9f4a', { scale: 6, bump: 0.16, seed: 4 });
    const near = mesh(sheet((z) => -1.1 + (k ? wander(z, k, 0.4) * 0.8 - 0.4 + k * 0.42 : wander(z, 0, 0.4) * 0.16 - 0.2), -90, -90, 60), m);
    near.position.y = -TH / 2 - 0.02 - k * LAY;
    const far = mesh(sheet((z) => LEN + 9.5 + (wander(z, k, 2.7) * 1.1 - k * 0.72), 150, -90, 60), m);
    far.position.y = 4.4 - k * LAY;
    land.add(near, far);
  }
  scene.add(land);
  const floor = -DEEP * LAY - 0.4;
  const river = mesh(new THREE.PlaneGeometry(90, 170).rotateX(-Math.PI / 2), enamel('#2b93a8', { rough: 0.12, bump: 0.05, scratch: 0 }), { cast: false });
  river.position.set(18, floor + 1.4, -14);
  scene.add(river);

  /* trees on both rims: cones on pins */
  const q = rnd(5);
  const leaf = [paint('#2f7d57', { rough: 0.6 }), paint('#4d8f45', { rough: 0.6 }), paint('#236b5b', { rough: 0.6 })], trunk = wood({ seed: 3 });
  const cone = turned([[0, 5], [0.24, 4.7], [1.55, 1.3], [1.6, 1.1], [1.45, 1], [0, 1]], 30), pin = new THREE.CylinderGeometry(0.2, 0.2, 1.2, 10).translate(0, 0.5, 0);
  const plant = (x, y, z, s) => { const g = new THREE.Group(); g.add(mesh(cone, leaf[Math.floor(q() * 3)]), mesh(pin, trunk)); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); };
  for (let i = 0; i < 24; i++) plant(LEN + 17 + q() * 34, 4.3, -62 + i * 4.4 + q() * 3, 0.8 + q() * 0.8);
  for (let i = 0; i < 13; i++) { const z = -52 + i * 3.6; plant(-6 - q() * 12, -0.3, Math.min(-9, z), 0.8 + q() * 0.6); }
  for (let i = 0; i < 6; i++) plant(-7 - q() * 9, -0.3, 11 + i * 3 + q() * 2, 0.8 + q() * 0.5);

  /* the plank: painted where the way of standing changes */
  const back = 13.5;
  const total = LEN + back;
  const beam = new THREE.Group();
  scene.add(beam);
  const SEG = 34;
  const bg = new THREE.BoxGeometry(total, TH, PWID, SEG, 1, 1).translate(LEN / 2 - back / 2, 0, 0);
  const rest = bg.attributes.position.array.slice();
  const plank = mesh(bg, wood({ light: '#e6c08c', dark: '#b07b45', ring: 1.1, seed: 12, bump: 0.03 }));
  const marks = printed(total * 10, PWID * 10, (g, w, h) => {
    const X = (t) => (back + t * LEN) * 10;
    const band = ['#f3f1ea', PAINT.yellow, PAINT.red];
    tiers.forEach((t, i) => {
      g.globalAlpha = 0.93;
      g.fillStyle = band[Math.min(2, Math.max(0, i + 3 - tiers.length))];
      g.fillRect(X(t) - 2.6, 0, 5.2, h);
    });
    g.globalAlpha = 0.5;
    g.strokeStyle = '#3a2412';
    g.lineWidth = 3.2;
    g.lineJoin = 'round';
    for (let t = 0.12; t < 0.97; t += 0.1) { if (tiers.some((a) => Math.abs(a - t) < 0.05)) continue; g.beginPath(); g.moveTo(X(t) - 4, h / 2 - 7); g.lineTo(X(t) + 3, h / 2); g.lineTo(X(t) - 4, h / 2 + 7); g.stroke(); }
  }, { res: 3 });
  const pg = new THREE.PlaneGeometry(total, PWID, SEG, 1).rotateX(-Math.PI / 2).translate(LEN / 2 - back / 2, TH / 2 + 0.012, 0);
  const prest = pg.attributes.position.array.slice();
  const decal = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: marks, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }));
  decal.receiveShadow = true;
  beam.add(plank, decal);
  const peg = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), pegMat = new THREE.MeshStandardMaterial({ color: '#3c4246', metalness: 1, roughness: 0.4 });
  for (const x of [-back + 0.8, -1.4]) for (const z of [-1.5, 1.5]) { const p = mesh(peg, pegMat); p.position.set(x, TH / 2 + 0.03, z); beam.add(p); }

  /* what holds you: stones. What pulls you down: sacks on a rope */
  const things = {};
  let sx = -2.2;
  [...pro].sort((a, b) => b.w - a.w).forEach((e, i) => {
    const r = 1.05 + e.w * 0.42;
    sx -= r * 0.98;
    const g = new THREE.Group();
    const m = mesh(boulder(r, i + 3), stone(['#a8a399', '#948f88', '#b3aa99'][i % 3], { seed: i + 2 }));
    g.add(m);
    const home = { x: sx, y: TH / 2 + r * 0.53, z: (i % 2 ? 0.42 : -0.35) * (PWID / 2 - r > 0 ? 1 : 0.4), ry: i * 1.9 };
    sx -= r * 0.98;
    beam.add(g);
    g.visible = false;
    things[e.id] = { g, home, r, mv: stage.mover(g, { ...home, y: 16 }), at: V(home.x, home.y, home.z), on: false };
  });
  const sackMat = cloth(PAINT.red, { scale: 5, bump: 0.09 }), ropeMat = cloth('#cdb88f', { scale: 12 });
  con.forEach((e, j) => {
    const g = new THREE.Group();
    const L = 2.7 + j * 0.5;
    const rope = mesh(new THREE.CylinderGeometry(0.11, 0.11, L, 10).translate(0, -L / 2, 0), ropeMat);
    const sack = mesh(turned([[0, 0], [1.25, 0.12], [1.72, 0.8], [1.72, 1.7], [1.2, 2.6], [0.42, 3.05], [0.36, 3.25], [0.72, 3.62], [0.5, 3.66], [0, 3.4]], 40), sackMat);
    sack.position.y = -L - 3.2;
    const tie = mesh(new THREE.TorusGeometry(0.42, 0.12, 10, 24).rotateX(Math.PI / 2), ropeMat);
    tie.position.y = -L - 0.02;
    g.add(rope, sack, tie);
    const t = 1 - j * 0.16;
    g.visible = false;
    beam.add(g);
    things[e.id] = { g, t, r: 1.8, hang: true, L, z: j % 2 ? -1.2 : 0, mv: stage.mover(g, { x: t * LEN - 0.7, y: 7, z: 9 + j }), on: false };
  });

  /* you */
  const you = makeDoll('you');
  you.g.scale.setScalar(0.8);
  you.b.rotation.y = tall ? 0.75 : 0.55; // it looks where it is going
  beam.add(you.g);
  const mv = { bend: 0, tilt: 0, t: 0.05 }, v = { bend: 0, tilt: 0, t: 0 };
  let goal = { bend: 0.3, tilt: 0, t: 0.05, fear: 0 };
  const yAt = (x) => (x > 0 ? -mv.bend * (x / LEN) ** 2 : 0);
  const bendGeo = (geo, base) => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, base[i * 3 + 1] + yAt(base[i * 3])); a.needsUpdate = true; geo.computeVertexNormals(); };
  const SPR = { bend: [150, 10], tilt: [120, 9], t: [210, 25] };
  let shake = 0;
  stage.tick((dt, now) => {
    let live = false;
    const n = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < n; i++) for (const k of ['bend', 'tilt', 't']) { const [s, c] = SPR[k]; v[k] += ((goal[k] - mv[k]) * s - v[k] * c) * (dt / n); mv[k] += v[k] * (dt / n); }
    for (const k of ['bend', 'tilt', 't']) { const e = k === 't' ? 0.0004 : 0.001; if (stage.calm || (Math.abs(goal[k] - mv[k]) < e && Math.abs(v[k]) < e * 4)) { mv[k] = goal[k]; v[k] = 0; } else live = true; }
    bendGeo(bg, rest); bendGeo(pg, prest);
    beam.rotation.z = -mv.tilt;
    const x = mv.t * LEN;
    you.g.position.set(x, TH / 2 + yAt(x), 0);
    // standing up straight on something that is not
    shake = goal.fear > 0.12 && !stage.calm ? now : 0;
    const w = shake ? Math.sin(now * 13) * 0.045 * goal.fear : 0;
    you.g.rotation.z = mv.tilt * 0.82 - v.t * 0.05 + w;
    for (const o of Object.values(things)) if (o.hang) { o.g.position.y = o.mv.now.y + yAt(o.t * LEN); o.g.rotation.z = mv.tilt - v.tilt * 0.05; }
    return live || !!shake;
  });

  stage.light({ at: V(6, 0, 0), from: tall ? V(-0.5, 1, 0.5) : V(-0.3, 1, 0.6), reach: 74, power: 3.3 });

  return {
    things,
    /** Where a share of the plank (0..1) is on the screen, at rest. */
    along(x, y) {
      const a = stage.toScreen(V(0, 0, 0)), b = stage.toScreen(V(LEN, 0, 0));
      const dx = b.x - a.x, dy = b.y - a.y;
      return ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy);
    },
    spot(id) { const o = things[id]; return o.hang ? V(o.t * LEN - 0.7, -o.L - 1.4, 0) : V(o.home.x, o.home.y, o.home.z); },
    layout({ aspect }) {
      const yaw = aspect > 1.2 ? -24 : -62, tilt = aspect > 1.2 ? 24 : 40;
      const pts = [V(-8.6, 2.6, 1.6), V(-8.6, 0, -1.6), V(LEN + 1.6, 6.2, 0), V(LEN + 1.6, -8, 2.6), V(LEN * 0.4, 7.6, 0), V(2, -4, 2)];
      stage.frame({ points: pts, tilt, yaw, look: V(LEN * 0.4, 0, 0), fov: 30 });
    },
    set({ k, over, landed, lit, out, moved }) {
      const px = 0.05 + k * 0.92;
      goal = { t: px, bend: 0.25 + px ** 1.7 * (over > 0 ? 2.5 : 1.7), tilt: out ? 0 : over ** 0.85 * 0.19, fear: moved && !out ? over : 0 };
      for (const [id, o] of Object.entries(things)) {
        if (!o.on && landed.has(id)) {
          o.on = true;
          o.g.visible = true;
          o.mv.to(o.hang ? { y: 0, z: o.z } : { ...o.home }, { k: o.hang ? 120 : 330, c: o.hang ? 0.6 : 0.86, then: () => { v.tilt += o.hang ? 0.35 : -0.12; v.bend += o.hang ? 3 : 1; stage.wake(); } });
        } else if (o.on && !o.hang) o.mv.to({ y: o.home.y + (lit === id ? 1.1 : 0) }, { k: 260 });
      }
      stage.wake();
    },
  };
}
