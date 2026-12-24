// PLATFORM · Spatial: the board you look at.
//
// The engine knows places, roads and areas. This file turns them into one
// bright island: every area is a tile, everything that is not a decision
// (trees, peaks, rivers) is drawn once onto a canvas and never moves.
//   oriented(pack, tall)  the same world turned a quarter for a tall screen
//   groundOf(pack, geo)   outlines, trees, peaks (cached per pack)
//   paintUnder / paintOver  the two still layers around the coloured tiles

import { CELL, isolines, chaikin, pathOf, mulberry } from './terrain';

// ── a tall screen gets the same world, turned ─────────────────────────────

const TURNED = new WeakMap();
const EDGE = { south: 'east', north: 'west', west: 'south', east: 'north' };

/** East goes up, so the rival comes from the top and you hold the bottom. */
export function oriented(pack, tall) {
  if (!tall) return pack;
  if (TURNED.has(pack)) return TURNED.get(pack);
  const W = pack.world?.width ?? 1600;
  const H = pack.world?.height ?? 1000;
  const p = ([x, y]) => [y, W - x];
  const at = (o) => (Array.isArray(o?.at) ? { ...o, at: p(o.at) } : o);
  const path = (o) => ({ ...o, path: o.path.map(p) });
  const w = pack.world ?? {};
  const sea = w.sea && { ...w.sea, edge: EDGE[w.sea.edge] ?? 'north', at: ['west', 'east'].includes(w.sea.edge) ? 1 - w.sea.at : w.sea.at };
  const out = {
    ...pack,
    world: { ...w, width: H, height: W, sea, mountains: w.mountains?.map(at), lakes: w.lakes?.map(at), forests: w.forests?.map(at), rivers: w.rivers?.map(path), ridges: w.ridges?.map(path) },
    regions: pack.regions.map(at),
    sites: pack.sites.map(at),
    script: pack.script?.map((e) => ({ ...at(e), ...(Array.isArray(e.v) ? { v: [e.v[1], -e.v[0]] } : null) })),
  };
  TURNED.set(pack, out);
  return out;
}

// ── outlines and decoration ───────────────────────────────────────────────

function soften(f, w, h, times) {
  let a = f;
  for (let n = 0; n < times; n++) {
    const b = new Float32Array(a.length);
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < w - 1; i++) {
        const k = j * w + i;
        b[k] = (a[k] * 2 + a[k - 1] + a[k + 1] + a[k - w] + a[k + w] + (a[k - w - 1] + a[k - w + 1] + a[k + w - 1] + a[k + w + 1]) * 0.7) / 8.8;
      }
    a = b;
  }
  return a;
}

const CACHE = new WeakMap();

export function groundOf(pack, geo) {
  if (CACHE.has(pack)) return CACHE.get(pack);
  const { land, areas, siteAt, edges } = geo;
  const { gw, gh, W, H, water } = land;
  const spots = Object.values(siteAt);
  const rnd = mulberry((pack.seed ?? 7) * 97 + 5);
  const PAD = 4;
  const pw = gw + PAD * 2;
  const ph = gh + PAD * 2;

  // the sheet becomes an island: a rounded shore that never cuts a place off
  const R = 250;
  const keep = new Uint8Array(gw * gh);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      if (water[k] === 1 || areas.owner[k] < 0) continue;
      const x = i * CELL;
      const y = j * CELL;
      const qx = Math.abs(x - W / 2) - (W / 2 - R);
      const qy = Math.abs(y - H / 2) - (H / 2 - R);
      const inside = R - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
      if (inside > 26 + (land.fbm(x / 120 + 50, y / 120) - 0.35) * 110 || spots.some((q) => Math.hypot(q.x - x, q.y - y) < 86)) keep[k] = 1;
    }
  const outline = (test, soft = 5) => {
    const f = new Float32Array(pw * ph);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (test(j * gw + i)) f[(j + PAD) * pw + i + PAD] = 1;
    return isolines(soften(f, pw, ph, soft), pw, ph, 0.5)
      .filter((l) => l.pts.length > 14)
      .map((l) => pathOf(chaikin(l.pts.map((q) => ({ x: q.x - PAD * CELL, y: q.y - PAD * CELL })), true, 2), true))
      .join(' ');
  };
  const tiles = pack.regions.map((r, n) => ({ id: r.id, d: outline((k) => keep[k] && areas.owner[k] === n) }));
  const shore = outline((k) => keep[k]);
  const lakes = outline((k) => water[k] === 2, 2);

  // where decoration may not stand: on roads, on places and their names, in water
  const busy = new Set();
  const cellKey = (x, y) => `${Math.floor(x / 14)},${Math.floor(y / 14)}`;
  for (const e of Object.values(edges)) for (const q of e.geo.pts) busy.add(cellKey(q.x, q.y));
  for (const e of Object.values(edges))
    for (let i = 1; i < e.geo.pts.length; i++) {
      const a = e.geo.pts[i - 1];
      const b = e.geo.pts[i];
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 10);
      for (let t = 0; t <= n; t++) busy.add(cellKey(a.x + ((b.x - a.x) * t) / n, a.y + ((b.y - a.y) * t) / n));
    }
  const onRoad = (x, y, r) => {
    for (let dx = -r; dx <= r; dx += 12) for (let dy = -r; dy <= r; dy += 12) if (busy.has(cellKey(x + dx, y + dy))) return true;
    return false;
  };
  const nearSpot = (x, y, rx, up, down) => spots.some((q) => Math.abs(q.x - x) < rx && y - q.y > -up && y - q.y < down);
  const dry = (x, y) => {
    for (const [dx, dy] of [[0, 0], [14, 0], [-14, 0], [0, 12], [0, -8]]) {
      const k = land.cellOf(x + dx, y + dy);
      if (!keep[k] || water[k]) return false;
    }
    return true;
  };

  const things = [];
  const peak = (x, y, h) => {
    if (!dry(x, y) || nearSpot(x, y, 86 + h * 0.4, 60, 70 + h) || onRoad(x, y - h * 0.2, 26 + h * 0.2)) return;
    if (things.some((q) => q.peak && Math.hypot(q.x - x, (q.y - y) * 1.6) < (q.h + h) * 0.5)) return;
    things.push({ peak: true, x, y, h, lean: (rnd() - 0.5) * 0.3 });
  };
  for (const m of land.mountains) {
    const r = m.r ?? 200;
    peak(m.x, m.y + r * 0.12, r * 0.52 * Math.min(1.1, m.h ?? 1));
    for (let n = 0; n < 11; n++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.22 + rnd() * 0.62;
      peak(m.x + Math.cos(a) * r * d, m.y + Math.sin(a) * r * d * 0.72, r * (0.46 - d * 0.28) * (m.h ?? 1));
    }
  }
  for (const r of land.ridges)
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1];
      const b = r.pts[i];
      for (let t = 0.12; t < 1; t += 0.33) peak(a.x + (b.x - a.x) * t + (rnd() - 0.5) * 30, a.y + (b.y - a.y) * t + (rnd() - 0.5) * 30, 40 + rnd() * 26);
    }
  for (let y = 20; y < H; y += 27)
    for (let x = 20; x < W; x += 27) {
      const px = x + (rnd() - 0.5) * 22;
      const py = y + (rnd() - 0.5) * 20;
      const wood = land.forestAt(px, py) > 0.5;
      if (rnd() > (wood ? 0.74 : 0.035)) continue;
      if (!dry(px, py) || onRoad(px, py - 6, 15) || nearSpot(px, py, 78, 62, 66)) continue;
      if (things.some((q) => q.peak && Math.abs(q.x - px) < q.h * 0.62 && py - q.y > -q.h * 0.9 && py - q.y < 8)) continue;
      things.push({ x: px, y: py, h: 15 + rnd() * 9, tone: rnd() });
    }
  things.sort((a, b) => a.y - b.y);

  const out = { W, H, tiles, shore, lakes, things, rivers: land.rivers, roads: Object.values(edges) };
  CACHE.set(pack, out);
  return out;
}

// ── painting ──────────────────────────────────────────────────────────────

export const SPILL = 90; // the canvas reaches this far past the sheet

function begin(cv, g, k) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const sc = k * dpr;
  cv.width = Math.round((g.W + SPILL * 2) * sc);
  cv.height = Math.round((g.H + SPILL * 2) * sc);
  const c = cv.getContext('2d');
  c.setTransform(sc, 0, 0, sc, SPILL * sc, SPILL * sc);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  return c;
}

/** Under the tiles: shallow water, the shadow of the island, its cliff. */
export function paintUnder(cv, g, k) {
  const c = begin(cv, g, k);
  const shore = new Path2D(g.shore);
  c.save();
  c.translate(0, 12);
  for (const [w, a] of [[128, 0.16], [84, 0.2], [44, 0.3]]) {
    c.strokeStyle = `rgba(214,246,247,${a})`;
    c.lineWidth = w;
    c.stroke(shore);
  }
  c.restore();
  c.save();
  c.translate(0, 26);
  c.fillStyle = 'rgba(16,72,98,0.26)';
  c.fill(shore);
  c.restore();
  for (let y = 16; y >= 2; y -= 2) {
    c.save();
    c.translate(0, y);
    c.fillStyle = y > 9 ? '#a98b62' : '#c7aa7c';
    c.fill(shore);
    c.restore();
  }
}

/** Over the tiles: rivers, roads, trees, peaks. */
export function paintOver(cv, g, k) {
  const c = begin(cv, g, k);
  const shore = new Path2D(g.shore);
  c.save();
  c.clip(shore);
  // light from the top left: a soft rim on the shore
  c.strokeStyle = 'rgba(255,255,255,0.5)';
  c.lineWidth = 9;
  c.save();
  c.translate(0, 3);
  c.stroke(shore);
  c.restore();
  c.strokeStyle = 'rgba(72,56,30,0.14)';
  c.lineWidth = 10;
  c.save();
  c.translate(0, -4);
  c.stroke(shore);
  c.restore();

  const wet = (color, more) => {
    c.strokeStyle = color;
    for (const r of g.rivers) {
      const n = r.pts.length;
      for (let i = 1; i < n; i++) {
        c.lineWidth = (r.width ?? 1) * (7 + 10 * (i / n)) + more;
        c.beginPath();
        c.moveTo(r.pts[i - 1].x, r.pts[i - 1].y);
        c.lineTo(r.pts[i].x, r.pts[i].y);
        c.stroke();
      }
    }
  };
  wet('rgba(60,84,84,0.2)', 5);
  wet('#7cc7de', 0);
  if (g.lakes) {
    const lake = new Path2D(g.lakes);
    c.strokeStyle = 'rgba(60,84,84,0.2)';
    c.lineWidth = 5;
    c.stroke(lake);
    c.fillStyle = '#7cc7de';
    c.fill(lake);
  }
  c.restore();

  const line = (r) => {
    c.beginPath();
    r.geo.pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    c.stroke();
  };
  const roads = g.roads.filter((r) => r.kind !== 'air');
  c.strokeStyle = 'rgba(74,58,34,0.3)';
  for (const r of roads) {
    c.setLineDash(r.kind === 'sea' ? [10, 14] : []);
    c.lineWidth = r.kind === 'highway' ? 20 : 15;
    line(r);
  }
  c.strokeStyle = '#fffdf7';
  for (const r of roads) {
    c.setLineDash(r.kind === 'sea' ? [10, 14] : []);
    c.lineWidth = r.kind === 'highway' ? 14 : 10;
    line(r);
  }
  c.setLineDash([]);

  for (const q of g.things) (q.peak ? drawPeak : drawTree)(c, q);
}

function drawTree(c, { x, y, h, tone }) {
  c.fillStyle = 'rgba(42,52,30,0.22)';
  c.beginPath();
  c.ellipse(x + h * 0.22, y + 1, h * 0.52, h * 0.22, 0, 0, Math.PI * 2);
  c.fill();
  const r = h * 0.52;
  c.fillStyle = tone > 0.5 ? '#3f9168' : '#4a9d73';
  c.beginPath();
  c.arc(x, y - h * 0.62, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = tone > 0.5 ? '#63b384' : '#74c093';
  c.beginPath();
  c.arc(x - r * 0.22, y - h * 0.62 - r * 0.24, r * 0.66, 0, Math.PI * 2);
  c.fill();
}

function drawPeak(c, { x, y, h, lean }) {
  const w = h * 1.34;
  const tip = x + lean * h * 0.5;
  const mid = x + w * 0.1;
  c.fillStyle = 'rgba(58,48,32,0.18)';
  c.beginPath();
  c.ellipse(x + w * 0.12, y + 1, w * 0.6, h * 0.13, 0, 0, Math.PI * 2);
  c.fill();
  const face = (color, pts) => {
    c.fillStyle = color;
    c.strokeStyle = color;
    c.lineWidth = Math.min(5, h * 0.07);
    c.beginPath();
    pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fill();
    c.stroke();
  };
  face('#8fa0b4', [[tip, y - h], [x + w * 0.5, y], [mid, y]]);
  face('#c3cfdc', [[tip, y - h], [mid, y], [x - w * 0.5, y]]);
  if (h > 46) {
    const at = (f, side) => [tip + (x + side * w * 0.5 - tip) * f, y - h + h * f];
    const m = [tip + (mid - tip) * 0.36, y - h + h * 0.36];
    face('#dbe4ee', [[tip, y - h], at(0.32, 1), [m[0] + w * 0.06, m[1] - h * 0.07], m]);
    face('#ffffff', [[tip, y - h], m, [m[0] - w * 0.09, m[1] - h * 0.08], at(0.34, -1)]);
  }
}
