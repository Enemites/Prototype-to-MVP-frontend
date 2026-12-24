// PLATFORM · Spatial: the numbers behind the land you see.
//
// The engine knows cells, roads and areas. This turns them into smooth maps the
// 3D view can read: how far any point is from the shore, a river, a road or a
// border, how high it stands, and where trees and peaks may grow.
//   oriented(pack, tall)  the same world turned a quarter for a tall screen
//   fieldOf(pack, geo)    everything the view needs (cached per pack)

import { CELL, mulberry } from '../terrain';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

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

/** Exact distance to the nearest set texel (Felzenszwalb), plus which texel it was. */
function nearest(set, w, h) {
  const INF = 1e9;
  const f = new Float32Array(w * h);
  const src = new Int32Array(w * h);
  for (let k = 0; k < f.length; k++) {
    f[k] = set[k] ? 0 : INF;
    src[k] = k;
  }
  const n = Math.max(w, h);
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  const d = new Float32Array(n);
  const s = new Int32Array(n);
  const line = (at, len) => {
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < len; q++) {
      const fq = f[at(q)] + q * q;
      let x = (fq - f[at(v[k])] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (x <= z[k] && k > 0) {
        k--;
        x = (fq - f[at(v[k])] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      }
      if (x > z[k]) k++;
      else k = 0;
      v[k] = q;
      z[k] = k ? x : -INF;
      z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) ** 2 + f[at(v[k])];
      s[q] = src[at(v[k])];
    }
    for (let q = 0; q < len; q++) {
      f[at(q)] = d[q];
      src[at(q)] = s[q];
    }
  };
  for (let x = 0; x < w; x++) line((q) => q * w + x, h);
  for (let y = 0; y < h; y++) line((q) => y * w + q, w);
  for (let k = 0; k < f.length; k++) f[k] = Math.sqrt(f[k]);
  return { d: f, src };
}

/** Positive inside the set, negative outside, in world units. */
function signed(set, w, h, unit) {
  const no = new Uint8Array(set.length);
  for (let k = 0; k < set.length; k++) no[k] = set[k] ? 0 : 1;
  const a = nearest(no, w, h).d;
  const b = nearest(set, w, h).d;
  const out = new Float32Array(set.length);
  for (let k = 0; k < out.length; k++) out[k] = (set[k] ? a[k] - 0.5 : 0.5 - b[k]) * unit;
  return out;
}

function soften(f, w, h, times) {
  let a = f;
  for (let n = 0; n < times; n++) {
    const b = Float32Array.from(a);
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < w - 1; i++) {
        const k = j * w + i;
        b[k] = (a[k] * 4 + (a[k - 1] + a[k + 1] + a[k - w] + a[k + w]) * 2 + a[k - w - 1] + a[k - w + 1] + a[k + w - 1] + a[k + w + 1]) / 16;
      }
    a = b;
  }
  return a;
}

const CACHE = new WeakMap();
export const FINE = 4; // world units per texel
export const PAD = 200; // the maps reach this far past the sheet
export const GROW = 1.2; // how much larger than life a place stands

export function fieldOf(pack, geo) {
  if (CACHE.has(pack)) return CACHE.get(pack);
  const { land, areas, siteAt, edges } = geo;
  const { gw, gh, W, H, water } = land;
  const spots = Object.values(siteAt);
  const rnd = mulberry((pack.seed ?? 7) * 97 + 5);

  // the sheet becomes an island: a rounded shore that never cuts a place off
  const R = 260;
  const keep = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      if (water[k] === 1 || areas.owner[k] < 0) continue;
      const x = i * CELL;
      const y = j * CELL;
      const qx = Math.abs(x - W / 2) - (W / 2 - R);
      const qy = Math.abs(y - H / 2) - (H / 2 - R);
      const inside = R - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0);
      if (inside > 20 + (land.fbm(x / 120 + 50, y / 120) - 0.35) * 120 || spots.some((q) => Math.hypot(q.x - x, q.y - y) < 88)) keep[k] = 1;
    }

  // fine maps
  const w = Math.round((W + PAD * 2) / FINE);
  const h = Math.round((H + PAD * 2) / FINE);
  const X = (i) => (i + 0.5) * FINE - PAD;
  const Y = (j) => (j + 0.5) * FINE - PAD;
  const read = (arr) => (x, y) => {
    const fx = x / CELL;
    const fy = y / CELL;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    const g = (a, b) => (a < 0 || b < 0 || a >= gw || b >= gh ? 0 : arr[b * gw + a]);
    return (g(i, j) * (1 - tx) + g(i + 1, j) * tx) * (1 - ty) + (g(i, j + 1) * (1 - tx) + g(i + 1, j + 1) * tx) * ty;
  };
  const mask = (arr, times, cut = 0.5) => {
    const at = read(soften(arr, gw, gh, times));
    const out = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out[j * w + i] = at(X(i), Y(j)) > cut ? 1 : 0;
    return out;
  };
  const isLand = mask(keep, 5);
  const shore = soften(signed(isLand, w, h, FINE), w, h, 2);

  // rivers and lakes
  const wet = mask(Float32Array.from(water, (v) => (v === 2 ? 1 : 0)), 2);
  const stamp = (set, x, y, r) => {
    const i0 = Math.max(0, Math.floor((x - r + PAD) / FINE));
    const i1 = Math.min(w - 1, Math.ceil((x + r + PAD) / FINE));
    const j0 = Math.max(0, Math.floor((y - r + PAD) / FINE));
    const j1 = Math.min(h - 1, Math.ceil((y + r + PAD) / FINE));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(X(i) - x, Y(j) - y) <= r) set[j * w + i] = 1;
  };
  const trace = (set, pts, r) => {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
      for (let t = 0; t <= n; t++) stamp(set, a.x + ((b.x - a.x) * t) / n, a.y + ((b.y - a.y) * t) / n, r(i / pts.length));
    }
  };
  for (const r of land.rivers) trace(wet, r.pts, (t) => (r.width ?? 1) * (6 + 6.5 * t));
  const river = soften(signed(wet, w, h, FINE), w, h, 1);

  // roads
  const way = new Uint8Array(w * h);
  const roads = Object.values(edges).filter((e) => e.kind !== 'air' && e.kind !== 'sea');
  for (const e of roads) trace(way, e.geo.pts, () => (e.kind === 'highway' ? 6.5 : 4.4));
  const road = soften(signed(way, w, h, FINE), w, h, 1);

  // whose ground: this area, and the closest other one across the border
  const who = new Int16Array(w * h).fill(-1);
  const lead = new Float32Array(w * h); // by how much the strongest area leads: zero exactly on the border
  const soft = pack.regions.map((_, n) => {
    const f = new Float32Array(gw * gh);
    for (let k = 0; k < f.length; k++) f[k] = areas.owner[k] === n ? 1 : 0;
    return read(soften(f, gw, gh, 5));
  });
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let best = 0.02;
      let next = 0;
      const x = clamp(X(i), 0, W - 1);
      const y = clamp(Y(j), 0, H - 1);
      for (let n = 0; n < soft.length; n++) {
        const v = soft[n](x, y);
        if (v > best) {
          next = best;
          best = v;
          who[j * w + i] = n;
        } else if (v > next) next = v;
      }
      lead[j * w + i] = best - next;
    }
  // the sea takes the area of the closest land, so borders end cleanly at the shore
  const has = Uint8Array.from(who, (v) => (v >= 0 ? 1 : 0));
  const fill = nearest(has, w, h).src;
  for (let k = 0; k < who.length; k++) if (who[k] < 0) who[k] = who[fill[k]];
  const border = new Float32Array(w * h).fill(1e9);
  const other = new Int16Array(w * h).fill(-1);
  for (let n = 0; n < pack.regions.length; n++) {
    const set = Uint8Array.from(who, (v) => (v === n ? 1 : 0));
    const { d } = nearest(set, w, h);
    for (let k = 0; k < who.length; k++)
      if (who[k] !== n && d[k] < border[k]) {
        border[k] = d[k];
        other[k] = n;
      }
  }
  for (let k = 0; k < border.length; k++) border[k] = (border[k] - 0.5) * FINE;
  // close to the border the smooth lead gives a finer distance than counting texels
  const edge = soften(border, w, h, 2);
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      const k = j * w + i;
      if (edge[k] > 26 || !has[k]) continue;
      const flip = (q) => (who[q] === who[k] ? lead[q] : -lead[q]);
      const slope = Math.hypot(flip(k + 1) - flip(k - 1), flip(k + w) - flip(k - w)) / (2 * FINE);
      if (slope < 1e-4) continue;
      const fine = Math.min(30, lead[k] / slope);
      const t = step(12, 26, edge[k]);
      edge[k] = fine * (1 - t) + edge[k] * t;
    }

  const pick = (arr) => (x, y) => {
    const fx = clamp((x + PAD) / FINE - 0.5, 0, w - 1.001);
    const fy = clamp((y + PAD) / FINE - 0.5, 0, h - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const tx = fx - i;
    const ty = fy - j;
    return (arr[j * w + i] * (1 - tx) + arr[j * w + i + 1] * tx) * (1 - ty) + (arr[(j + 1) * w + i] * (1 - tx) + arr[(j + 1) * w + i + 1] * tx) * ty;
  };
  const shoreAt = pick(shore);
  const riverAt = pick(river);
  const roadAt = pick(road);
  const spotAt = (x, y) => {
    let d = 1e9;
    for (const q of spots) d = Math.min(d, Math.hypot(q.x - x, q.y - y));
    return d;
  };

  // how high the ground stands
  const hills = [...land.mountains.map((m) => ({ x: m.x, y: m.y, r: m.r ?? 200, h: m.h ?? 1 }))];
  const raw = (x, y) => {
    const ds = shoreAt(x, y);
    if (ds < 0) return Math.max(-34, ds * (0.5 + land.fbm(x / 90 + 7, y / 90) * 0.7));
    const calm = step(16, 90, Math.min(-roadAt(x, y), spotAt(x, y) - 44));
    let up = 13 + (land.fbm(x / 210 + 3, y / 210 + 8) - 0.45) * 30;
    for (const m of hills) {
      const d = Math.hypot(x - m.x, y - m.y) / m.r;
      if (d < 1.7) up += m.h * 44 * Math.exp(-d * d * 2.4) * (0.35 + 0.65 * calm);
    }
    up += (land.fbm(x / 46 + 90, y / 46) - 0.45) * 17 * calm + step(0.5, 0.66, land.fbm(x / 95 + 40, y / 95 + 11)) * 17 * calm;
    up = Math.max(9, up);
    const wide = 9 + land.fbm(x / 130 + 20, y / 130 + 60) * 46; // here a beach, there a cliff
    up *= 1 - Math.exp(-ds / wide);
    const dr = riverAt(x, y);
    if (dr > -34) up -= (up * 0.42 + 2) * step(-34, 6, dr);
    return up;
  };
  const pads = spots.map((q) => ({ ...q, z: Math.max(8, raw(q.x, q.y)) }));
  const heightAt = (x, y) => {
    let v = raw(x, y);
    const ds = shoreAt(x, y);
    for (const q of pads) {
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < 100 * GROW) v += (q.z - v) * (1 - step(58 * GROW, 100 * GROW, d)) * step(-4, 26, ds);
    }
    return v;
  };

  // peaks and woods: never on a road, a place, a name or in water
  const nearSpot = (x, y, rx, up, down) => spots.some((q) => Math.abs(q.x - x) < rx && y - q.y > -up && y - q.y < down);
  const dry = (x, y, m = 12) => shoreAt(x, y) > m && riverAt(x, y) < -9;
  const peaks = [];
  const peak = (x, y, size) => {
    if (!dry(x, y, size * 0.36) || riverAt(x, y) > -size * 0.34 - 8 || nearSpot(x, y, 84 + size * 0.42, 100, 70 + size * 0.95) || -roadAt(x, y) < 12 + size * 0.42) return;
    if (peaks.some((q) => Math.hypot(q.x - x, (q.y - y) * 1.3) < (q.size + size) * 0.42)) return;
    peaks.push({ x, y, size, spin: rnd() * 6.28, seed: Math.floor(rnd() * 1e6) });
  };
  for (const m of land.mountains) {
    const r = m.r ?? 200;
    peak(m.x, m.y + r * 0.08, r * 0.6 * Math.min(1.1, m.h ?? 1));
    for (let n = 0; n < 26; n++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.24 + rnd() * 0.72;
      peak(m.x + Math.cos(a) * r * d, m.y + Math.sin(a) * r * d * 0.8, r * (0.52 - d * 0.3) * (m.h ?? 1));
    }
  }
  for (const r of land.ridges)
    for (let i = 1; i < r.pts.length; i++) {
      const a = r.pts[i - 1];
      const b = r.pts[i];
      const n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 52));
      for (let t = 0; t < n; t++) peak(a.x + ((b.x - a.x) * (t + 0.5)) / n + (rnd() - 0.5) * 34, a.y + ((b.y - a.y) * (t + 0.5)) / n + (rnd() - 0.5) * 34, 46 + rnd() * 34);
    }
  const trees = [];
  for (let y = 12; y < H; y += 19)
    for (let x = 12; x < W; x += 19) {
      const px = x + (rnd() - 0.5) * 17;
      const py = y + (rnd() - 0.5) * 17;
      const wood = land.forestAt(px, py);
      const grove = land.fbm(px / 60 + 300, py / 60) > 0.56;
      if (rnd() > (wood > 0.5 ? 0.8 : grove ? 0.3 : 0.022)) continue;
      if (!dry(px, py, 15) || -roadAt(px, py) < 13 || nearSpot(px, py, 80, 84, 74)) continue;
      if (peaks.some((q) => Math.hypot(q.x - px, q.y - py) < q.size * 0.44)) continue;
      trees.push({ x: px, y: py, h: 0.78 + rnd() * 0.5, kind: heightAt(px, py) > 30 || land.fbm(px / 140, py / 140 + 70) > 0.5 ? 'pine' : 'oak', tone: rnd(), spin: rnd() * 6.28 });
    }

  const bridges = roads.flatMap((e) => (e.bridges ?? []).map((q) => ({ ...q, wide: e.kind === 'highway' })));
  const out = { W, H, w, h, shore, river, road, edge, who, other, heightAt, shoreAt, peaks, trees, bridges, pads, fieldAt: land.fieldAt, forestAt: land.forestAt };
  CACHE.set(pack, out);
  return out;
}
