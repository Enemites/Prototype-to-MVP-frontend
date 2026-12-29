// PLATFORM · Selection, the table: a cloth mat, printed places, real cards.
// Knows cards by id, label, glyph and the direction of their effects. No words
// about any domain.

import { THREE, V } from '../native/stage';
import { PAINT, cloth, mesh, paper, printed, setType, shade, slab, stamp, wood, block, write } from '../native/matter';

export const CW = 6.4, CH = 9.2;
const TINT = [PAINT.clay, PAINT.teal, PAINT.yellow, PAINT.plum, PAINT.olive, PAINT.slate, PAINT.blue];
const T = 0.09; // a card is this thick
const hash = (i) => Math.sin(i * 91.7 + 3.1) * 0.5;

/** The face of a card: a field of ink with the picture knocked out of it, then its name. */
function face(o, i, marks) {
  const tint = o.disabled ? '#8b8f90' : TINT[i % TINT.length];
  const dark = tint === PAINT.yellow;
  return printed(64, 92, (g) => {
    g.fillStyle = '#f7f6f1';
    g.fillRect(0, 0, 64, 92);
    g.fillStyle = tint;
    g.fillRect(0, 0, 64, 40);
    stamp(g, o.disabled ? 'lock' : o.glyph, 4, 4, 32, dark ? '#2a2006' : '#fbfaf5');
    const t = setType(g, o.label, { w: 55, h: 38, rows: 3, max: 16, min: 7.5, weight: 800, lead: 1.0 });
    g.fillStyle = '#15191b';
    g.textBaseline = 'alphabetic';
    t.lines.forEach((l, k) => g.fillText(l, 5, 41.5 + t.px * 1.0 + k * t.lead));
    // what it does, in the order of the abacus: up, down, or nothing
    marks.forEach((k, j) => {
      const x = 5 + j * 11.4, r = 2.1 + Math.abs(k) * 2.5;
      if (!k) { g.fillStyle = '#c9cbc6'; g.fillRect(x, 84.4, 5, 1.2); return; }
      g.fillStyle = k > 0 ? '#1f7a41' : '#c5301f';
      g.beginPath();
      if (k > 0) { g.moveTo(x + 4, 85 - r); g.lineTo(x + 4 + r, 85 + r * 0.7); g.lineTo(x + 4 - r, 85 + r * 0.7); } else { g.moveTo(x + 4, 85 + r); g.lineTo(x + 4 + r, 85 - r * 0.7); g.lineTo(x + 4 - r, 85 - r * 0.7); }
      g.fill();
    });
  }, { res: 9 });
}

export function buildScene(stage, { options, max, ranked, weight, marksOf }) {
  const { scene } = stage;
  const n = options.length;
  const W = Math.max(n * (CW + 0.25) + 0.6, max * (CW + 1.9) + 1.5, 20);
  const zS = -6.7, zH = 6.4;

  const desk = mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), wood({ light: '#b78f63', dark: '#8a6340', planks: 11, ring: 0.55, seed: 4, gap: 0.08, bump: 0.04 }), { cast: false });
  desk.position.y = -0.3;
  scene.add(desk);

  const MW = W + 7, MD = 31;
  const mat = mesh(slab(MW, MD, 0.3, 1.1), cloth('#ffffff', {
    seed: 2, scale: 7,
    map: printed(MW, MD, (g, w, h) => {
      g.fillStyle = '#23655a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d9b45a';
      g.lineWidth = 0.13;
      g.strokeRect(1.1, 1.1, w - 2.2, h - 2.2);
      g.lineWidth = 0.05;
      g.strokeRect(1.45, 1.45, w - 2.9, h - 2.9);
      // the places a card can be played to
      for (let i = 0; i < max; i++) {
        const k = 0.86 + weight(i) * 0.14;
        const cx = w / 2 + (i - (max - 1) / 2) * (CW + 1.7), cy = h / 2 + zS;
        const a = (CW + 0.7) * k, b = (CH + 0.7) * k;
        g.fillStyle = '#1a5047';
        g.beginPath(); g.roundRect(cx - a / 2, cy - b / 2, a, b, 0.7); g.fill();
        g.strokeStyle = '#e9e4d2';
        g.lineWidth = 0.12;
        g.stroke();
        if (ranked) { g.fillStyle = '#e9e4d2'; write(g, String(i + 1), cx, cy, { w: 5, max: 4.8, color: '#e9e4d2', align: 'center' }); }
      }
    }, { res: Math.min(40, 1600 / MW) }),
  }));
  mat.position.y = -0.3;
  scene.add(mat);
  const under = shade(MW, MD, 0.55);
  under.position.y = -0.285;
  scene.add(under);

  /* what lies around: the rest of the deck and its box */
  const pack = new THREE.Group();
  const box = mesh(block(7.4, 2.6, 10.2, 0.18), paper(PAINT.red, { seed: 3, rough: 0.55 }));
  box.position.y = 1;
  const strip = mesh(block(7.44, 0.9, 10.24, 0.16), paper('#f1ecdf', { seed: 8, rough: 0.6 }));
  strip.position.y = 1.15;
  const s1 = shade(7.6, 10.4, 0.7);
  s1.position.y = -0.28;
  pack.add(box, strip, s1);
  pack.position.set(-W / 2 - 11.5, 0, -4);
  pack.rotation.y = 0.24;
  scene.add(pack);

  const geo = slab(CW, CH, T, 0.42);
  const edge = paper('#e9e6dc', { seed: 6 });
  const cards = {};
  options.forEach((o, i) => {
    const g = new THREE.Group();
    const m = mesh(geo, [paper('#ffffff', { seed: i + 1, map: face(o, i, marksOf(o)), rough: 0.5, bump: 0.003 }), edge]);
    const sh = shade(CW, CH, 0.5);
    sh.position.y = -0.02;
    g.add(m);
    scene.add(g, sh);
    const start = { x: W / 2 + 14 + i, y: 0.2, z: 2 - i, ry: -0.6 };
    cards[o.id] = { o, i, g, sh, mv: stage.mover(g, start), size: 1 };
  });
  /* the shadow under a card follows it, and fades as it is lifted */
  stage.tick(() => {
    for (const c of Object.values(cards)) {
      const p = c.g.position;
      c.sh.position.set(p.x + p.y * 0.12, 0.02 + c.i * 0.001, p.z + p.y * 0.1);
      c.sh.rotation.y = c.g.rotation.y;
      c.sh.scale.setScalar(1 + p.y * 0.05);
      c.sh.material.opacity = 0.62 / (1 + p.y * 0.42);
    }
    return false;
  });

  stage.light({});

  const homeOf = (hand, i) => {
    const k = hand.length, mid = i - (k - 1) / 2;
    const step = Math.min(CW + 0.32, (W - CW) / Math.max(1, n - 1));
    return { x: mid * step, z: zH + Math.abs(mid) * 0.12, y: 0.05 + i * 0.04, ry: hash(i) * 0.03, rx: 0, rz: 0, s: 1 };
  };
  const slotOf = (i) => ({ x: (i - (max - 1) / 2) * (CW + 1.7), z: zS, y: 0.05, ry: hash(i + 5) * 0.06, rx: 0, rz: 0, s: (0.86 + weight(i) * 0.14) });
  let was = {};
  const api = {
    cards, homeOf, slotOf,
    layout() {
      const pts = [];
      for (const x of [-W / 2 - 0.4, W / 2 + 0.4]) for (const z of [zS - CH / 2 - 1.1, zH + CH / 2 + 0.7]) pts.push(V(x, 0, z));
      stage.frame({ points: pts, tilt: 64, look: V(0, 0, 0), fov: 25 });
    },
    set({ ids, hand, up, pull, done, no }) {
      const next = {};
      const face28 = THREE.MathUtils.degToRad(24);
      for (const [id, c] of Object.entries(cards)) {
        const at = ids.indexOf(id);
        const key = at >= 0 ? `s${at}` : pull && up === id ? 'p' : up === id ? 'u' : `h${hand.indexOf(id)}/${hand.length}`;
        next[id] = key;
        if (key === 'p') { c.mv.to({ x: pull.x, y: 3.6, z: pull.z, rx: face28 * 0.6, ry: 0, rz: Math.max(-0.3, Math.min(0.3, -pull.vx * 0.05)), s: 1.06 }, { k: 900 }); continue; }
        if (was[id] === key && no !== id) continue;
        if (at >= 0) c.mv.to(slotOf(at), { k: 230, c: 0.92 });
        else if (up === id) c.mv.to({ ...homeOf(hand, hand.indexOf(id)), y: 3.4, z: zH - 1.9, rx: face28, ry: 0, s: 1.12 }, { k: 320 });
        else c.mv.to({ ...homeOf(hand, hand.indexOf(id)), ...(done && { z: zH + 9 }) }, { k: 190, delay: was[id] ? 0 : 0.12 + c.i * 0.07 });
        if (no === id) c.mv.push('x', 60).push('rz', 4);
      }
      was = next;
    },
  };
  return api;
}
