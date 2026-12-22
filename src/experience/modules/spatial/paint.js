// PLATFORM · Obsidian-Slate Architectural Tabletop painted map.
//
// Calm, low-frequency terrain inspired by dark editorial cartography:
//   - Smooth continuous obsidian-slate elevation ramp (no pixel grain, no mud)
//   - Recessive deep-teal sea, lakes and rivers (never competes with cobalt UI)
//   - Soft laser-cut plateau terraces on highlands + crisp minimal peak chevrons
//   - Two-layer organic vector forest canopies (zero polka-dot tree scatter)
// Zero farms, orchards, reeds, rocks, tufts or jagged cartoon mountain cones.
//
// Painted once per pack into an offscreen canvas and cached on `land`.

import { CELL, isolines, chaikin } from './terrain';

const K = 1.5; // backing-store pixels per world unit

const C = {
  // Recessive deep-teal water — quieter than cobalt player territory (#5aa8ff)
  deep: [13, 22, 31],
  sea: [17, 29, 41],
  shallow: [22, 39, 54],
  lagoon: [29, 51, 69],
  lake: [20, 36, 50],
  // Matte coastal edge & riparian accents
  sand: [35, 42, 50],
  forest: [25, 42, 40],
  marsh: [23, 37, 44],
};

// Smooth continuous obsidian-slate land ramp from valley floor to alpine ridge
const LAND_RAMP = [
  [0.0, [26, 30, 37]],
  [0.25, [31, 36, 44]],
  [0.5, [38, 44, 54]],
  [0.72, [49, 57, 69]],
  [0.88, [64, 74, 89]],
  [1.0, [88, 100, 118]],
];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function sampleLandRamp(v) {
  const t = clamp(v, 0, 1);
  for (let i = 1; i < LAND_RAMP.length; i++) {
    const [t0, c0] = LAND_RAMP[i - 1];
    const [t1, c1] = LAND_RAMP[i];
    if (t <= t1) return mixC(c0, c1, (t - t0) / Math.max(0.0001, t1 - t0));
  }
  return LAND_RAMP[LAND_RAMP.length - 1][1];
}

/** Multi-source BFS distance (in cells) from cells where src(k) is true. */
function distField(gw, gh, src) {
  const N = gw * gh;
  const d = new Float32Array(N).fill(1e9);
  const q = new Int32Array(N);
  let head = 0;
  let tail = 0;
  for (let k = 0; k < N; k++)
    if (src(k)) {
      d[k] = 0;
      q[tail++] = k;
    }
  while (head < tail) {
    const k = q[head++];
    const i = k % gw;
    const j = (k - i) / gw;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= gw || nj >= gh) continue;
        const nk = nj * gw + ni;
        const nd = d[k] + (di && dj ? 1.414 : 1);
        if (nd < d[nk]) {
          d[nk] = nd;
          q[tail++] = nk;
        }
      }
  }
  return d;
}

const CACHE = new WeakMap();

/** Everything static about the painted map, cached on the land object. */
export function paintedLand(land) {
  if (CACHE.has(land)) return CACHE.get(land);
  const { gw, gh, h, water, fbm } = land;
  const N = gw * gh;
  const seaDist = distField(gw, gh, (k) => water[k] === 1);
  const landDist = distField(gw, gh, (k) => water[k] !== 1 && water[k] !== 2);
  const wetDist = distField(gw, gh, (k) => water[k] === 2 || water[k] === 3);

  // Gentle sculptural relief (presentation only — engine keeps land.h)
  const relief = new Float32Array(N);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      if (water[k] === 1) relief[k] = -0.05;
      else if (water[k] === 2) relief[k] = Math.min(h[k], 0.02);
      else {
        const roll = (fbm(i / 15 + 61, j / 15 + 23) - 0.5) * 0.14;
        const valley = clamp(wetDist[k] / 5.5, 0, 1);
        const plain = 1 - sstep(0.48, 0.85, h[k]);
        relief[k] = h[k] + roll * valley * plain;
      }
    }

  const hw = new Float32Array(N);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      hw[k] = water[k] === 1 ? -0.05 : relief[k] + (fbm(i / 9 + 11, j / 9 + 5) - 0.5) * 0.032;
    }

  const shade = new Float32Array(N);
  const at = (arr, i, j) => arr[clamp(j, 0, gh - 1) * gw + clamp(i, 0, gw - 1)];
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) shade[j * gw + i] = -(at(relief, i + 1, j) - at(relief, i - 1, j) + (at(relief, i, j + 1) - at(relief, i, j - 1))) * 0.5;

  const out = { hw, relief, shade, seaDist, landDist, wetDist, canvas: null, K };
  CACHE.set(land, out);
  return out;
}

const bil = (arr, gw, gh, x, y) => {
  const fx = x / CELL;
  const fy = y / CELL;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  const tx = fx - i;
  const ty = fy - j;
  const g = (a, b) => arr[clamp(b, 0, gh - 1) * gw + clamp(a, 0, gw - 1)];
  return g(i, j) * (1 - tx) * (1 - ty) + g(i + 1, j) * tx * (1 - ty) + g(i, j + 1) * (1 - tx) * ty + g(i + 1, j + 1) * tx * ty;
};

/** The painted obsidian-slate tabletop canvas (W*K × H*K). */
export function paintLand(land) {
  const P = paintedLand(land);
  if (P.canvas) return P.canvas;
  const { W, H, gw, gh, water } = land;
  const { hw, shade, seaDist, landDist, wetDist } = P;

  // 1 · Smooth continuous elevation raster — zero grain, zero blotches
  const S0 = 0.75;
  const bw = Math.ceil(W * S0);
  const bh = Math.ceil(H * S0);
  const base = document.createElement('canvas');
  base.width = bw;
  base.height = bh;
  const bctx = base.getContext('2d');
  const img = bctx.createImageData(bw, bh);
  const px = img.data;
  for (let py = 0; py < bh; py++) {
    const y = py / S0;
    for (let qx = 0; qx < bw; qx++) {
      const x = qx / S0;
      const k = clamp(Math.round(y / CELL), 0, gh - 1) * gw + clamp(Math.round(x / CELL), 0, gw - 1);
      const wcode = water[k];
      let col;
      if (wcode === 1 || wcode === 2) {
        const d = bil(landDist, gw, gh, x, y);
        if (wcode === 2) col = d < 1.1 ? C.lagoon : d < 2.5 ? C.shallow : C.lake;
        else col = d < 1.1 ? C.lagoon : d < 3.1 ? C.shallow : d < 7.8 ? C.sea : C.deep;
      } else {
        const v = clamp(bil(hw, gw, gh, x, y), 0, 1);
        col = sampleLandRamp(v);
        const fo = sstep(0.32, 0.62, land.forestAt(x, y));
        if (fo > 0 && v <= 0.84) col = mixC(col, C.forest, fo * 0.52);
        const wd = bil(wetDist, gw, gh, x, y);
        if (wd < 2.2 && v < 0.32) col = mixC(col, C.marsh, (1 - wd / 2.2) * 0.45);
        if (bil(seaDist, gw, gh, x, y) < 1.35 && v < 0.18) col = mixC(col, C.sand, 0.65);
        const sh = bil(shade, gw, gh, x, y);
        const f = 1 + clamp(sh * 11, -0.22, 0.2);
        col = [clamp(col[0] * f, 0, 255), clamp(col[1] * f, 0, 255), clamp(col[2] * f, 0, 255)];
      }
      const o = (py * bw + qx) * 4;
      px[o] = col[0];
      px[o + 1] = col[1];
      px[o + 2] = col[2];
      px[o + 3] = 255;
    }
  }
  bctx.putImageData(img, 0, 0);

  const cv = document.createElement('canvas');
  cv.width = Math.round(W * K);
  cv.height = Math.round(H * K);
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(base, 0, 0, cv.width, cv.height);
  ctx.scale(K, K);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const poly = (pts, close) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (close) ctx.closePath();
  };
  const lines = (field, level) =>
    isolines(field, gw, gh, level)
      .filter((l) => l.pts.length > 3)
      .map((l) => ({ pts: chaikin(l.pts, l.closed, 2), closed: l.closed }));

  // 2 · Architectural plateau terraces on highlands (laser-cut cardstock feel)
  [0.42, 0.56, 0.7, 0.84].forEach((lv, i) => {
    const ls = lines(hw, lv);
    ctx.save();
    ctx.translate(1.8, 2.8);
    ctx.strokeStyle = `rgba(5,8,14,${0.24 + i * 0.04})`;
    ctx.lineWidth = 4.5;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.restore();
    ctx.save();
    ctx.translate(-0.6, -0.8);
    ctx.strokeStyle = `rgba(215,228,246,${0.12 + i * 0.03})`;
    ctx.lineWidth = 1.0;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.restore();
  });

  // 3 · Unified organic forest canopy blobs (replaces scattered polka-dot trees)
  const forestGrid = new Float32Array(gw * gh);
  for (let j = 1; j < gh - 1; j++) {
    for (let i = 1; i < gw - 1; i++) {
      const k = j * gw + i;
      if (water[k] === 1 || water[k] === 2 || hw[k] > 0.84) continue;
      forestGrid[k] = land.forestAt(i * CELL, j * CELL);
    }
  }
  const outerCanopy = lines(forestGrid, 0.44).filter((l) => l.closed);
  const innerCrown = lines(forestGrid, 0.62).filter((l) => l.closed);

  ctx.save();
  ctx.translate(2, 3);
  ctx.fillStyle = 'rgba(5,9,13,0.34)';
  for (const l of outerCanopy) (poly(l.pts, true), ctx.fill());
  ctx.restore();

  ctx.fillStyle = '#1b2f2b';
  ctx.strokeStyle = 'rgba(128,188,172,0.14)';
  ctx.lineWidth = 1.1;
  for (const l of outerCanopy) (poly(l.pts, true), ctx.fill(), ctx.stroke());

  ctx.fillStyle = '#223a34';
  ctx.strokeStyle = 'rgba(155,214,196,0.14)';
  ctx.lineWidth = 0.9;
  for (const l of innerCrown) (poly(l.pts, true), ctx.fill(), ctx.stroke());

  // 4 · Serene glassy coastlines and lake rims
  const seaMask = new Float32Array(gw * gh);
  const lakeMask = new Float32Array(gw * gh);
  for (let k = 0; k < gw * gh; k++) {
    seaMask[k] = water[k] === 1 ? 1 : 0;
    lakeMask[k] = water[k] === 2 ? 1 : 0;
  }
  for (const mask of [seaMask, lakeMask]) {
    const ls = lines(mask, 0.5);
    ctx.strokeStyle = 'rgba(72,134,174,0.12)';
    ctx.lineWidth = 7;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.strokeStyle = 'rgba(6,11,18,0.52)';
    ctx.lineWidth = 2.6;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.strokeStyle = 'rgba(154,198,226,0.28)';
    ctx.lineWidth = 1.2;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
  }

  // 5 · Recessive deep-teal rivers with quiet center thread
  for (const r of land.rivers) {
    const pts = r.pts;
    const n = pts.length;
    const wAt = (i) => (r.width ?? 1) * (2.5 + 4.8 * (i / Math.max(1, n - 1)));
    for (const [extra, color, kmul] of [
      [2.8, '#0e1b27', 1],
      [0, '#1e3b52', 1],
      [0, 'rgba(124,186,222,0.32)', 0.28],
    ]) {
      for (let i = 1; i < n; i++) {
        ctx.strokeStyle = color;
        ctx.lineWidth = wAt(i) * kmul + extra;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    }
  }

  // 6 · Minimal editorial peak chevrons (replaces spiky cartoon mountain cones)
  for (const p of land.peaks ?? []) {
    if (!p.name) continue;
    ctx.save();
    ctx.translate(p.x, p.y + 4);
    ctx.strokeStyle = 'rgba(5,8,14,0.6)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-11, 7);
    ctx.lineTo(0, -6);
    ctx.lineTo(11, 7);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(215,228,246,0.52)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, 7);
    ctx.lineTo(0, -6);
    ctx.lineTo(11, 7);
    ctx.stroke();
    ctx.restore();
  }

  P.canvas = cv;
  return cv;
}

export const PAINT_K = K;
