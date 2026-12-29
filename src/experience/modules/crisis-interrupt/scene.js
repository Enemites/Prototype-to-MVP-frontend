// PLATFORM · Crisis Interrupt, the machine: one stick, one slot per answer.
//
// A steel plate painted like the front of an old control desk. The ring of
// lamps around the stick goes out one by one; the last one lies at the slot the
// stick falls into by itself.

import { THREE, V } from '../native/stage';
import { PAINT, block, enamel, mesh, paint, printed, setType, shade, slab, stamp, steel, turned } from '../native/matter';

export const TAU = Math.PI * 2;
const LAMPS = 24;
export const angleOf = (i, n) => -Math.PI / 2 + (TAU / n) * i;
const PW = 9, PD = 5; // a name plate

export function buildScene(stage, { options, defaultId, resources }) {
  const { scene } = stage;
  const n = options.length;
  const tall = window.innerHeight > window.innerWidth; // a phone has room lengthways
  const EX = 5.8, EZ = tall ? 8.2 : 6.3; // how far a slot reaches, sideways and lengthways
  const end = (i) => { const a = angleOf(i, n); return { x: Math.cos(a) * EX, z: Math.sin(a) * EZ }; };
  const plateAt = (i) => { const a = angleOf(i, n); return { x: Math.cos(a) * (n > 4 ? 9.4 : 8.6), z: Math.sin(a) * (tall ? 12.6 : 10.4) + (Math.sin(a) > 0.2 && n % 2 ? (tall ? 4.4 : 2.4) : 0) }; };
  const dead = Math.max(0, options.findIndex((o) => o.id === defaultId));

  /* the desk front: one big sheet, a raised gate plate screwed on it */
  const sheet = mesh(new THREE.PlaneGeometry(220, 160).rotateX(-Math.PI / 2), enamel('#5f7a74', { seed: 3, bump: 0.05, rough: 0.46 }), { cast: false });
  sheet.position.y = -0.9;
  scene.add(sheet);
  const seams = printed(8, 160, (g) => { const k = g.createLinearGradient(0, 0, 8, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(0.42, 'rgba(0,0,0,.5)'); k.addColorStop(0.5, 'rgba(0,0,0,.8)'); k.addColorStop(0.58, 'rgba(255,255,255,.25)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 8, 160); }, { res: 2 });
  for (const x of [-27, 27]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 160).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: seams, transparent: true, depthWrite: false })); s.position.set(x, -0.88, 0); scene.add(s); }

  const GW = 17.4, GD = tall ? 23 : 18.6;
  const gate = mesh(slab(GW, GD, 0.9, 2.2), [
    enamel('#ffffff', {
      seed: 7, rough: 0.42, bump: 0.02,
      map: printed(GW, GD, (g, w, h) => {
        g.fillStyle = '#e9e6da'; g.fillRect(0, 0, w, h);
        g.translate(w / 2, h / 2);
        // the hazard ring under the lamps
        g.save();
        g.beginPath(); g.arc(0, 0, 4.15, 0, 7); g.arc(0, 0, 2.7, 0, 7, true); g.clip();
        g.fillStyle = '#e8b323'; g.fillRect(-9, -9, 18, 18);
        g.fillStyle = '#1b1d1e';
        for (let i = -14; i < 14; i++) { g.beginPath(); g.moveTo(i * 1.3, -6); g.lineTo(i * 1.3 + 0.65, -6); g.lineTo(i * 1.3 + 6.65, 6); g.lineTo(i * 1.3 + 6, 6); g.fill(); }
        g.restore();
        // the slots: cut through, dark, a painted lip around them
        for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
          const a = angleOf(i, n), e = end(i);
          g.strokeStyle = pass ? '#0c0e0f' : i === dead ? '#c5301f' : '#2a3034';
          g.lineWidth = pass ? 1.7 : 2.3;
          g.lineCap = 'round';
          g.beginPath(); g.moveTo(Math.cos(a) * 4.55, Math.sin(a) * 4.55); g.lineTo(e.x, e.z); g.stroke();
        }
      }, { res: 48 }),
    }),
    steel('#9aa1a4', { rough: 0.5 }),
  ]);
  gate.position.y = -0.9;
  const gs = shade(GW, GD, 0.7);
  gs.position.y = -0.87;
  scene.add(gate, gs);
  const screw = turned([[0, 0.24], [0.34, 0.2], [0.46, 0.08], [0.46, 0]], 24), cut = new THREE.BoxGeometry(0.72, 0.1, 0.12), cutMat = new THREE.MeshStandardMaterial({ color: '#23272a', roughness: 0.8 }), screwMat = steel('#a7abad');
  const fix = (x, y, z, k = 1) => { const s = mesh(screw, screwMat), c = mesh(cut, cutMat, { cast: false }); s.position.set(x, y, z); c.position.set(x, y + 0.2 * k, z); c.rotation.y = x * 2.3 + z; s.scale.setScalar(k); c.scale.setScalar(k); scene.add(s, c); };
  for (const x of [-1, 1]) for (const z of [-1, 1]) fix(x * (GW / 2 - 1.1), 0, z * (GD / 2 - 1.1));

  /* a name plate and a small pilot lamp at the end of every slot */
  const pilotGeo = new THREE.SphereGeometry(0.42, 22, 12, 0, TAU, 0, Math.PI / 2), ringGeo = turned([[0.42, 0], [0.62, 0], [0.62, 0.2], [0.5, 0.26], [0.42, 0.2]], 28), brass = steel('#b59555');
  const plates = options.map((o, i) => {
    const at = plateAt(i);
    const g = new THREE.Group();
    const off = !!o.disabled;
    const m = mesh(slab(PW, PD, 0.34, 0.5), [enamel('#ffffff', {
      seed: i + 11, rough: 0.62, env: 0.7, bump: 0.008, scratch: 0.4,
      map: printed(PW * 10, PD * 10, (c, w, h) => {
        c.fillStyle = off ? '#a9ada9' : '#fbfaf5'; c.fillRect(0, 0, w, h);
        const ink = off ? '#5a5f5d' : '#15191b';
        c.strokeStyle = ink; c.lineWidth = 0.9; c.beginPath(); c.roundRect(2.4, 2.4, w - 4.8, h - 4.8, 3.4); c.stroke();
        stamp(c, off ? 'lock' : o.glyph, 6, h / 2 - 9.5, 19, ink);
        const t = setType(c, o.label, { w: w - 37, rows: 3, max: 15.5, min: 8, weight: 800, lead: 1.02 });
        c.fillStyle = ink; c.textBaseline = 'middle';
        t.lines.forEach((l, k) => c.fillText(l, 29, h / 2 + 0.6 + (k - (t.lines.length - 1) / 2) * t.lead));
      }, { res: 8 }),
    }), steel('#8d9498', { rough: 0.5 })]);
    m.position.y = 0;
    const s = shade(PW, PD, 0.62); s.position.y = -0.87;
    g.add(m);
    g.position.set(at.x, 0, at.z);
    s.position.x = at.x; s.position.z = at.z;
    scene.add(g, s);
    const e = end(i), a = angleOf(i, n);
    const glass = new THREE.MeshStandardMaterial({ color: '#5d2a20', roughness: 0.15, emissive: '#000000' });
    const lamp = mesh(pilotGeo, glass), ring = mesh(ringGeo, brass);
    const lx = e.x - Math.sin(a) * 1.95, lz = e.z + Math.cos(a) * 1.95;
    lamp.position.set(lx, 0.12, lz); ring.position.set(lx, 0, lz);
    scene.add(lamp, ring);
    return { g, mv: stage.mover(g), glass, at, i };
  });

  /* the lamps of the clock */
  const bulbGeo = new THREE.SphereGeometry(0.27, 16, 10, 0, TAU, 0, Math.PI / 2), socket = turned([[0.27, 0], [0.38, 0], [0.38, 0.1], [0.27, 0.13]], 20);
  const last = angleOf(dead, n);
  const bulbs = Array.from({ length: LAMPS }, (_, i) => {
    const a = last - (i / LAMPS) * TAU; // the last one to go lies at the slot it falls into
    const m = new THREE.MeshStandardMaterial({ color: '#4c4030', roughness: 0.2 });
    const b = mesh(bulbGeo, m, { cast: false }), s = mesh(socket, brass, { cast: false });
    for (const o of [b, s]) { o.position.set(Math.cos(a) * 3.42, 0.04, Math.sin(a) * 3.42); scene.add(o); }
    return { m, lit: null };
  });
  const LIT = { off: ['#4a4137', '#000000', 0], on: ['#ffd27a', '#ff9d1c', 0.95], hot: ['#ff8a70', '#ff2a10', 1.05] };
  const shine = (b, k) => { if (b.lit === k) return; b.lit = k; const [c, e, i] = LIT[k]; b.m.color.set(c); b.m.emissive.set(e); b.m.emissiveIntensity = i; stage.wake(); };

  /* the stick */
  const stick = new THREE.Group();
  stick.position.y = -2.4;
  const rubber = paint('#1f2224', { rough: 0.85, wear: 0.1, bump: 0.02 });
  const boot = mesh(turned([[2.35, 0], [2.42, 0.2], [2.05, 0.42], [2.18, 0.68], [1.72, 0.9], [1.84, 1.18], [1.35, 1.42], [1.42, 1.68], [0.86, 1.95], [0.62, 2.1], [0.5, 2.3]], 48), rubber);
  boot.position.y = -0.02;
  const shaft = mesh(turned([[0.42, 0], [0.42, 6.6], [0.52, 6.7], [0.52, 7.05], [0.3, 7.2]], 28), steel('#c9cdd0', { rough: 0.22 }));
  shaft.position.y = 2;
  const knob = mesh(new THREE.SphereGeometry(1.72, 48, 36), paint(PAINT.red, { rough: 0.16, wear: 0.03, bump: 0.002 }));
  knob.position.y = 10.2;
  stick.add(shaft, knob);
  scene.add(stick, boot);
  const mv = stage.mover(stick);
  const bootMv = stage.mover(boot);
  const lean = (x, z, k, opt) => {
    const L = Math.hypot(x, z) || 1;
    mv.to({ rx: (z / L) * k, rz: -(x / L) * k }, opt);
    bootMv.to({ rx: (z / L) * k * 0.5, rz: -(x / L) * k * 0.5 }, opt);
  };

  /* what you have left: brass plugs on a strip */
  const stores = [];
  const storeZ = plateAt(0).z - 5.2;
  const total = resources.reduce((s, r) => s + r.have, 0);
  if (total) {
    let x = -((resources.length * 9.4) / 2) + 4.7;
    for (const r of resources) {
      const w = 9;
      const m = mesh(slab(w, 2.5, 0.3, 0.3), [enamel('#ffffff', { seed: 21, rough: 0.35, map: printed(w * 10, 25, (c, cw, ch) => { c.fillStyle = '#23292c'; c.fillRect(0, 0, cw, ch); const t = setType(c, r.label, { w: cw * 0.4, rows: 2, max: 10, min: 6.5, weight: 700 }); c.fillStyle = '#f3f1ea'; c.textBaseline = 'middle'; t.lines.forEach((l, k) => c.fillText(l, 5, ch / 2 + 0.5 + (k - (t.lines.length - 1) / 2) * t.lead)); }, { res: 8 }) }), steel('#8d9498')]);
      m.position.set(x, -0.85, storeZ);
      scene.add(m);
      const gap = Math.min(1.25, 4.6 / Math.max(1, r.have));
      stores.push({ id: r.id, pegs: Array.from({ length: r.have }, (_, i) => { const p = mesh(turned([[0, 0.9], [0.36, 0.86], [0.42, 0.74], [0.42, 0]], 22), brass); p.position.set(x + 0.4 + i * gap, -0.56, storeZ); scene.add(p); return stage.mover(p); }) });
      x += 9.4;
    }
  }

  stage.light({ at: V(0, 0, 0), from: V(-0.34, 1, -0.3) });
  scene.background.set('#4f6761');

  let was = null;
  return {
    plateAt, PW, PD,
    /** Which slot a point on the desk is nearest to; null = the stick itself. */
    slotAt(x, z) {
      if (Math.hypot(x, z) < 2.6) return null;
      const a = (Math.atan2(z / EZ, x / EX) + Math.PI / 2 + TAU + TAU / n / 2) % TAU;
      return Math.floor(a / (TAU / n)) % n;
    },
    layout({ aspect }) {
      const pts = [];
      let x = GW / 2, z0 = -GD / 2, z1 = GD / 2;
      options.forEach((_, i) => { const p = plateAt(i); x = Math.max(x, Math.abs(p.x) + PW / 2); z0 = Math.min(z0, p.z - PD / 2); z1 = Math.max(z1, p.z + PD / 2); });
      if (total) z0 = Math.min(z0, storeZ - 1.4);
      for (const sx of [-x - 0.3, x + 0.3]) for (const z of [z0 - 0.5, z1 + 0.6]) pts.push(V(sx, 0, z));
      stage.frame({ points: pts, tilt: aspect > 1.2 ? 60 : 68, fov: 25 });
    },
    set({ look, did, pull, burn, on, use = {}, no }) {
      const left = on ? Math.ceil((1 - burn) * LAMPS) : 0;
      bulbs.forEach((b, i) => shine(b, did ? 'off' : i < left ? (burn > 0.6 ? 'hot' : 'on') : 'off'));
      const key = `${look}|${did}|${pull ? `${pull.x.toFixed(1)},${pull.z.toFixed(1)}` : ''}|${no}|${on}`;
      stores.forEach((r) => r.pegs.forEach((p, i) => { const go = i >= r.pegs.length - (use[r.id] ?? 0); const y = go ? (did ? 6 : 0.25) : -0.56; if (p.goal.y !== y) p.to({ y, s: go && did ? 0.001 : 1 }, { k: 200 }); }));
      if (key === was) return;
      const first = was == null || (on && was.endsWith('false'));
      was = key;
      const id = did ?? look;
      const i = options.findIndex((o) => o.id === id);
      plates.forEach((p) => {
        const mine = p.i === i;
        p.glass.color.set(mine ? '#fff2d0' : '#5a4a3a');
        p.glass.emissive.set(mine ? '#ffc860' : '#000');
        p.glass.emissiveIntensity = mine ? 0.9 : 0;
        p.mv.to({ y: mine && !did ? 0.5 : 0, s: mine && !did ? 1.06 : 1 }, { k: 420 });
      });
      if (i >= 0) {
        const e = end(i);
        const reach = did ? 0.5 : pull ? Math.min(0.36, 0.05 + Math.hypot(pull.x, pull.z) * 0.045) : 0.27;
        lean(e.x, e.z, options[i].disabled ? 0.1 : reach, { k: did ? 700 : 380, c: did ? 0.75 : 0.9 });
      } else if (pull) lean(pull.x, pull.z, Math.min(0.2, Math.hypot(pull.x, pull.z) * 0.05), { k: 500 });
      else lean(0, 1, 0, { k: 300, c: 0.5 });
      if (no) { mv.push('rx', 3).push('rz', 3); }
      if (first && on) mv.push('rx', 5).push('rz', -3);
    },
  };
}
