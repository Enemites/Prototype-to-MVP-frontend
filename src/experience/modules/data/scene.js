// PLATFORM · Data, the sheet: pins and thread on graph paper.
//
// One figure lies on the table, on millimetre paper held by tape. What is known
// is pinned down and joined by thread; what is not known is empty paper with a
// blue marker lying at its edge. Yours is always blue. The truth comes down pin
// by pin. A comparison is rods laid side by side, a single figure is printed large.

import { THREE, V } from '../native/stage';
import { PAINT, block, cloth, mesh, paint, paper, printed, shade, slab, stamp, steel, turned, wood, write } from '../native/matter';

const STATE = { stable: PAINT.green, warning: PAINT.yellow, critical: PAINT.red };
const num = (x) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const PIN = 0.62; // the thread runs at this height

export function buildScene(stage, { points, isLine }) {
  const { scene } = stage;
  const tall = window.innerHeight > window.innerWidth;
  const W = tall ? 25 : 46, D = tall ? 27 : 21;
  const HEAD = tall ? 6.2 : 4.6; // the title on the sheet
  const box = { x0: -W / 2 + 2.6, x1: W / 2 - 3.2, z0: -D / 2 + HEAD + 1.4, z1: D / 2 - 3.2 };

  const desk = mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), wood({ light: '#9c7450', dark: '#6b4a2f', planks: 13, ring: 0.6, seed: 15, gap: 0.08, bump: 0.04 }), { cast: false });
  desk.position.y = -0.12;
  scene.add(desk);
  // the pad it lies on
  const pad = mesh(slab(W + 5, D + 4.4, 0.1, 0.5), cloth('#2d3b44', { seed: 5, scale: 8 }));
  pad.position.y = -0.11;
  const ps = shade(W + 5, D + 4.4, 0.6); ps.position.y = -0.115;
  scene.add(pad, ps);
  const ruler = mesh(slab(3, 34, 0.24, 0.12), [wood({ light: '#e0bb84', dark: '#a9784a', axis: 'z', seed: 4 }), wood({ light: '#d2aa74', dark: '#a9784a', axis: 'z', seed: 4 })]);
  ruler.position.set(-W / 2 - 7.4, -0.1, 1); ruler.rotation.y = -0.05;
  const rs = shade(3, 34, 0.6); rs.position.set(-W / 2 - 7.4, -0.1, 1); rs.rotation.y = -0.05;
  scene.add(ruler, rs);

  const pinHead = new THREE.SphereGeometry(0.46, 24, 18), needle = new THREE.CylinderGeometry(0.06, 0.03, 0.9, 8), steelMat = steel('#c3c8cb');
  const inkPin = paint('#23282b', { rough: 0.2, wear: 0 }), redPin = paint(PAINT.red, { rough: 0.18, wear: 0 });
  const yarn = (c) => cloth(c, { scale: 16, bump: 0.12, env: 0.7 });
  const dark = yarn('#23282b'), redYarn = yarn(PAINT.red);
  const thread = new THREE.CylinderGeometry(0.13, 0.13, 1, 10).rotateZ(Math.PI / 2).translate(0.5, 0, 0);

  const sheets = {};
  points.forEach((d, i) => {
    const g = new THREE.Group();
    const line = isLine(d);
    const s = d.series;
    const scale = line ? (() => {
      const lo = Math.min(...s.map((p) => p.value)), hi = Math.max(...s.map((p) => p.value)), pad_ = (hi - lo || 1) * 0.42;
      const y0 = lo - pad_, y1 = hi + pad_;
      return { lo, hi, y0, y1, X: (k) => box.x0 + (k / (s.length - 1)) * (box.x1 - box.x0), Z: (v) => box.z1 - ((v - y0) / (y1 - y0)) * (box.z1 - box.z0) };
    })() : null;
    const top = printed(W, D, (c, w, h) => {
      c.fillStyle = '#f8f8f4'; c.fillRect(0, 0, w, h);
      if (s) {
        const a = 1.2, y = HEAD;
        for (const [step, lw, col] of [[0.5, 0.025, '#b9d3cf'], [2.5, 0.055, '#8fb8b2']]) {
          c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
          for (let x = a; x <= w - a + 0.01; x += step) { c.moveTo(x, y); c.lineTo(x, h - 2.2); }
          for (let z = y; z <= h - 2.2 + 0.01; z += step) { c.moveTo(a, z); c.lineTo(w - a, z); }
          c.stroke();
        }
      }
      const tone = STATE[d.state_label];
      if (tone) { c.fillStyle = tone; c.fillRect(0, 0, w, 0.55); }
      const u = d.unit && d.unit !== '%' ? d.unit : '';
      write(c, d.title, 1.2, HEAD / 2 + 0.35, { w: w - 2.4 - (u ? 5.4 : 0), h: HEAD - 1.4, rows: 2, max: tall ? 2.2 : 2.5, min: 1.1, color: '#15191b' });
      if (u) write(c, u, w - 1.2, HEAD / 2 + 0.35, { w: 5, max: 1.3, min: 0.7, weight: 600, color: '#4c5559', align: 'right' });
      if (line) {
        c.save(); c.translate(w / 2, h / 2);
        write(c, s[0].label, scale.X(0) - 0.9, box.z1 + 2.1, { w: 9, max: 1.15, min: 0.7, weight: 650, color: '#3b4346' });
        write(c, s.at(-1).label, scale.X(s.length - 1) + 0.9, box.z1 + 2.1, { w: 9, max: 1.15, min: 0.7, weight: 650, color: '#3b4346', align: 'right' });
        c.restore();
      } else if (!s) {
        const mid = HEAD + (h - HEAD) * 0.42;
        write(c, String(d.value), 1.1, mid, { w: w - 2.4, max: tall ? 7.4 : 9, min: 2.4, color: '#15191b' });
        if (d.delta) {
          const down = /^\s*[−-]/.test(d.delta), up = /^\s*\+/.test(d.delta), y = mid + (tall ? 6 : 6);
          if (up || down) { c.fillStyle = '#15191b'; c.beginPath(); const q = 0.95, x = 2.1; if (up) { c.moveTo(x, y - q); c.lineTo(x + q, y + q * 0.8); c.lineTo(x - q, y + q * 0.8); } else { c.moveTo(x, y + q); c.lineTo(x + q, y - q * 0.8); c.lineTo(x - q, y - q * 0.8); } c.fill(); }
          write(c, d.delta, up || down ? 3.8 : 1.2, y, { w: w - 5, h: 3.4, rows: 2, max: 1.75, min: 1, weight: 650, color: '#3b4346' });
        }
      }
    }, { res: Math.min(48, 1900 / Math.max(W, D)) });
    const leaf = mesh(slab(W, D, 0.06, 0.08), [paper('#ffffff', { map: top, seed: i + 2, rough: 0.9 }), paper('#e7e6df', { seed: 3 })]);
    const sh = shade(W, D, 0.5); sh.position.y = -0.002;
    g.add(leaf, sh);
    const tape = paper('#e6d9a8', { seed: 9, rough: 0.6, transparent: true, opacity: 0.86 });
    for (const [x, z, r] of [[-W / 2 + 0.5, -D / 2 + 0.5, 0.78], [W / 2 - 0.5, -D / 2 + 0.5, -0.78]]) { const t = mesh(slab(4, 1.5, 0.03, 0.05), tape, { cast: false }); t.position.set(x, 0.07, z); t.rotation.y = r; g.add(t); }

    const it = { d, g, line, s, scale, pins: [], segs: [], rods: [] };
    if (line) {
      const from = s.length - 1 - Math.max(1, Math.min(s.length - 2, Math.round(s.length * 0.4)));
      it.from = from;
      const at = (k) => V(scale.X(k), PIN, scale.Z(s[k].value));
      s.forEach((p, k) => {
        const q = new THREE.Group(), later = k > from;
        const head = mesh(pinHead, later ? redPin : inkPin); head.position.y = 0.92;
        const nd = mesh(needle, steelMat); nd.position.y = 0.45;
        q.add(head, nd);
        const a = at(k);
        g.add(q);
        it.pins.push(stage.mover(q, { x: a.x, z: a.z, y: later ? 14 : 0, rz: Math.sin(k * 2.7) * 0.12, rx: Math.cos(k * 1.9) * 0.1 }));
        q.visible = !later;
        if (k) {
          const b = at(k - 1), t = mesh(thread, later ? redYarn : dark);
          t.position.copy(b); t.rotation.y = -Math.atan2(a.z - b.z, a.x - b.x); t.scale.x = later ? 0.001 : a.distanceTo(b); t.visible = !later;
          t.userData = { L: a.distanceTo(b), go: !later };
          g.add(t);
          it.segs.push(t);
        }
      });
      // what the marker leaves behind
      const RES = Math.min(44, 1500 / Math.max(W, D));
      const c = document.createElement('canvas'); c.width = W * RES; c.height = D * RES;
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const film = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2 }));
      film.receiveShadow = true;
      film.position.y = 0.068;
      g.add(film);
      it.ink = (mine, gap) => {
        const x = c.getContext('2d');
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
        x.scale(RES, RES); x.translate(W / 2, D / 2);
        const pts = mine.map(([k, v]) => [scale.X(k), scale.Z(v)]);
        if (gap && pts.length > 1) {
          x.save(); x.beginPath(); pts.forEach(([a, b], j) => (j ? x.lineTo(a, b) : x.moveTo(a, b)));
          for (let k = s.length - 1; k >= from; k--) x.lineTo(scale.X(k), scale.Z(s[k].value));
          x.closePath(); x.clip();
          x.strokeStyle = PAINT.blue; x.lineWidth = 0.13; x.globalAlpha = 0.75; x.beginPath();
          for (let q = -60; q < 60; q += 0.75) { x.moveTo(q, -30); x.lineTo(q + 30, 30); }
          x.stroke(); x.restore();
        }
        if (pts.length > 1) { x.strokeStyle = PAINT.blue; x.lineWidth = 0.62; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], j) => (j ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }
        tex.needsUpdate = true;
        stage.wake();
      };
    } else if (s) {
      const list = [...s].sort((a, b) => b.value - a.value), max = Math.max(...list.map((p) => p.value), 1);
      const step = (W - 3) / list.length, bw = Math.min(5.4, step - 1.2), room = D - HEAD - 5.8;
      list.forEach((p, k) => {
        const L = Math.max(0.5, (p.value / max) * room), x = -W / 2 + 1.5 + step * (k + 0.5);
        const r = mesh(block(bw, 1.3, L, 0.16), k ? wood({ light: '#e2bf8b', dark: '#ae7d49', axis: 'z', seed: k + 2 }) : paint(PAINT.clay, { axis: 'z', seed: 4 }));
        g.add(r);
        it.rods.push(stage.mover(r, { x, z: D / 2 - 3 - L / 2, y: 12 }));
        const tag = (text, w, h, z, o) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: printed(w, h, (c) => write(c, text, w / 2, h / 2, { w: w - 0.2, h, align: 'center', ...o }), { res: 44 }) })); t.position.set(x, 0.075, z); t.receiveShadow = true; g.add(t); };
        tag(p.label, step, 2, D / 2 - 1.5, { rows: 2, max: 1.15, min: 0.65, weight: 650, color: '#3b4346' });
        tag(`${num(p.value)}${d.unit === '%' ? '%' : ''}`, step, 2, D / 2 - 3 - L - 1.2, { max: 1.7, min: 0.9 });
      });
    }
    scene.add(g);
    it.mv = stage.mover(g, { x: (W + 26) * (i % 2 ? 1 : -1), z: 0, y: 0.02 * i, ry: 0.1 });
    sheets[d.id] = it;
  });
  stage.tick((dt) => {
    let live = false;
    for (const it of Object.values(sheets)) for (const t of it.segs) {
      const goal = t.userData.go ? t.userData.L : 0.001;
      if (Math.abs(t.scale.x - goal) > 0.01) { t.scale.x += (goal - t.scale.x) * Math.min(1, dt * 16); t.visible = true; live = true; }
    }
    return live;
  });

  /* the marker: its tip is where you are */
  const pen = new THREE.Group();
  const blue = paint(PAINT.blue, { rough: 0.3, wear: 0.02, axis: 'y' }), white = paint('#f3f3ef', { rough: 0.35, wear: 0.02, axis: 'y' });
  const parts = [[turned([[0, 0], [0.2, 0.06], [0.3, 0.55], [0.3, 0.9]], 20), paint('#123a78', { rough: 0.9 })], [turned([[0.3, 0.8], [0.5, 0.95], [0.72, 1.9], [0.78, 2]], 28), white], [turned([[0.78, 2], [0.86, 2.05], [0.86, 8.4], [0.8, 8.6], [0, 8.6]], 32), blue], [turned([[0.865, 4], [0.87, 4.02], [0.87, 6.9], [0.865, 6.92]], 32), white]];
  for (const [geo, mat] of parts) pen.add(mesh(geo, mat));
  scene.add(pen);
  const hold = { rx: 0.95, rz: -0.72 };
  const penMv = stage.mover(pen, { x: W / 2 + 6, y: 6, z: 4, ...hold });
  const rest = tall ? { x: -W / 2 + 6, y: 0.9, z: D / 2 + 5.6, rx: 0, ry: 0, rz: -Math.PI / 2 + 0.03 } : { x: W / 2 + 6.4, y: 0.8, z: -3, rx: Math.PI / 2, ry: 0, rz: 0.06 };

  stage.light({ from: V(-0.5, 1, -0.4) });
  let shown = null, wasRun = {};
  return {
    sheets, box, W, D,
    /** The value and the place in the series that a screen point stands for. */
    read(id, x, y) {
      const { scale, s } = sheets[id];
      const p = stage.onPlane(x, y, 0.07);
      if (!p) return null;
      return { i: Math.round(((p.x - box.x0) / (box.x1 - box.x0)) * (s.length - 1)), v: Math.max(scale.y0, Math.min(scale.y1, scale.y0 + ((box.z1 - p.z) / (box.z1 - box.z0)) * (scale.y1 - scale.y0))) };
    },
    at(id, k, v) { const { scale, s } = sheets[id]; return V(scale.X(k), 1.4, scale.Z(v ?? s[k].value)); },
    layout() {
      const pts = [];
      for (const x of [-W / 2 - 0.5, W / 2 + 0.5]) for (const z of [-D / 2 - 0.6, D / 2 + (tall ? 0.8 : 0.6)]) pts.push(V(x, 0, z));
      stage.frame({ points: pts, tilt: tall ? 68 : 62, fov: 24 });
    },
    /** How far the sheet goes up so that it ends above y = floor; the chart itself never leaves the screen. */
    clear(floor) {
      const y = (z) => stage.toScreen(V(0, 0, z)).y + stage.slid();
      return Math.max(0, Math.min(y(D / 2 + 0.3) - floor + 4, y(box.z0 - 0.9) - 8));
    },
    set({ on, open, run, mine, gap, drawing }) {
      if (on !== shown) {
        Object.values(sheets).forEach((it, i) => {
          const me = it.d.id === on;
          if (me && shown == null) it.mv.jump({ x: 0, ry: 0, y: 0.05 }); else if (me) it.mv.to({ x: 0, ry: 0, y: 0.05 }, { k: 90, c: 1 }); else if (it.d.id === shown || shown == null) it.mv.to({ x: (W + 26) * (i % 2 ? 1 : -1), ry: 0.12, y: 0 }, { k: 80 });
          if (me) it.rods.forEach((r, k) => { r.now.y = 12; r.to({ y: 0.72 }, { k: 260, delay: 0.25 + k * 0.1 }); });
        });
        shown = on;
      }
      const it = sheets[on];
      if (!it.line) { penMv.to(rest, { k: 60 }); return; }
      it.pins.forEach((p, k) => { if (k > it.from && k <= run && !(k <= (wasRun[on] ?? it.from))) { p.o.visible = true; p.to({ y: 0 }, { k: 420, c: 0.9 }); it.segs[k - 1].userData.go = true; } });
      wasRun[on] = run;
      it.ink(mine, gap);
      if (open) penMv.to(rest, { k: 60 });
      else { const [k, v] = mine.at(-1); penMv.to({ x: it.scale.X(k), z: it.scale.Z(v), y: drawing ? 0.08 : 0.5, ry: 0, ...hold }, { k: drawing ? 1400 : 110 }); }
    },
  };
}
