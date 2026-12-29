// PLATFORM · Bot Council, the board: everybody stands on their own ground.
//
// A printed game board. Each adviser has a field in the colour of their coat;
// where two of them could meet there is a place on the line between. You are the
// blue doll and you start in the middle. Whoever agrees with where you stand
// turns to you, whoever does not shows you their back.

import { THREE, V } from '../native/stage';
import { block, enamel, mesh, paper, printed, shade, slab, stamp, wood, write } from '../native/matter';
import { TALL, coatOf, makeDoll } from '../native/doll';

const mixed = (hex, k) => `#${new THREE.Color(hex).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#101418'), Math.abs(k)).getHexString()}`;

export function buildScene(stage, { people, syntheses, allowed }) {
  const { scene } = stage;
  const tall = window.innerHeight > window.innerWidth;
  const n = people.length;
  const RX = tall ? Math.max(8.6, n * 2.35) : Math.min(18, Math.max(12, n * 4.2)), RZ = tall ? 11.5 : 8.6; // where they stand
  const W = RX * 2 + 6.4, D = tall ? 30 : 25.6;
  const C = { x: 0, z: tall ? 7.2 : 4.4 }; // where you start
  const span = Math.PI * (tall ? 0.98 : 1.06);
  const ang = (i) => -Math.PI / 2 + (n > 1 ? (i / (n - 1) - 0.5) * span * (1 - 0.42 / n) : 0);
  const at = {};
  people.forEach((a, i) => { const t = ang(i); at[a.id] = { x: C.x + Math.cos(t) * RX, z: C.z + Math.sin(t) * RZ * (tall ? 1.12 : 0.9) - (tall ? 1.6 : 0.4), t, i }; });
  const cutAt = (i) => (ang(i) + ang(i + 1)) / 2;
  for (const s of syntheses) {
    const [p, q] = s.pair.map((id) => at[id]);
    const lo = Math.min(p.i, q.i), hi = Math.max(p.i, q.i);
    const t = hi - lo === 1 ? cutAt(lo) : (p.t + q.t) / 2;
    const k = hi - lo > 1 ? 0.46 : tall ? 0.6 : 0.78 + Math.abs(Math.cos(t)) * 0.16;
    at[s.id] = { x: C.x + Math.cos(t) * RX * k, z: C.z + Math.sin(t) * RZ * k * (tall ? 1.05 : 1), t };
  }
  const zEnd = D / 2 - (tall ? 3.2 : 2.4);
  at.reject_all = { x: -W / 2 + 4.7, z: zEnd };
  at.defer = { x: W / 2 - 4.7, z: zEnd };
  const exits = [['reject_all', 'ban', 'Tolak semua'], ['defer', 'hourglass', 'Tunda']].filter(([id]) => allowed.has(id));

  const desk = mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), wood({ light: '#a9825a', dark: '#7b5636', planks: 12, ring: 0.6, seed: 8, gap: 0.08, bump: 0.04 }), { cast: false });
  desk.position.y = -0.55;
  scene.add(desk);
  const face = printed(W, D, (g, w, h) => {
    g.save();
    g.translate(w / 2, h / 2);
    // fields: from the middle to the rim, one per person
    people.forEach((a, i) => {
      const a0 = i === 0 ? Math.PI * 0.86 - Math.PI * 2 : cutAt(i - 1), a1 = i === n - 1 ? Math.PI * 0.14 : cutAt(i);
      g.fillStyle = a.coatColor;
      g.beginPath(); g.moveTo(C.x, C.z);
      for (let t = a0; t <= a1 + 0.001; t += (a1 - a0) / 24) g.lineTo(C.x + Math.cos(t) * 60, C.z + Math.sin(t) * 60);
      g.fill();
      // steps towards them, lighter and lighter
      g.save(); g.clip();
      [[1.42, 0.12], [1.02, 0.22], [0.56, 0.34]].forEach(([k, m]) => { g.fillStyle = mixed(a.coatColor, m); g.beginPath(); g.ellipse(C.x, C.z, RX * k, RZ * k, 0, 0, 7); g.fill(); });
      g.restore();
    });
    // the lines between the fields
    g.strokeStyle = '#f7f5ee'; g.lineWidth = 0.2;
    for (let i = 0; i < n - 1; i++) { const t = cutAt(i); g.beginPath(); g.moveTo(C.x, C.z); g.lineTo(C.x + Math.cos(t) * 60, C.z + Math.sin(t) * 60); g.stroke(); }
    // your side of the board
    g.fillStyle = '#ece9de';
    g.beginPath(); g.moveTo(C.x, C.z);
    for (let t = Math.PI * 0.14; t <= Math.PI * 0.861; t += Math.PI * 0.03) g.lineTo(C.x + Math.cos(t) * 60, C.z + Math.sin(t) * 60);
    g.fill();
    g.fillStyle = '#ece9de'; g.beginPath(); g.arc(C.x, C.z, 2.7, 0, 7); g.fill();
    g.strokeStyle = '#1f63c9'; g.lineWidth = 0.28; g.beginPath(); g.arc(C.x, C.z, 2.15, 0, 7); g.stroke();
    // a place between two people; if they are not neighbours, a path from both
    for (const s of syntheses) {
      const p = at[s.id];
      if (Math.abs(at[s.pair[0]].i - at[s.pair[1]].i) > 1) {
        g.strokeStyle = '#f7f5ee'; g.lineWidth = 0.2; g.setLineDash([0.5, 0.4]);
        for (const q of s.pair) { g.beginPath(); g.moveTo(at[q].x, at[q].z); g.lineTo(p.x, p.z); g.stroke(); }
        g.setLineDash([]);
      }
      g.fillStyle = '#f7f5ee'; g.beginPath(); g.arc(p.x, p.z, 1.95, 0, 7); g.fill();
      g.fillStyle = '#15191b'; g.beginPath(); g.arc(p.x, p.z, 1.68, 0, 7); g.fill();
      stamp(g, 'hand', p.x - 1.12, p.z - 1.12, 2.24, '#f7f5ee');
    }
    // names, printed in front of their feet
    people.forEach((a) => {
      const p = at[a.id];
      write(g, a.name, p.x, p.z + 2.62, { w: Math.min(6.6, (W / n) * 1.05), max: 1.7, min: 0.9, color: '#ffffff', align: 'center' });
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 0.13; g.beginPath(); g.arc(p.x, p.z, 1.62, 0, 7); g.stroke();
    });
    for (const [id, icon, word] of exits) {
      const p = at[id];
      g.fillStyle = '#15191b'; g.beginPath(); g.roundRect(p.x - 3.7, p.z - 1.75, 7.4, 3.5, 0.5); g.fill();
      stamp(g, icon, p.x - 3.2, p.z - 0.95, 1.9, '#f7f5ee');
      write(g, word, p.x - 0.95, p.z, { w: 4.4, rows: 2, max: 1.35, min: 0.8, color: '#f7f5ee' });
    }
    g.restore();
  }, { res: Math.min(64, 2000 / Math.max(W, D)) });
  const board = mesh(slab(W, D, 0.5, 0.35), [paper('#ffffff', { map: face, rough: 0.55, seed: 4, bump: 0.004 }), paper('#d9d2c0', { seed: 6 })]);
  board.position.y = -0.52;
  const bs = shade(W, D, 0.7); bs.position.y = -0.535;
  scene.add(board, bs);
  // folded in half, like every board that came out of a box
  const fold = mesh(new THREE.BoxGeometry(0.05, 0.02, D), new THREE.MeshStandardMaterial({ color: '#1a1d20', transparent: true, opacity: 0.35, roughness: 1 }), { cast: false });
  fold.position.y = -0.015;
  scene.add(fold);

  /* on the table beside it: the lid of the box and two dice */
  const lid = mesh(block(17, 2.4, 22, 0.25), enamel('#20415f', { rough: 0.5, scratch: 0.3 }));
  lid.position.set(-W / 2 - 13, 0.65, -2); lid.rotation.y = 0.12;
  const ls = shade(17, 22, 0.7); ls.position.set(-W / 2 - 13, -0.53, -2); ls.rotation.y = 0.12;
  scene.add(lid, ls);

  /* the dolls */
  const dolls = people.map((a, i) => {
    const d = makeDoll(a, i);
    const p = at[a.id];
    d.g.position.set(p.x, 0, p.z);
    scene.add(d.g);
    const look = Math.atan2(C.x - p.x, C.z - p.z);
    return { a, d, look, body: stage.mover(d.b, { ry: look * 0.45, y: 9 }), i };
  });
  dolls.forEach((q, i) => q.body.to({ y: 0 }, { k: 260, delay: 0.1 + i * 0.09 }));
  const you = makeDoll('you');
  scene.add(you.g);
  const mine = stage.mover(you.g, { x: C.x, z: C.z, y: 0 });
  const turn = stage.mover(you.b, { ry: Math.PI });
  const ring = mesh(new THREE.TorusGeometry(1.75, 0.13, 12, 48).rotateX(Math.PI / 2), enamel('#ffffff', { rough: 0.3, scratch: 0 }), { cast: false });
  ring.position.y = 0.06; ring.visible = false;
  scene.add(ring);

  stage.light({ from: V(-0.4, 1, -0.2) });

  /** Beside someone, a step towards the middle: near enough to hear them. */
  const beside = (id) => { const p = at[id]; const L = Math.hypot(C.x - p.x, C.z - p.z); const side = p.x > 0.5 ? -1 : 1; return { x: p.x + ((C.x - p.x) / L) * 2.5 + side * 1.9, z: p.z + ((C.z - p.z) / L) * 2.6 + 0.7 }; };
  let was = null;
  return {
    at, D, W, TALL,
    placeOf: (spot) => (!spot ? C : people.some((a) => a.id === spot) ? beside(spot) : spot === 'reject_all' || spot === 'defer' ? { x: at[spot].x, z: at[spot].z - 2.9 } : at[spot]),
    layout() {
      const pts = [];
      for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) pts.push(V(x, 0, z));
      people.forEach((a) => pts.push(V(at[a.id].x, TALL, at[a.id].z)));
      stage.frame({ points: pts, tilt: tall ? 52 : 47, fov: 26, fill: 1.0 });
    },
    set({ spot, mood, done }) {
      const key = `${spot}|${done}`;
      if (key === was) return;
      was = key;
      const p = this.placeOf(spot);
      const from = { x: mine.now.x, z: mine.now.z };
      const far = Math.hypot(p.x - from.x, p.z - from.z);
      mine.to({ x: p.x, z: p.z }, { k: 130, c: 0.95 });
      if (far > 0.5) mine.push('y', Math.min(34, 14 + far * 1.6));
      const target = people.find((a) => a.id === spot);
      turn.to({ ry: target ? Math.atan2(at[spot].x - p.x, at[spot].z - p.z) : spot === 'reject_all' || spot === 'defer' ? 0 : Math.PI }, { k: 120 });
      for (const q of dolls) {
        const k = mood?.[q.a.id]; // 1 = with you, 0 = does not mind, -1 = against
        const here = at[q.a.id];
        const face = Math.atan2(p.x - here.x, p.z - here.z);
        const with_ = q.a.id === spot || k > 0.5;
        const ry = k == null ? q.look * 0.45 : k < -0.12 ? face + Math.PI * (face > 0 ? -1 : 1) : with_ ? face : face * 0.5 + (q.i % 2 ? 0.7 : -0.7);
        q.body.to({ ry, rx: 0 }, { k: 90, c: 0.9, delay: q.a.id === spot ? 0 : 0.12 + Math.abs(q.i - (people.indexOf(target) + 1 || q.i)) * 0.05 });
        if (with_ && (k != null || done)) q.body.push('y', done ? 26 : 14);
      }
    },
  };
}
export { coatOf };
