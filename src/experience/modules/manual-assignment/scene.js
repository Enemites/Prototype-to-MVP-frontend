// PLATFORM · Manual Assignment, the shelf: dolls that carry their work.
//
// Everybody stands in front of a painted board. The board is as tall as what
// they can carry, so a pile that rises over it is too much; that is all there
// is to read. A block is as tall as it is heavy. What nobody carries lies in the
// open compartment underneath, on its side.

import { THREE, V } from '../native/stage';
import { PAINT, block, enamel, mesh, paint, printed, shade, stamp, steel, wood, write } from '../native/matter';
import { coatOf, makeDoll, makeMachine } from '../native/doll';

const DEP = 3, RAIL = 2, CUB = 3.5, FOOT = 0.7, HEAD = 6.3, TRAY = 0.26;
export const TOP = HEAD + TRAY; // where a pile starts
export const LOW = -(RAIL + CUB + FOOT);
const pale = (hex, k) => `#${new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k).getHexString()}`;

export function buildScene(stage, m) {
  const { scene } = stage;
  const n = m.actors.length;
  const aw = window.innerWidth - (window.innerWidth > 900 ? 60 : 16), ah = window.innerHeight - 242;
  const tall = aw / ah < 1.2;
  const W = tall ? 26 : Math.min(n * 9.4, (23 * aw) / ah);
  const H = tall ? Math.min(46, (W * ah) / aw) : 23;
  const COL = W / n, BW = Math.min(8.6, COL - 0.8);
  const room = H + LOW - TOP - 0.6;
  const most = Math.max(1, ...m.actors.map((a) => a.capacity * 1.1), ...m.actors.map((a) => m.initial.filter((p) => p.at === a.id).reduce((s, p) => s + p.load, 0)));
  const U = Math.max(0.45, Math.min(2.3, room / most)); // how tall one unit of load is
  const high = (load) => Math.max(1.1, load * U - 0.08);
  const cx = (i) => (i - (n - 1) / 2) * COL;

  /* the wall and the shelf */
  const wall = mesh(new THREE.PlaneGeometry(260, 160), enamel('#93a394', { seed: 4, bump: 0.05, rough: 0.9, scratch: 0 }), { cast: false });
  wall.position.set(0, 80, -2.9);
  scene.add(wall);
  const body = enamel('#33524c', { seed: 9, rough: 0.5, bump: 0.02 }), inside = enamel('#1f322e', { seed: 5, rough: 0.8 });
  const rail = mesh(block(240, RAIL, 24, 0.12), body); rail.position.set(0, -RAIL / 2, -9.2);
  const top = mesh(new THREE.PlaneGeometry(240, 6.2).rotateX(-Math.PI / 2), wood({ light: '#cfa87a', dark: '#9a6f45', ring: 0.8, seed: 6 }), { cast: false }); top.position.set(0, 0.012, -0.42);
  const base = mesh(block(240, 6, 6.4, 0.12), body); base.position.set(0, LOW + FOOT - 3, -0.4);
  const back = mesh(new THREE.PlaneGeometry(240, CUB + 2), inside, { cast: false }); back.position.set(0, -RAIL - CUB / 2, -14);
  const bed = mesh(new THREE.PlaneGeometry(240, 18).rotateX(-Math.PI / 2), inside, { cast: false }); bed.position.set(0, LOW + FOOT + 0.01, -5);
  scene.add(rail, top, base, back, bed);

  /* one place per actor: a board, a doll, a name on the edge of the shelf */
  const seats = m.actors.map((a, i) => {
    const doll = a.kind === 'person' ? makeDoll(a, i) : makeMachine(a.kind, a.glyph, i, a.capacity === 0);
    doll.g.position.set(cx(i), 0, 0);
    const tray = mesh(block(BW + 0.24, TRAY, DEP + 0.3, 0.1), wood({ light: '#c79a68', dark: '#90633a', seed: i + 3 }));
    tray.position.y = HEAD + TRAY / 2;
    doll.g.add(tray);
    scene.add(doll.g);
    const plate = mesh(block(COL - 0.5, 1.5, 0.16, 0.07), enamel('#f6f5ef', { seed: i, rough: 0.5, bump: 0.006, scratch: 0.3 }));
    plate.position.set(cx(i), -RAIL / 2, 2.84);
    const name = new THREE.Mesh(new THREE.PlaneGeometry(COL - 0.5, 1.5), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, map: printed(COL - 0.5, 1.5, (g, w, h) => write(g, a.name, w / 2, h / 2, { w: w - 0.4, h: h - 0.16, rows: 2, max: 0.98, min: 0.5, align: 'center', lead: 0.96 }), { res: 70 }) }));
    name.position.set(cx(i), -RAIL / 2, 2.925);
    scene.add(plate, name);
    const board = new THREE.Group();
    scene.add(board);
    return { a, i, doll, board, lean: stage.mover(doll.g), turn: stage.mover(doll.b), k: null };
  });

  /* a block: bare wood with its picture burnt in, red when it is too much */
  const bits = {};
  const red = paint(PAINT.red, { seed: 3, rough: 0.5 });
  const make = (p) => {
    const t = m.task[p.aid];
    const h = high(p.load);
    const g = new THREE.Group();
    const bare = wood({ light: '#ecd0a1', dark: '#bd8d56', ring: 1.3, seed: t.index * 2.3 + 1, bump: 0.02 });
    const b = mesh(block(BW, h, DEP, 0.16), bare);
    g.add(b);
    const locked = m.locked.has(p.aid);
    const show = (w, hh) => printed(w, hh, (c) => {
      const ink = '#2a1709';
      const name = !tall;
      const s = Math.min(hh * 0.74, 2.5, w * 0.5);
      const x = name ? 0.4 : (w - s) / 2;
      stamp(c, t.glyph, x, (hh - s) / 2, s, ink);
      if (name) write(c, t.label, x + s + 0.35, hh / 2, { w: w - s - x - 0.75 - (locked ? 1.1 : 0), rows: hh > 2.1 ? 2 : 1, max: 1.04, min: 0.6, color: ink, weight: 750 });
      if (locked) stamp(c, 'lock', w - 1.25, hh / 2 - 0.5, 1, ink);
      if (t.splittable) { c.strokeStyle = ink; c.lineWidth = 0.08; c.setLineDash([0.22, 0.16]); for (const [y0, y1] of [[0, hh * 0.13], [hh * 0.87, hh]]) { c.beginPath(); c.moveTo(w / 2, y0); c.lineTo(w / 2, y1); c.stroke(); } }
    }, { res: 48 });
    const print = (w, hh) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.75, map: show(w, hh), polygonOffset: true, polygonOffsetFactor: -2 })); q.receiveShadow = true; return q; };
    const f = print(BW, h); f.position.z = DEP / 2 + 0.006;
    const u = print(BW, DEP); u.rotation.x = Math.PI / 2; u.position.y = -h / 2 - 0.006;
    g.add(f, u);
    if (locked) { const s = mesh(block(0.34, h + 0.08, DEP + 0.08, 0.05), steel('#7d8488')); s.position.x = -BW / 2 + 0.3; g.add(s); }
    scene.add(g);
    return { load: p.load, h, g, b, bare, u, f, mv: stage.mover(g, { x: 0, y: H, z: 0 }), fresh: true };
  };
  const free = (o) => { scene.remove(o.g); o.g.traverse((q) => { q.geometry?.dispose(); if (q.material && q.material !== red) { q.material.map?.dispose(); q.material.dispose(); } }); };

  /* where a block would land */
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, roughness: 0.9 }));
  ghost.visible = false;
  scene.add(ghost);

  stage.light({ at: V(0, 6, 0), from: V(-0.62, 0.8, 0.9), reach: 58, power: 2.5 });
  scene.background.set('#93a394');

  const api = {
    COL, BW, U, W, cx, tall,
    /** Where every block belongs, from the numbers alone. */
    place(d) {
      const out = {};
      m.actors.forEach((a, i) => {
        const s = d.stats[a.id];
        const lean = s.status === 'over' ? (i < n / 2 ? -1 : 1) * Math.min(0.06, 0.024 + (s.util - 1) * 0.05) : 0;
        let y = TOP;
        [...s.pieces].sort((p, q) => q.load - p.load).forEach((p, j) => {
          const h = high(p.load), mid = y + h / 2 + 0.01;
          const hot = a.capacity * U + TOP < y + h - 0.12;
          out[p.pid] = { x: cx(i) - Math.sin(lean) * mid, y: Math.cos(lean) * mid, z: 0, rx: 0, ry: Math.sin(i * 3.1 + j * 1.7) * 0.03, rz: lean, s: 1, h, hot };
          y += h + 0.04;
        });
      });
      const k = d.pool.length;
      const step = Math.min(BW + 0.5, (W - 0.4) / Math.max(1, k)), s = Math.min(1, (step - 0.2) / BW);
      d.pool.forEach((p, j) => { const h = high(p.load); out[p.pid] = { x: (j - (k - 1) / 2) * step, y: LOW + FOOT + (DEP / 2) * s + 0.02, z: 2.5 - (h / 2) * s, rx: -Math.PI / 2, ry: 0, rz: 0, s, h, low: true }; });
      return out;
    },
    /** The rectangle on the screen that a block covers. */
    rect(q) {
      const w = (BW / 2) * q.s, h = q.low ? (DEP / 2) * q.s : q.h / 2, z = q.low ? 2.5 : DEP / 2;
      const a = stage.toScreen(V(q.x - w, q.y + h, z)), b = stage.toScreen(V(q.x + w, q.y - h, z));
      return { left: (a.x + b.x) / 2, top: (a.y + b.y) / 2, width: b.x - a.x, height: b.y - a.y };
    },
    /** Who, or what, a point on the screen belongs to. */
    who(x, y) {
      const p = stage.onPlane(x, y, 1.5, V(0, 0, 1));
      if (!p) return null;
      return p.y < -RAIL ? 'floor' : m.actors[Math.max(0, Math.min(n - 1, Math.floor(p.x / COL + n / 2)))].id;
    },
    layout() {
      const pts = [];
      for (const x of [-W / 2, W / 2]) for (const y of [LOW + 0.1, H + LOW]) pts.push(V(x, y, 2.6));
      stage.frame({ points: pts, tilt: tall ? 7 : 9, look: V(0, H / 2 + LOW, 0), fov: 22 });
      // the boards stand behind the piles: put their tops where the eye meets the pile
      const c = stage.cam.position;
      seats.forEach(({ a, i, board }) => {
        board.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
        board.clear();
        const zb = -1.86, t = (zb - c.z) / (DEP / 2 - c.z);
        const h = Math.max(TOP - 1.6, c.y + t * (TOP + a.capacity * U - c.y));
        const coat = a.capacity === 0 ? '#a5a8a4' : a.kind === 'person' ? coatOf(i) : a.kind === 'bot' ? '#9fb0ae' : PAINT.slate;
        const b = mesh(block(COL - 0.3, h, 0.8, 0.14), paint(pale(coat, 0.06), { seed: i + 4, rough: 0.6, axis: 'y' }));
        b.position.set(cx(i), h / 2, zb - 0.4);
        const w = COL - 0.3;
        const lines = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.8, map: printed(w, h, (g) => {
          if (!a.capacity) return;
          g.fillStyle = '#fbfaf5';
          g.fillRect(0, 0.18, w, 0.42);
          for (let k = 1; k < a.capacity; k++) { const y = 0.4 + k * U; if (y < h - 5) { g.fillRect(0, y, k % 5 ? 0.42 : 0.8, 0.09); g.fillRect(w - (k % 5 ? 0.42 : 0.8), y, 0.8, 0.09); } }
        }, { res: 30 }) }));
        lines.receiveShadow = true;
        lines.position.set(cx(i), h / 2, zb + 0.012);
        board.add(b, lines);
      });
    },
    set({ d, held, hand, hover, may, no, bad, done }) {
      const at = this.place(d);
      for (const [pid, o] of Object.entries(bits)) { const p = d.pieces.find((q) => q.pid === pid); if (!p || p.load !== o.load) { free(o); delete bits[pid]; } }
      d.pieces.forEach((p, j) => {
        const o = (bits[p.pid] ??= make(p));
        const q = at[p.pid];
        const want = q.hot || bad.has(p.pid) ? red : o.bare;
        if (o.b.material !== want) o.b.material = want;
        o.u.visible = !!q.low;
        o.f.visible = !q.low || held === p.pid;
        if (o.fresh) { o.fresh = false; o.mv.jump({ x: q.x, y: q.y + (q.low ? 0 : 9 + j * 1.4), z: q.low ? 12 : q.z, rx: q.rx, ry: q.ry, rz: 0, s: q.s }); o.g.visible = true; }
        const pose = { x: q.x, y: q.y, z: q.z, rx: q.rx, ry: q.ry, rz: q.rz, s: q.s };
        if (held === p.pid && hand) o.mv.to({ x: hand.x, y: hand.y + o.h / 2, z: 4.4, rx: 0, ry: 0, rz: Math.max(-0.16, Math.min(0.16, -(hand.vx ?? 0) * 0.06)), s: 1 }, { k: 900 });
        else if (held === p.pid) o.mv.to({ ...pose, z: q.z + (q.low ? 1.6 : 2.2), y: q.y + 0.35, rz: q.rz }, { k: 380 });
        else { const g = o.mv.goal; if (Object.keys(pose).some((k) => Math.abs(g[k] - pose[k]) > 0.0005)) o.mv.to(pose, { k: q.low ? 240 : 300, c: 0.96 }); }
      });
      seats.forEach((s) => {
        const st = d.stats[s.a.id];
        const cant = may?.[s.a.id]?.reject, can = may?.[s.a.id]?.next;
        const lean = st.status === 'over' ? (s.i < n / 2 ? -1 : 1) * Math.min(0.06, 0.024 + (st.util - 1) * 0.05) : 0;
        const key = `${lean.toFixed(3)}|${!!cant}|${!!can}|${no === s.a.id}|${done}`;
        if (key === s.k) return;
        const was = s.k; s.k = key;
        s.lean.to({ rz: lean }, { k: 300, c: 0.96 });
        s.turn.to({ ry: cant ? Math.PI : 0, z: 0 }, { k: 130, c: 0.9 });
        if (was && can && !was.split('|')[2].includes('true')) s.turn.push('y', 9);
        if (no === s.a.id) s.turn.push('ry', 9);
        if (done) s.turn.push('y', 14);
      });
      const r = hover && hover !== 'floor' && may?.[hover]?.preview;
      const q = r && this.place(r)[held];
      ghost.visible = !!q;
      if (q) { ghost.position.set(q.x, q.y, 0); ghost.scale.set(BW + 0.1, q.h, DEP + 0.1); ghost.rotation.z = q.rz; ghost.material.color.set(q.hot ? '#d2362a' : '#ffffff'); }
      stage.wake();
    },
  };
  return api;
}
