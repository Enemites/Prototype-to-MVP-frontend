// PLATFORM · people as turned wooden dolls, painted by hand.
//
// A person is one lathe-turned body, one ball, and what sits on it. They have
// no arms and hardly a face, so what they feel is where they turn: towards you,
// away from you, a hop, a lean. Who they are comes from people/look.js, the same
// as everywhere else in the platform.

import { THREE } from './stage';
import { lookOf } from '../../people/look';
import { PAINT, block, mesh, paint, printed, shade, stamp, steel, turned, wood } from './matter';

export const TALL = 6.1; // from the floor to the top of the head
const COATS = [PAINT.teal, PAINT.clay, PAINT.plum, PAINT.olive, '#b8892b', PAINT.slate, '#a8455a', '#3f7d5b'];
const SCARF = ['#c98f86', '#8fa287', '#a97186', '#d8bd8a', '#6f86a0', '#b98362'];
export const coatOf = (i) => COATS[i % COATS.length];

const BODY = [[0, 0], [1.34, 0], [1.42, 0.1], [1.42, 0.34], [1.34, 0.46], [1.24, 0.52], [1.2, 0.9], [1.16, 1.7], [1.22, 2.5], [1.24, 2.95], [1.1, 3.35], [0.78, 3.66], [0.5, 3.8], [0.44, 3.95], [0.44, 4.1], [0, 4.1]];
let geo = null;
const shapes = () => (geo ??= {
  body: turned(BODY, 44), head: new THREE.SphereGeometry(1.12, 36, 26),
  cap: new THREE.SphereGeometry(1.18, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), scarf: new THREE.SphereGeometry(1.25, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.66),
  drape: turned([[0.5, 4.2], [1.02, 3.95], [1.36, 3.4], [1.44, 2.86], [1.38, 2.84], [1.2, 3.3], [0.5, 3.9]], 40),
  bun: new THREE.SphereGeometry(0.5, 20, 16), eye: new THREE.SphereGeometry(0.115, 12, 10), nose: new THREE.SphereGeometry(0.13, 12, 10),
  helmet: turned([[0, 1.3], [0.55, 1.22], [0.98, 0.92], [1.22, 0.42], [1.26, 0.2], [1.62, 0.12], [1.62, 0.02], [1.2, 0.02]], 40),
  brim: new THREE.CylinderGeometry(0.98, 1.02, 0.12, 30, 1, false, -1.1, 2.2), lens: new THREE.TorusGeometry(0.3, 0.05, 8, 24), cup: new THREE.CylinderGeometry(0.34, 0.34, 0.26, 20).rotateZ(Math.PI / 2), band: new THREE.TorusGeometry(1.24, 0.09, 8, 30, Math.PI),
});

/** What they wear, painted around the body; the front is at u = 0.25. */
function clothes(L, coat) {
  return printed(256, 128, (g, w, h) => {
    const y = (k) => h * (1 - k); // 0 = foot, 1 = neck
    g.fillStyle = coat; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(12,14,18,0.34)'; g.fillRect(0, y(0.36), w, h); // the base, darker
    const cx = w * 0.25;
    g.fillStyle = '#f2efe6';
    g.beginPath(); g.moveTo(cx - 24, y(1)); g.lineTo(cx + 24, y(1)); g.lineTo(cx, y(0.62)); g.fill();
    if (L.tie) { g.fillStyle = '#a42a2a'; g.beginPath(); g.moveTo(cx - 5, y(0.93)); g.lineTo(cx + 5, y(0.93)); g.lineTo(cx + 6, y(0.68)); g.lineTo(cx, y(0.58)); g.lineTo(cx - 6, y(0.68)); g.fill(); } else {
      g.strokeStyle = 'rgba(10,12,16,0.32)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, y(0.62)); g.lineTo(cx, y(0.38)); g.stroke();
    }
    if (L.vest) { g.fillStyle = '#f0c22b'; g.fillRect(0, y(0.66), w, 6); g.fillRect(cx - 46, y(1), 10, h * 0.62); g.fillRect(cx + 36, y(1), 10, h * 0.62); }
    if (L.kit === 'doctor') { g.strokeStyle = '#2f3a40'; g.lineWidth = 3; g.beginPath(); g.arc(cx, y(0.86), 17, 0.2, Math.PI - 0.2); g.stroke(); }
  }, { res: 2 });
}

/** who: a name and role, or 'you'. The doll looks towards +z. */
export function makeDoll(who, i = 0) {
  const you = who === 'you';
  const L = you ? { skin: '#d9a47a', hair: '#1f1712', kit: 'none' } : lookOf(who, i);
  const S = shapes();
  const coat = you ? PAINT.blue : who.coatColor ?? coatOf(i);
  const g = new THREE.Group(); // stands on the floor
  const b = new THREE.Group(); // what leans and turns
  g.add(b);
  const body = mesh(S.body, paint('#ffffff', { map: clothes(L, coat), axis: 'y', seed: i + 2, rough: 0.5 }));
  body.rotation.y = -Math.PI / 2; // the front of the painting to the front of the doll
  const head = new THREE.Group();
  head.position.y = 4.86;
  head.add(mesh(S.head, paint(L.skin, { seed: i + 5, rough: 0.46, wear: 0.06 })));
  const dark = new THREE.MeshStandardMaterial({ color: '#17140f', roughness: 0.25 });
  for (const x of [-0.37, 0.37]) { const e = mesh(S.eye, dark, { cast: false }); e.position.set(x, 0.1, 1.05); e.scale.set(1, 1.25, 0.6); head.add(e); }
  const nose = mesh(S.nose, paint(L.skin, { seed: 2 }), { cast: false }); nose.position.set(0, -0.12, 1.1); head.add(nose);
  if (L.hijab) {
    const m = paint(SCARF[(L.seed ?? i) % SCARF.length], { seed: 4, rough: 0.7 });
    const s = mesh(S.scarf, m); s.rotation.x = -0.72; s.position.set(0, 0.02, -0.03); head.add(s);
    b.add(mesh(S.drape, m));
  } else if (L.kit === 'helmet') {
    const h = mesh(S.helmet, paint('#f0c22b', { rough: 0.25 })); h.rotation.x = -0.1; h.position.y = 0.12; head.add(h);
  } else {
    const m = paint(L.hair, { seed: 8, rough: 0.5, wear: 0.3 });
    const c = mesh(S.cap, m); c.rotation.x = -0.42; head.add(c);
    if (L.kit === 'cap') { c.material = paint(coat, { seed: 3 }); const br = mesh(S.brim, c.material); br.position.set(0, 0.52, 0.55); br.rotation.x = 0.16; head.add(br); }
    if (L.long || L.presents === 'f') { const bun = mesh(S.bun, m); bun.position.set(0, 0.5, -1.18); head.add(bun); }
  }
  if (L.kit === 'headset') { const m = paint('#2a3034', { rough: 0.4 }); head.add(mesh(S.band, m)); for (const x of [-1.2, 1.2]) { const c = mesh(S.cup, m); c.position.x = x; head.add(c); } }
  if (L.glasses) { const m = steel('#3a3f44'); for (const x of [-0.37, 0.37]) { const l = mesh(S.lens, m, { cast: false }); l.position.set(x, 0.1, 1.1); l.rotation.y = x * 0.5; head.add(l); } }
  b.add(body, head);
  const sh = shade(2.9, 2.9, 0.72);
  sh.position.y = 0.02;
  g.add(sh);
  return { g, b, head, shade: sh, coat, top: TALL };
}

/** Whoever is not a person: a wooden toy truck, or a wooden robot. Same height, so they carry the same way. */
export function makeMachine(kind, glyph, i = 0, dead = false) {
  const g = new THREE.Group(), b = new THREE.Group();
  g.add(b);
  const coat = dead ? '#8c8f8c' : kind === 'unit' ? PAINT.slate : PAINT.white;
  const main = paint(coat, { seed: i + 3, rough: 0.4 });
  const beech = wood({ seed: i + 2, ring: 2.4 });
  const dark = paint('#262b2e', { rough: 0.5 });
  const mark = (w, h, color) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, map: printed(64, 64, (c) => stamp(c, glyph, 4, 4, 56, color), { res: 4 }) }));
    m.receiveShadow = true;
    return m;
  };
  if (kind === 'unit') {
    const bed = mesh(block(3.9, 0.7, 3.4, 0.16), beech); bed.position.y = 5.7;
    const box = mesh(block(3.3, 3.7, 2.9, 0.3), main); box.position.y = 3.5;
    const wheel = new THREE.CylinderGeometry(1, 1, 0.7, 30).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.36, 0.36, 0.76, 20).rotateX(Math.PI / 2);
    for (const x of [-1.15, 1.15]) for (const z of [-1.1, 1.25]) { const w = mesh(wheel, dark); w.position.set(x, 1, z); const q = mesh(hub, beech); q.position.set(x, 1, z); b.add(w, q); }
    const m = mark(2, 2, dead ? '#5b5e5c' : '#f3f1ea'); m.position.set(0, 3.7, 1.47);
    b.add(bed, box, m);
  } else {
    const legs = [-0.75, 0.75].map((x) => { const l = mesh(block(0.95, 1.3, 1.2, 0.14), dark); l.position.set(x, 0.65, 0); return l; });
    const box = mesh(block(3.1, 2.5, 2.2, 0.3), main); box.position.y = 2.5;
    const head = mesh(block(2.5, 1.9, 2, 0.36), main); head.position.y = 5;
    const neck = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 20), steel()); neck.position.y = 3.95;
    const face = mesh(block(2, 1, 0.2, 0.09), dark, { cast: false }); face.position.set(0, 5.05, 0.98);
    const eyes = [-0.45, 0.45].map((x) => { const e = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.16, 18).rotateX(Math.PI / 2), paint(PAINT.yellow, { rough: 0.3 }), { cast: false }); e.position.set(x, 5.05, 1.06); return e; });
    const m = mark(1.5, 1.5, '#262b2e'); m.position.set(0, 2.5, 1.12);
    b.add(...legs, box, neck, head, face, ...eyes, m);
  }
  const sh = shade(3.4, 3, 0.72); sh.position.y = 0.02;
  g.add(sh);
  return { g, b, coat, top: 6.05 };
}
