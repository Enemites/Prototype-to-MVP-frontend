// PLATFORM · procedural local terrain for the spatial module.
//
// The content pack never draws a map. It describes a place in a few
// abstract strokes — "mountains here, a ridge along this line, a river from
// here to the sea, the coast to the south, a reservoir, some forest" — plus
// region centres, sites and which sites are connected. Everything else is
// generated here, deterministically from the seed:
//
//   heightfield → hillshade, hypsometric tint, contour lines, peaks
//   rivers      → meandering channels that carve their valleys
//   roads       → A* over the terrain: they follow valleys, climb passes,
//                 merge into trunk roads and cross rivers on bridges
//   areas       → regions grown over the terrain (geodesic), so borders
//                 run along ridges and rivers instead of straight lines
//   land cover  → forest on slopes, rice fields around settlements
//
// Pure data (no DOM): the engine uses it for movement cost, line of sight,
// concealment; the view turns it into pictures.

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CELL = 8;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);

// ── noise ─────────────────────────────────────────────────────────────────
function makeNoise(seed) {
  const rnd = mulberry(seed);
  const P = new Uint8Array(512);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const val = (x, y) => P[(P[x & 255] + y) & 511] / 255;
  const v2 = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = smooth(x - xi);
    const yf = smooth(y - yi);
    const a = val(xi, yi);
    const b = val(xi + 1, yi);
    const c = val(xi, yi + 1);
    const d = val(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  const fbm = (x, y, o = 5) => {
    let s = 0;
    let amp = 0.5;
    let f = 1;
    for (let i = 0; i < o; i++) {
      s += v2(x * f, y * f) * amp;
      f *= 2.03;
      amp *= 0.5;
    }
    return s;
  };
  const ridged = (x, y) => {
    let s = 0;
    let amp = 0.5;
    let f = 1;
    for (let i = 0; i < 4; i++) {
      s += (1 - Math.abs(v2(x * f, y * f) * 2 - 1)) * amp;
      f *= 2.1;
      amp *= 0.5;
    }
    return s;
  };
  return { fbm, ridged };
}

function distToPolyline(px, py, pts) {
  let best = Infinity;
  let at = 0;
  let acc = 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - a.x) * dx + (py - a.y) * dy) / L2);
    const d = Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
    const seg = Math.sqrt(L2);
    if (d < best) {
      best = d;
      at = (acc + seg * t) / (total || 1);
    }
    acc += seg;
  }
  return { d: best, at };
}

const P = (q) => (Array.isArray(q) ? { x: q[0], y: q[1] } : q);

/** Meander a coarse river course into a natural channel. */
function meander(path, rnd) {
  const pts = path.map(P);
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(2, Math.round(L / 10));
    for (let k = 0; k < n; k++) dense.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  dense.push(pts[pts.length - 1]);
  const ph = rnd() * 6.28;
  const ph2 = rnd() * 6.28;
  let s = 0;
  return dense.map((q, i) => {
    const a = dense[Math.max(0, i - 1)];
    const b = dense[Math.min(dense.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L = Math.hypot(dx, dy) || 1;
    if (i) s += Math.hypot(q.x - dense[i - 1].x, q.y - dense[i - 1].y);
    const env = Math.min(1, i / 6, (dense.length - 1 - i) / 6);
    const off = (Math.sin(s / 46 + ph) * 16 + Math.sin(s / 17 + ph2) * 5) * env;
    return { x: q.x + (-dy / L) * off, y: q.y + (dx / L) * off };
  });
}

// ── the land ──────────────────────────────────────────────────────────────

export function buildLand(pack) {
  const world = pack.world ?? {};
  const W = world.width ?? 1600;
  const H = world.height ?? 1000;
  const seed = pack.seed ?? 7;
  const rnd = mulberry(seed * 7 + 3);
  const { fbm, ridged } = makeNoise(seed);
  const gw = Math.ceil(W / CELL) + 1;
  const gh = Math.ceil(H / CELL) + 1;
  const N = gw * gh;
  const h = new Float32Array(N);
  const water = new Uint8Array(N); // 0 land, 1 sea, 2 lake, 3 river
  const forest = new Uint8Array(N);
  const field = new Uint8Array(N);

  const mountains = (world.mountains ?? []).map((m) => ({ ...m, ...P(m.at) }));
  const ridges = (world.ridges ?? []).map((r) => ({ ...r, pts: r.path.map(P) }));
  const lakes = (world.lakes ?? []).map((l) => ({ ...l, ...P(l.at) }));
  const rivers = (world.rivers ?? []).map((r, i) => ({ ...r, pts: meander(r.path, mulberry(seed * 13 + i * 31)) }));
  const forests = (world.forests ?? []).map((f) => ({ ...f, ...P(f.at) }));
  const sea = world.sea;
  const coastAt = (x, y) => {
    if (!sea) return Infinity;
    const wob = (fbm(x / 160, y / 160 + 9) - 0.5) * 120 + (fbm(x / 50, y / 50 + 3) - 0.5) * 26;
    if (sea.edge === 'south') return sea.at * H + wob - y;
    if (sea.edge === 'north') return y - sea.at * H + wob;
    if (sea.edge === 'west') return x - sea.at * W + wob;
    return sea.at * W + wob - x; // east
  };

  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const x = i * CELL;
      const y = j * CELL;
      const k = j * gw + i;
      let v = 0.16 + fbm(x / 300, y / 300) * 0.24 + (fbm(x / 70, y / 70 + 40) - 0.5) * 0.05;
      for (const m of mountains) {
        const d = Math.hypot(x - m.x, y - m.y) / (m.r ?? 200);
        if (d < 2.2) v += (m.h ?? 1) * 0.7 * Math.exp(-d * d * 2.2) * (0.62 + 0.55 * ridged(x / 110, y / 110));
      }
      for (const r of ridges) {
        const { d } = distToPolyline(x, y, r.pts);
        const w = r.w ?? 70;
        if (d < w * 2.5) v += (r.h ?? 0.7) * 0.5 * Math.exp(-(d / w) * (d / w)) * (0.7 + 0.5 * ridged(x / 80, y / 80));
      }
      // rivers carve valleys and own their channel
      for (const r of rivers) {
        const { d, at } = distToPolyline(x, y, r.pts);
        v -= 0.2 * Math.exp(-(d / 110) * (d / 110)) * (0.6 + 0.4 * at);
        const w = (r.width ?? 1) * (2.5 + 5 * at);
        r.w0 = r.w0 ?? w;
        if (d < Math.max(5.8, w * 0.8 + 2)) water[k] = 3; // wide enough that no road slips through unbridged
      }
      const c = coastAt(x, y);
      if (c < 60) v *= clamp(c / 60, 0.15, 1);
      if (c < 0) water[k] = 1;
      for (const l of lakes) {
        const wob = (fbm(x / 40, y / 40 + 77) - 0.5) * 18;
        if (Math.hypot(x - l.x, (y - l.y) * 1.3) < (l.r ?? 60) + wob) water[k] = 2;
      }
      h[k] = v;
    }
  // normalise land heights to 0..1
  let lo = Infinity;
  let hi = -Infinity;
  for (let k = 0; k < N; k++)
    if (!water[k] || water[k] === 3) {
      lo = Math.min(lo, h[k]);
      hi = Math.max(hi, h[k]);
    }
  for (let k = 0; k < N; k++) {
    h[k] = water[k] === 1 ? -0.05 : (h[k] - lo) / (hi - lo || 1);
    if (water[k] === 2) h[k] = Math.min(h[k], 0.12);
  }
  const at = (i, j) => h[clamp(j, 0, gh - 1) * gw + clamp(i, 0, gw - 1)];
  const slope = new Float32Array(N);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) slope[j * gw + i] = Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) * 0.5;

  // land cover: forest on slopes and declared woods; fields near settlements
  const settlements = (pack.sites ?? []).filter((x) => x.at && ['city', 'town', 'village', 'market', 'farm'].includes(x.skin ?? x.kind));
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      if (water[k]) continue;
      const x = i * CELL;
      const y = j * CELL;
      const n = fbm(x / 90 + 200, y / 90);
      let fz = h[k] > 0.36 && h[k] < 0.8 && n > 0.47 ? 1 : 0;
      for (const f of forests) if (Math.hypot(x - f.x, y - f.y) < (f.r ?? 120) * (0.7 + n * 0.6)) fz = 1;
      let near = Infinity;
      for (const s of settlements) near = Math.min(near, Math.hypot(x - s.at[0], y - s.at[1]) / (60 + (s.size ?? 1) * 40));
      if (near < 2.4 && h[k] < 0.45 && slope[k] < 0.02) {
        field[k] = 1;
        fz = 0;
      }
      if (near < 0.6) fz = 0;
      forest[k] = fz;
    }

  const land = { W, H, gw, gh, h, water, slope, forest, field, rivers, lakes, mountains, ridges, sea, at, seed, fbm };
  land.heightAt = (x, y) => {
    const fx = x / CELL;
    const fy = y / CELL;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    return at(i, j) * (1 - tx) * (1 - ty) + at(i + 1, j) * tx * (1 - ty) + at(i, j + 1) * (1 - tx) * ty + at(i + 1, j + 1) * tx * ty;
  };
  land.cellOf = (x, y) => clamp(Math.round(y / CELL), 0, gh - 1) * gw + clamp(Math.round(x / CELL), 0, gw - 1);
  land.isForest = (x, y) => !!forest[land.cellOf(x, y)];
  const soft = (arr) => (x, y) => {
    const fx = x / CELL;
    const fy = y / CELL;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    const g = (a, b) => arr[clamp(b, 0, gh - 1) * gw + clamp(a, 0, gw - 1)];
    return g(i, j) * (1 - tx) * (1 - ty) + g(i + 1, j) * tx * (1 - ty) + g(i, j + 1) * (1 - tx) * ty + g(i + 1, j + 1) * tx * ty;
  };
  land.forestAt = soft(forest);
  land.fieldAt = soft(field);
  land.isWater = (x, y) => water[land.cellOf(x, y)];
  land.contours = contourLines(land);
  land.peaks = findPeaks(land, mountains, ridges);
  return land;
}

// ── marching squares (contours, region borders) ───────────────────────────

export function isolines(field, gw, gh, level, scale = CELL) {
  const segs = [];
  const v = (i, j) => field[j * gw + i];
  const lerp = (a, b, va, vb) => a + ((level - va) / (vb - va || 1e-6)) * (b - a);
  for (let j = 0; j < gh - 1; j++)
    for (let i = 0; i < gw - 1; i++) {
      const a = v(i, j);
      const b = v(i + 1, j);
      const c = v(i + 1, j + 1);
      const d = v(i, j + 1);
      const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const T = { x: lerp(i, i + 1, a, b), y: j };
      const R = { x: i + 1, y: lerp(j, j + 1, b, c) };
      const B = { x: lerp(i, i + 1, d, c), y: j + 1 };
      const L = { x: i, y: lerp(j, j + 1, a, d) };
      const add = (p, q) => segs.push([p, q]);
      switch (idx) {
        case 1: case 14: add(L, B); break;
        case 2: case 13: add(B, R); break;
        case 3: case 12: add(L, R); break;
        case 4: case 11: add(T, R); break;
        case 5: add(L, T); add(B, R); break;
        case 6: case 9: add(T, B); break;
        case 7: case 8: add(L, T); break;
        case 10: add(T, R); add(L, B); break;
        default:
      }
    }
  // chain segments into polylines
  const key = (p) => `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`;
  const ends = new Map();
  segs.forEach((s, n) => {
    for (const e of [0, 1]) {
      const k = key(s[e]);
      if (!ends.has(k)) ends.set(k, []);
      ends.get(k).push(n);
    }
  });
  const used = new Uint8Array(segs.length);
  const lines = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue;
    used[n] = 1;
    const line = [segs[n][0], segs[n][1]];
    for (const dir of [1, 0]) {
      for (;;) {
        const tip = dir ? line[line.length - 1] : line[0];
        const next = (ends.get(key(tip)) ?? []).find((m) => !used[m]);
        if (next == null) break;
        used[next] = 1;
        const s = segs[next];
        const other = key(s[0]) === key(tip) ? s[1] : s[0];
        if (dir) line.push(other);
        else line.unshift(other);
      }
    }
    lines.push({ pts: line.map((p) => ({ x: p.x * scale, y: p.y * scale })), closed: key(line[0]) === key(line[line.length - 1]) });
  }
  return lines;
}

export function chaikin(pts, closed, it = 2) {
  let p = pts;
  for (let k = 0; k < it; k++) {
    const out = [];
    const n = p.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i];
      const b = p[(i + 1) % n];
      out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    if (!closed) {
      out.unshift(p[0]);
      out.push(p[n - 1]);
    }
    p = out;
  }
  return p;
}

export const pathOf = (pts, closed) => `${pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}${closed ? ' Z' : ''}`;

function contourLines(land) {
  const out = [];
  for (let lv = 0.12, n = 0; lv < 0.98; lv += 0.07, n++) {
    for (const l of isolines(land.h, land.gw, land.gh, lv)) {
      if (l.pts.length < 6) continue;
      out.push({ d: pathOf(chaikin(l.pts, l.closed, 1), l.closed), index: n % 3 === 2, level: lv });
    }
  }
  return out;
}

function findPeaks(land, mountains, ridges) {
  const out = [];
  const seeds = [...mountains.map((m) => ({ x: m.x, y: m.y, r: (m.r ?? 200) * 0.6, name: m.name })), ...ridges.filter((r) => r.name).map((r) => ({ ...r.pts[Math.floor(r.pts.length / 2)], r: 120, name: r.name }))];
  for (const s of seeds) {
    let best = null;
    for (let y = s.y - s.r; y <= s.y + s.r; y += CELL)
      for (let x = s.x - s.r; x <= s.x + s.r; x += CELL) {
        if (x < 0 || y < 0 || x > land.W || y > land.H) continue;
        const v = land.heightAt(x, y);
        if (!best || v > best.v) best = { x, y, v };
      }
    if (best) out.push({ ...best, name: s.name, m: Math.round(300 + best.v * 2100) });
  }
  return out;
}

// ── roads: A* over the terrain ────────────────────────────────────────────

class Heap {
  constructor() {
    this.a = [];
  }
  push(k, p) {
    const a = this.a;
    a.push([p, k]);
    let i = a.length - 1;
    while (i > 0) {
      const q = (i - 1) >> 1;
      if (a[q][0] <= a[i][0]) break;
      [a[q], a[i]] = [a[i], a[q]];
      i = q;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top?.[1];
  }
  get size() {
    return this.a.length;
  }
}

const NB = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

function astar(land, a, b, used, kind) {
  const { gw, gh, h, slope, water } = land;
  const s = land.cellOf(a.x, a.y);
  const t = land.cellOf(b.x, b.y);
  const g = new Float32Array(gw * gh).fill(Infinity);
  const prev = new Int32Array(gw * gh).fill(-1);
  const heap = new Heap();
  g[s] = 0;
  heap.push(s, 0);
  const tx = t % gw;
  const ty = Math.floor(t / gw);
  const hw = kind === 'highway' ? 0.5 : 1;
  while (heap.size) {
    const u = heap.pop();
    if (u === t) break;
    const ux = u % gw;
    const uy = Math.floor(u / gw);
    for (const [dx, dy, L] of NB) {
      const x = ux + dx;
      const y = uy + dy;
      if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
      const v = y * gw + x;
      const w = water[v];
      if ((w === 1 || w === 2) && v !== t) continue;
      let c = L * (1 + slope[v] * 260 * hw + Math.max(0, h[v] - 0.55) * 3);
      if (w === 3 && water[u] !== 3) c += 26; // bridges are expensive — roads share them
      if (used[v]) c *= 0.55; // join existing roads: trunk lines emerge
      const ng = g[u] + c;
      if (ng < g[v]) {
        g[v] = ng;
        prev[v] = u;
        heap.push(v, ng + Math.hypot(x - tx, y - ty));
      }
    }
  }
  if (prev[t] < 0 && s !== t) return null;
  const cells = [];
  for (let c = t; c >= 0; c = prev[c]) {
    cells.unshift(c);
    if (c === s) break;
  }
  return cells;
}

function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const a = pts[0];
  const b = pts[pts.length - 1];
  let idx = -1;
  let dmax = 0;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((pts[i].x - a.x) * dy - (pts[i].y - a.y) * dx) / L;
    if (d > dmax) {
      dmax = d;
      idx = i;
    }
  }
  if (dmax < eps) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplify(pts.slice(idx), eps)];
}

export function withLength(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, length: cum[cum.length - 1], d: pathOf(pts, false) };
}

function catmull(pts, per = 5) {
  if (pts.length < 3) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Build every road of the pack over the land. Returns {id → road}. */
export function buildRoads(land, sitesAt, paths) {
  const used = new Uint8Array(land.gw * land.gh);
  const roads = {};
  // longest / most important first so trunks form and branches join them
  const order = paths
    .map((p, i) => ({ ...p, id: p.id ?? `e${i}` }))
    .sort((p, q) => (q.kind === 'highway') - (p.kind === 'highway') || dist(sitesAt[q.a], sitesAt[q.b]) - dist(sitesAt[p.a], sitesAt[p.b]));
  for (const p of order) {
    const a = sitesAt[p.a];
    const b = sitesAt[p.b];
    if (!a || !b) continue;
    let pts;
    let bridges = [];
    if (p.kind === 'sea' || p.kind === 'air') {
      const mid = { x: (a.x + b.x) / 2 + (b.y - a.y) * 0.12, y: (a.y + b.y) / 2 - (b.x - a.x) * 0.12 };
      pts = catmull([a, mid, b], 12);
    } else {
      const cells = astar(land, a, b, used, p.kind);
      if (!cells) continue;
      cells.forEach((c) => (used[c] = 1));
      const raw = cells.map((c) => ({ x: (c % land.gw) * CELL, y: Math.floor(c / land.gw) * CELL }));
      raw[0] = a;
      raw[raw.length - 1] = b;
      pts = catmull(simplify(raw, 3.2), 4);
      // bridges: the middle of every wet stretch along the road
      const g0 = withLength(pts);
      let run = null;
      for (let d = 0; d <= g0.length; d += 3) {
        const q = along(g0, d / g0.length);
        const wet = land.isWater(q.x, q.y) === 3;
        if (wet && !run) run = { a: d };
        if (!wet && run) {
          const m = along(g0, (run.a + d) / 2 / g0.length);
          bridges.push({ x: m.x, y: m.y, ang: m.ang, len: Math.max(14, d - run.a + 8) });
          run = null;
        }
      }
      bridges = bridges.filter((q, i) => !bridges.slice(0, i).some((r) => dist(q, r) < 20));
    }
    const geo = withLength(pts);
    // climbing cost: average gradient along the road
    let climb = 0;
    for (let i = 1; i < pts.length; i++) climb += Math.abs(land.heightAt(pts[i].x, pts[i].y) - land.heightAt(pts[i - 1].x, pts[i - 1].y));
    const grade = p.kind === 'sea' || p.kind === 'air' ? 0 : climb / Math.max(1, geo.length / 100);
    roads[p.id] = { id: p.id, a: p.a, b: p.b, kind: p.kind ?? 'road', name: p.name, geo, bridges, grade, speedK: 1 / (1 + grade * 1.6) };
  }
  return roads;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ── areas grown over the terrain ──────────────────────────────────────────

export function buildAreas(land, regions, sites = []) {
  const { gw, gh, slope, water } = land;
  const N = gw * gh;
  const owner = new Int16Array(N).fill(-1);
  const g = new Float32Array(N).fill(Infinity);
  const heap = new Heap();
  regions.forEach((r, i) => {
    const c = land.cellOf(r.at[0], r.at[1]);
    g[c] = 0;
    owner[c] = i;
    heap.push(c, 0);
  });
  while (heap.size) {
    const u = heap.pop();
    const ux = u % gw;
    const uy = Math.floor(u / gw);
    for (const [dx, dy, L] of NB) {
      const x = ux + dx;
      const y = uy + dy;
      if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
      const v = y * gw + x;
      if (water[v] === 1) continue; // the sea belongs to no area; lakes do
      // borders settle on ridges and rivers, and wander like real boundaries
      const wander = 0.65 + land.fbm(x / 9, y / 9 + 31) * 0.9;
      const c = L * wander * (1 + slope[v] * 420) + (water[v] === 3 && water[u] !== 3 ? 140 : 0);
      if (g[u] + c < g[v]) {
        g[v] = g[u] + c;
        owner[v] = owner[u];
        heap.push(v, g[v]);
      }
    }
  }
  // smooth indicator field per region → closed outlines
  const areas = regions.map((r, idx) => {
    // pad the field beyond the sheet so outlines close off-sheet (the frame clips them)
    const PAD = 3;
    const pw = gw + PAD * 2;
    const ph = gh + PAD * 2;
    const f = new Float32Array(pw * ph);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) f[(j + PAD) * pw + i + PAD] = owner[j * gw + i] === idx ? 1 : 0;
    for (let j = PAD; j < ph - PAD; j++) {
      f[j * pw + PAD - 1] = f[j * pw + PAD];
      f[j * pw + pw - PAD] = f[j * pw + pw - PAD - 1];
    }
    for (let i = 0; i < pw; i++) {
      f[(PAD - 1) * pw + i] = f[PAD * pw + i];
      f[(ph - PAD) * pw + i] = f[(ph - PAD - 1) * pw + i];
    }
    const b = blur(blur(f, pw, ph), pw, ph);
    const lines = isolines(b, pw, ph, 0.5).filter((l) => l.pts.length > 8);
    const d = lines.map((l) => pathOf(chaikin(l.pts.map((q) => ({ x: q.x - PAD * CELL, y: q.y - PAD * CELL })), l.closed, 2), true)).join(' ');
    let cells = 0;
    for (let k = 0; k < N; k++) if (owner[k] === idx) cells++;
    // label where it has room: deep inside the area, away from settlements
    let best = { x: r.at[0], y: r.at[1], score: -1 };
    for (let j = 6; j < gh - 6; j += 2)
      for (let i = 6; i < gw - 6; i += 2) {
        const k = j * gw + i;
        if (owner[k] !== idx || water[k]) continue;
        let inside = true;
        for (const [dx, dy] of [[6, 0], [-6, 0], [0, 4], [0, -4], [5, 3], [-5, 3], [5, -3], [-5, -3]]) if (owner[(j + dy) * gw + i + dx] !== idx) inside = false;
        if (!inside) continue;
        const x = i * CELL;
        const y = j * CELL;
        let near = 999;
        for (const q of sites) near = Math.min(near, Math.hypot(q.x - x, q.y - y));
        const score = Math.min(near, 160) - Math.hypot(x - r.at[0], y - r.at[1]) * 0.15;
        if (score > best.score) best = { x, y, score };
      }
    return { id: r.id, d, cells, label: best };
  });
  return { owner, areas, regionAt: (x, y) => regions[owner[land.cellOf(x, y)]]?.id ?? null };
}

function blur(f, gw, gh) {
  const out = new Float32Array(f.length);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      let s = 0;
      let n = 0;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          const x = i + di;
          const y = j + dj;
          if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
          s += f[y * gw + x];
          n++;
        }
      out[j * gw + i] = s / n;
    }
  return out;
}

// ── sight: viewsheds over the terrain ─────────────────────────────────────

/** Rays from an observer that stop at ridges higher than the observer can see over. */
export function viewshed(land, x, y, r, rays = 56) {
  const h0 = land.heightAt(x, y) + 0.05;
  const pts = [];
  for (let k = 0; k < rays; k++) {
    const a = (k / rays) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    let reach = r;
    let maxSlope = -Infinity;
    for (let d = 14; d <= r; d += 12) {
      const px = x + ca * d;
      const py = y + sa * d;
      const hh = land.heightAt(px, py);
      const s = (hh - h0) / d;
      if (s > maxSlope) maxSlope = s;
      // hidden once the terrain ahead rises above the line of sight by a margin
      if (hh > h0 + 0.035 && s >= maxSlope - 1e-6 && d > 30) {
        reach = d + 10;
        break;
      }
    }
    pts.push({ x: x + ca * reach, y: y + sa * reach, reach });
  }
  return { x, y, r, pts };
}

export function inView(vs, px, py) {
  const dx = px - vs.x;
  const dy = py - vs.y;
  const d = Math.hypot(dx, dy);
  if (d > vs.r) return false;
  let a = Math.atan2(dy, dx);
  if (a < 0) a += Math.PI * 2;
  const n = vs.pts.length;
  const f = (a / (Math.PI * 2)) * n;
  const i = Math.floor(f) % n;
  const j = (i + 1) % n;
  const reach = vs.pts[i].reach + (vs.pts[j].reach - vs.pts[i].reach) * (f - Math.floor(f));
  return d <= reach;
}

// ── shared geometry helpers ───────────────────────────────────────────────

export function smoothOpen(pts) {
  return pathOf(catmull(pts, 6), false);
}

/** Point + heading at a fraction along a geometry (reverse = travelling b→a). */
export function along(geo, frac, reverse = false) {
  const f = Math.max(0, Math.min(1, reverse ? 1 - frac : frac));
  const target = f * geo.length;
  let i = 1;
  while (i < geo.cum.length - 1 && geo.cum[i] < target) i++;
  const a = geo.pts[i - 1];
  const b = geo.pts[i];
  const seg = geo.cum[i] - geo.cum[i - 1] || 1;
  const t = (target - geo.cum[i - 1]) / seg;
  const ang = Math.atan2(b.y - a.y, b.x - a.x) + (reverse ? Math.PI : 0);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang };
}

/** Building footprints for a settlement, seeded so they never jump. */
export function footprints(x, y, size, seed, kind = 'town') {
  const rnd = mulberry(seed);
  const out = [];
  const R = kind === 'city' ? 34 + size * 10 : kind === 'village' ? 14 + size * 6 : 22 + size * 9;
  const max = kind === 'city' ? 70 : kind === 'village' ? 12 : 34;
  const grid = rnd() * Math.PI;
  for (let n = 0; n < max * 4 && out.length < max; n++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * R;
    // streets: snap to a rotated grid so the town reads as planned blocks
    let bx = Math.cos(a) * d;
    let by = Math.sin(a) * d * 0.85;
    const u = bx * Math.cos(grid) + by * Math.sin(grid);
    const v = -bx * Math.sin(grid) + by * Math.cos(grid);
    if (Math.abs(u % 22) < 3.5 || Math.abs(v % 18) < 3) continue;
    bx += x;
    by += y;
    const w = kind === 'city' && rnd() < 0.3 ? 9 + rnd() * 6 : 4 + rnd() * 4;
    const hh = 3.5 + rnd() * 3.5;
    if (out.some((q) => Math.abs(q.x - bx) < (q.w + w) / 2 + 1.2 && Math.abs(q.y - by) < (q.h + hh) / 2 + 1.2)) continue;
    out.push({ x: bx, y: by, w, h: hh, rot: (grid * 180) / Math.PI, lit: rnd(), tall: kind === 'city' && rnd() < 0.18 });
  }
  return { blocks: out, r: R };
}
