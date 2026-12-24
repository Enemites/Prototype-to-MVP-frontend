// PLATFORM · Spatial: the miniatures.
//
// Every model is built from a few chunky parts around its own foot. Walls and
// stone are the same for everyone; roofs, bands and flags are a separate part
// that takes the owner's colour, so a place that changes hands repaints itself.
//   BUILD[model]()  → { base, own, glow, top, spin? }   places
//   piece(type)     → { base, own, tall, rotors? }      teams

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { tint } from './props';

const WALL = ['#f0dfbd', '#fff6e2'];
const STONE = ['#a99c88', '#d9cdb6'];
const WOOD = ['#8a5c38', '#b98352'];
const DARK = '#4a4038';
const PANE = '#5c7590';

/** Collects parts by what they are made of. */
class Kit {
  constructor() {
    this.parts = { base: [], own: [], glow: [] };
  }
  add(kind, geo, color, o = {}) {
    if (o.turn) geo.rotateY(o.turn);
    geo.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    if (o.spin) geo.rotateY(o.spin);
    const [lo, hi] = Array.isArray(color) ? color : [color, color];
    this.parts[kind].push(tint(geo, lo, { low: o.low ?? 0.74, top: hi }));
    return this;
  }
  box(w, h, d, color, o = {}) {
    const r = Math.min(o.round ?? 1.6, w / 3, h / 3, d / 3);
    return this.add(o.kind ?? 'base', new RoundedBoxGeometry(w, h, d, 1, r).translate(0, h / 2, 0), color, o);
  }
  /** a pitched roof, its ridge along x */
  gable(w, h, d, o = {}) {
    const g = new THREE.BufferGeometry();
    const a = w / 2;
    const b = d / 2;
    const t = o.thick ?? 3;
    const P = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], [-a, 0, -b], [a, 0, -b], [-a, -t, b], [a, -t, b], [-a, -t, -b], [a, -t, -b]];
    const F = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [6, 7, 1], [6, 1, 0], [9, 8, 4], [9, 4, 5], [7, 9, 5], [7, 5, 1], [1, 5, 2], [8, 6, 0], [8, 0, 4], [0, 3, 4]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(F.flat().flatMap((i) => P[i]), 3));
    g.computeVertexNormals();
    return this.add('own', g, o.color ?? ['#d8d8d8', '#ffffff'], { ...o, low: 0.84 });
  }
  hip(w, h, d, o = {}) {
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).translate(0, h / 2, 0).toNonIndexed();
    g.computeVertexNormals();
    return this.add(o.kind ?? 'own', g, o.color ?? ['#d0d0d0', '#ffffff'], { ...o, low: 0.84 });
  }
  tube(r0, r1, h, n, color, o = {}) {
    return this.add(o.kind ?? 'base', new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0), color, o);
  }
  cone(r, h, n, color, o = {}) {
    return this.add(o.kind ?? 'base', new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0), color, o);
  }
  ball(r, color, o = {}) {
    return this.add(o.kind ?? 'base', new THREE.IcosahedronGeometry(r, 1).scale(1, o.squash ?? 1, 1), color, o);
  }
  pane(w, h, o = {}) {
    return this.add('glow', new THREE.BoxGeometry(w, h, 1.2).translate(0, h / 2, 0), PANE, { ...o, low: 1 });
  }
  house(w, h, d, r, o = {}) {
    const inner = new Kit();
    inner.box(w, h, d, WALL);
    inner.gable(w + 5, r, d + 6, { y: h });
    // the gable's wall, filled in
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w - 1, r * 0.92, d - 1).translate(0, h + r * 0.46, 0);
    inner.add('base', g, WALL[1]);
    inner.box(w * 0.22, h * 0.62, 1.6, DARK, { z: d / 2, x: -w * 0.2, round: 0.4 });
    inner.pane(w * 0.2, h * 0.3, { z: d / 2 + 0.2, x: w * 0.2, y: h * 0.4 });
    inner.pane(d * 0.26, h * 0.3, { z: w / 2 + 0.2, y: h * 0.4, spin: Math.PI / 2 });
    return this.put(inner, o);
  }
  put(kit, o = {}) {
    for (const k of Object.keys(kit.parts))
      for (const g of kit.parts[k]) {
        if (o.scale) g.scale(o.scale, o.scale, o.scale);
        if (o.turn) g.rotateY(o.turn);
        g.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0);
        this.parts[k].push(g);
      }
    return this;
  }
  done(more = {}) {
    const out = { ...more };
    for (const k of Object.keys(this.parts)) out[k] = this.parts[k].length ? mergeGeometries(this.parts[k]) : null;
    return out;
  }
}

const tree = (k, x, z, s = 1) => {
  k.tube(1.3 * s, 1 * s, 5 * s, 5, '#80573a', { x, z });
  k.ball(5.4 * s, ['#4f9440', '#a6cf56'], { x, z, y: 9 * s, low: 0.8 });
};
const crate = (k, x, z, s = 7, turn = 0) => k.box(s, s, s, WOOD, { x, z, turn, round: 0.8 });

export const BUILD = {
  // the heart of a side: a keep with a great hall
  hub() {
    const k = new Kit();
    k.box(56, 24, 34, WALL, { x: 8, z: -4 });
    k.box(60, 4, 38, STONE, { x: 8, z: -4 });
    k.gable(63, 17, 42, { x: 8, y: 24, z: -4 });
    k.add('base', new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(56, 15, 32).translate(8, 31, -4), WALL[1]);
    for (const x of [-10, 8, 26]) {
      k.box(13, 16, 2.4, STONE, { x, z: 13.2, round: 0.6 });
      k.box(10, 13.5, 3, DARK, { x, z: 13.4, round: 0.4 });
      k.box(14, 2.2, 6, ['#dddddd', '#ffffff'], { kind: 'own', x, z: 15, y: 16.5, round: 0.6 });
    }
    // tower with the banner
    k.box(20, 46, 20, STONE, { x: -30, z: -2 });
    k.box(24, 5, 24, STONE, { x: -30, z: -2, y: 44 });
    k.hip(25, 19, 25, { x: -30, z: -2, y: 49 });
    k.pane(5, 8, { x: -30, z: 8.2, y: 30 });
    k.pane(5, 8, { x: -30, z: 8.2, y: 15 });
    k.box(17, 13, 20, WALL, { x: 45, z: 2 });
    k.hip(21, 9, 24, { x: 45, z: 2, y: 13 });
    crate(k, -13, 26, 7);
    crate(k, -5, 27, 6, 0.4);
    crate(k, -12, 26, 5, 0.7);
    k.tube(3.6, 3.6, 8, 8, WOOD, { x: 38, z: 25 });
    k.tube(3.6, 3.6, 8, 8, WOOD, { x: 46, z: 23 });
    return k.done({ top: 74, flag: [-30, 66, -2], r: 60 });
  },
  city() {
    const k = new Kit();
    const block = (x, z, w, h, d, cap) => {
      k.box(w + 3, 4, d + 3, STONE, { x, z });
      k.box(w, h, d, WALL, { x, z });
      if (cap === 'hip') k.hip(w + 4, 12, d + 4, { x, z, y: h });
      else {
        k.box(w + 3, 5, d + 3, ['#dddddd', '#ffffff'], { kind: 'own', x, z, y: h - 1, round: 1.2 });
        k.box(w * 0.5, 5, d * 0.5, STONE, { x, z, y: h + 3 });
      }
      for (let y = 8; y < h - 7; y += 8.5) {
        k.pane(w * 0.72, 3.4, { x, z: z + d / 2 + 0.2, y });
        k.add('glow', new THREE.BoxGeometry(1.2, 3.4, d * 0.72).translate(x + w / 2 + 0.2, y + 1.7, z), PANE, { low: 1 });
      }
    };
    block(-4, -12, 21, 66, 19);
    block(-28, -4, 18, 42, 18, 'hip');
    block(20, -8, 18, 50, 18);
    block(38, 6, 16, 28, 17, 'hip');
    block(-14, 16, 17, 20, 13);
    block(10, 17, 20, 15, 13);
    tree(k, -36, 17);
    tree(k, 30, 24, 0.9);
    return k.done({ top: 82, flag: [-4, 72, -12], r: 58 });
  },
  town() {
    const k = new Kit();
    k.house(22, 14, 17, 11, { x: -28, z: 6, turn: 0.25 });
    k.house(20, 15, 16, 11, { x: 6, z: -20, turn: -0.12 });
    k.house(19, 12, 15, 10, { x: 32, z: 2, turn: -0.35 });
    k.house(17, 11, 14, 9, { x: 12, z: 21, turn: 0.1 });
    k.box(13, 32, 13, WALL, { x: -10, z: -12 });
    k.box(15, 3, 15, STONE, { x: -10, z: -12, y: 31 });
    k.hip(16, 23, 16, { x: -10, z: -12, y: 34 });
    k.pane(4, 6, { x: -10, z: -5.3, y: 21 });
    tree(k, -12, 24, 0.9);
    tree(k, 32, -18);
    return k.done({ top: 60, flag: [-10, 56, -12], r: 52 });
  },
  village() {
    const k = new Kit();
    k.house(20, 12, 15, 10, { x: -20, z: 9, turn: 0.3 });
    k.house(18, 11, 14, 9, { x: 14, z: 15, turn: -0.2 });
    // windmill
    k.tube(9, 6, 29, 8, WALL, { x: 6, z: -12 });
    k.cone(8.4, 10, 8, ['#d0d0d0', '#ffffff'], { kind: 'own', x: 6, z: -12, y: 29 });
    k.box(4.4, 7, 1.6, DARK, { x: 6, z: -3.4 });
    k.tube(5, 4.4, 6, 8, ['#d8a93f', '#f3d071'], { x: -30, z: -10 });
    k.cone(4.6, 5, 8, ['#d8a93f', '#f3d071'], { x: -30, z: -10, y: 6 });
    tree(k, 32, 1, 0.95);
    tree(k, -16, -18, 1.1);
    const s = new Kit();
    for (let i = 0; i < 4; i++) {
      const g = new THREE.BoxGeometry(4.4, 18, 0.9).translate(1.2, 11, 0).rotateZ((i * Math.PI) / 2);
      s.add('own', g, ['#eeeeee', '#ffffff'], { low: 1 });
    }
    s.add('base', new THREE.CylinderGeometry(1.8, 1.8, 4, 6).rotateX(Math.PI / 2), WOOD);
    return k.done({ top: 44, flag: null, r: 48, spin: { ...s.done(), at: [6, 27, -4], axis: 'z', speed: 0.9 } });
  },
  market() {
    const k = new Kit();
    k.box(40, 19, 24, WALL, { z: -12 });
    k.hip(47, 16, 31, { y: 19, z: -12 });
    k.box(13, 9, 11, WALL, { y: 27, z: -12 });
    k.hip(17, 10, 15, { y: 36, z: -12 });
    k.box(9, 12, 2, DARK, { z: 0.4 });
    for (const x of [-13, 13]) k.pane(6, 6, { x, z: 0.2, y: 7 });
    // striped stalls
    const stall = (x, z, turn) => {
      const s = new Kit();
      s.box(20, 7, 9, WOOD, { round: 0.8 });
      for (const a of [-9, 9]) for (const b of [-5, 5]) s.box(1.4, 15, 1.4, WOOD, { x: a, z: b, round: 0.3 });
      for (let i = 0; i < 5; i++) {
        const g = new THREE.BoxGeometry(4.8, 1.4, 15).rotateX(0.32).translate(-9.6 + i * 4.8, 16, 1);
        s.add(i % 2 ? 'base' : 'own', g, '#ffffff', { low: 1 });
      }
      for (const [a, c] of [[-6, '#e8762c'], [0, '#7cb342'], [6, '#f2c744']]) s.ball(2.8, c, { x: a, y: 8, z: 1 });
      k.put(s, { x, z, turn });
    };
    stall(-29, 14, 0.35);
    stall(2, 23, 0);
    stall(31, 12, -0.35);
    return k.done({ top: 54, flag: [0, 45, -12], r: 54 });
  },
  tower() {
    const k = new Kit();
    k.tube(17, 13, 18, 8, STONE, {});
    k.tube(12, 9, 40, 8, WALL, { y: 16 });
    k.tube(12.3, 11, 9, 8, ['#dddddd', '#ffffff'], { kind: 'own', y: 26 });
    k.tube(10.3, 9.6, 6, 8, ['#dddddd', '#ffffff'], { kind: 'own', y: 44 });
    k.tube(14, 15, 4, 8, STONE, { y: 56 });
    k.tube(8.5, 8.5, 9, 8, ['#ffd978', '#fff2bf'], { kind: 'glow', y: 60, low: 1 });
    k.cone(14, 13, 8, ['#d0d0d0', '#ffffff'], { kind: 'own', y: 69 });
    k.box(7, 12, 2, DARK, { z: 16 });
    k.house(17, 10, 13, 8, { x: 28, z: 10, turn: -0.3 });
    crate(k, -22, 14, 7, 0.3);
    return k.done({ top: 84, flag: [0, 80, 0], r: 48 });
  },
  radar() {
    const k = new Kit();
    k.box(36, 15, 26, WALL, { x: -12, z: 2 });
    k.box(39, 4, 29, ['#dddddd', '#ffffff'], { kind: 'own', x: -12, z: 2, y: 14 });
    for (const x of [-22, -12, -2]) k.pane(6, 5, { x, z: 15.2, y: 6 });
    k.tube(12, 10, 10, 8, STONE, { x: 22, z: -4 });
    k.tube(4, 3, 20, 6, STONE, { x: 22, z: -4, y: 8 });
    const s = new Kit();
    const dish = new THREE.SphereGeometry(20, 12, 5, 0, Math.PI * 2, 0, 0.95).rotateX(0.93 + Math.PI).translate(0, 14, 14);
    const inside = dish.clone();
    inside.index.array.reverse();
    const n = inside.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    s.add('base', dish, ['#cfd6dd', '#ffffff']);
    s.add('base', inside, ['#e7edf2', '#ffffff']);
    s.add('own', new THREE.TorusGeometry(16.4, 1.5, 5, 22).rotateX(-0.64).translate(0, 7, 4.7), '#ffffff', { low: 1 });
    s.add('own', new THREE.IcosahedronGeometry(3, 1).translate(0, 14, 14), '#ffffff', { low: 1 });
    return k.done({ top: 58, flag: null, r: 48, spin: { ...s.done(), at: [22, 30, -4], axis: 'y', speed: 0.5 } });
  },
  // a fort: four turrets, a wall, a yard
  base() {
    const k = new Kit();
    for (const [x, z, w, d] of [[0, -26, 76, 8], [-36, 0, 8, 50], [36, 0, 8, 50]]) k.box(w, 15, d, STONE, { x, z });
    for (const s of [-1, 1]) k.box(27, 15, 8, STONE, { x: s * 24, z: 25 });
    for (const [x, z] of [[-36, -26], [36, -26], [-36, 25], [36, 25]]) {
      k.tube(9.5, 8.5, 26, 8, STONE, { x, z });
      k.tube(10, 10.5, 4, 8, STONE, { x, z, y: 24 });
      k.cone(11, 13, 8, ['#d0d0d0', '#ffffff'], { kind: 'own', x, z, y: 28 });
    }
    k.box(30, 26, 24, WALL, { z: -6 });
    k.box(34, 4, 28, STONE, { z: -6, y: 25 });
    k.hip(35, 16, 29, { z: -6, y: 29 });
    k.box(10, 14, 2, DARK, { z: 6.4 });
    for (const x of [-10, 10]) k.pane(4, 6, { x, z: 6.2, y: 14 });
    crate(k, -20, 12);
    crate(k, 21, 13, 6, 0.4);
    return k.done({ top: 64, flag: [0, 44, -6], r: 60 });
  },
  // ground that waits for somebody to build
  slot() {
    const k = new Kit();
    k.box(58, 2.4, 42, ['#c9a56c', '#dcbd86'], { round: 1 });
    for (const [x, z] of [[-27, -19], [27, -19], [-27, 19], [27, 19], [0, -19], [0, 19]]) k.box(2.4, 13, 2.4, WOOD, { x, z, round: 0.4 });
    for (const z of [-19, 19]) k.box(54, 1.1, 1.1, '#f5ead0', { z, y: 9, round: 0.2 });
    for (const x of [-27, 27]) k.box(1.1, 1.1, 38, '#f5ead0', { x, y: 9, round: 0.2 });
    for (let i = 0; i < 3; i++) k.box(22, 2.6, 4, WOOD, { x: -10, z: -8 + i * 4.6, y: 2.4, round: 0.4 });
    for (let i = 0; i < 2; i++) k.box(22, 2.6, 4, WOOD, { x: -10, z: -6 + i * 4.6, y: 5, round: 0.4 });
    k.cone(8, 8, 7, ['#b79a72', '#d8bf94'], { x: 14, z: 5, y: 2 });
    return k.done({ top: 26, flag: null, r: 48 });
  },
};

const SKIN = { depot: 'hub', warehouse: 'hub', hub: 'hub', base: 'base', port: 'town', city: 'city', town: 'town', village: 'village', farm: 'village', market: 'market', tower: 'tower', radar: 'radar', slot: 'slot' };
export const modelOf = (x) => (x.kind === 'slot' && !x.owner ? 'slot' : SKIN[x.skin] === 'slot' ? 'hub' : SKIN[x.skin] ?? (x.kind === 'hub' ? 'hub' : 'town'));

// ── teams ─────────────────────────────────────────────────────────────────

export const pieceOf = (u) => (u.glyph === 'truck' ? 'truck' : u.glyph === 'ship' ? 'ship' : u.mobility === 'air' || u.glyph === 'plane' ? 'drone' : 'squad');

export const PIECE = {
  squad() {
    const k = new Kit();
    const man = (x, z, s, flag) => {
      const m = new Kit();
      m.tube(6.4, 3, 17, 9, ['#cfcfcf', '#ffffff'], { kind: 'own' });
      m.tube(7.2, 7.2, 2.6, 9, ['#bdbdbd', '#d8d8d8'], { kind: 'own' });
      m.ball(5.4, ['#f3c79c', '#ffe0bd'], { y: 21 });
      m.add('own', new THREE.SphereGeometry(5.9, 9, 4, 0, Math.PI * 2, 0, 1.12).translate(0, 21.9, -0.8), ['#d8d8d8', '#ffffff'], { low: 0.9 });
      if (flag) {
        m.tube(0.8, 0.8, 44, 5, WOOD, { x: 7.4 });
        m.add('own', new THREE.BoxGeometry(15, 11, 1).translate(15.4, 38, 0), '#ffffff', { low: 1 });
      }
      m.tube(5, 4.4, 2.2, 9, '#fff6e2', { y: 14.4 });
      k.put(m, { x, z, scale: s, y: 3 });
    };
    k.tube(27, 25, 4, 22, ['#e9dcc0', '#fffaf0'], {});
    k.tube(27.8, 27.8, 2, 22, '#ffffff', { kind: 'own' });
    man(0, 6, 1.12, true);
    man(-14, -5, 0.94);
    man(11, -9, 0.94);
    return k.done({ tall: 50 });
  },
  truck() {
    const k = new Kit();
    k.box(19, 5, 44, DARK, { y: 5 });

    k.box(21, 22, 28, ['#d8d8d8', '#ffffff'], { kind: 'own', y: 9, z: -8 });
    k.box(22, 3, 29, '#ffffff', { y: 21, z: -8, round: 0.8 });
    k.box(19, 17, 13, ['#f4efe4', '#ffffff'], { y: 8, z: 14, round: 2.6 });
    k.add('glow', new THREE.BoxGeometry(15, 6, 1.4).translate(0, 18, 20.6), PANE, { low: 1 });
    for (const x of [-9.5, 9.5]) for (const z of [-14, 13]) k.add('base', new THREE.CylinderGeometry(5.4, 5.4, 4, 10).rotateZ(Math.PI / 2).translate(x, 5.4, z), '#2f2a26');
    return k.done({ tall: 34 });
  },
  drone() {
    const k = new Kit();
    k.box(15, 8, 25, ['#d8d8d8', '#ffffff'], { kind: 'own', round: 3 });
    k.box(9, 5, 11, '#2f3a48', { y: 6, z: 5, round: 2 });
    for (const a of [Math.PI / 4, -Math.PI / 4]) k.box(50, 2.6, 3.4, '#f4efe4', { y: 4, turn: a, round: 0.6 });
    const rotors = [];
    for (const [x, z] of [[-17.6, -17.6], [17.6, -17.6], [-17.6, 17.6], [17.6, 17.6]]) {
      k.tube(3, 3, 6, 7, DARK, { x, z, y: 3 });
      rotors.push([x, 10, z]);
    }
    return k.done({ tall: 24, air: 52, rotors });
  },
  ship() {
    const k = new Kit();
    k.box(17, 9, 42, WOOD, { round: 3.4 });
    k.box(18.4, 2.6, 43, ['#dddddd', '#ffffff'], { kind: 'own', y: 8, round: 1 });
    k.box(11, 9, 12, WALL, { y: 9, z: -10 });
    k.tube(0.9, 0.9, 34, 5, WOOD, { y: 8, z: 4 });
    k.add('own', new THREE.BoxGeometry(0.8, 20, 17).translate(0, 28, 4), '#ffffff', { low: 1 });
    return k.done({ tall: 44 });
  },
};
