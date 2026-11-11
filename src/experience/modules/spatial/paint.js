// PLATFORM · the painted game map.
//
// The same geography the engine plays on (heights, sea, lakes, rivers,
// forests, fields from terrain.js) is painted in a stylised, game-like
// register: flat banded biomes with a toon light, outlined terraces, foam on
// the coast, ribbon rivers, sprite forests, patchwork fields and mountain
// sprites with snow caps. Not realistic on purpose — readable, cheap and
// consistent for any content.
//
// Painted once per pack into an offscreen canvas (≈150 ms) and reused.

import { CELL, isolines, chaikin } from './terrain';

const K = 1.5; // backing-store pixels per world unit

const C = {
  // the same warm, dark diorama ground as the plant (Pabrik Hidup), so both
  // live modules read as one world: earth tones, muted greens, slate water
  deep: [22, 35, 45],
  sea: [29, 48, 62],
  shallow: [39, 64, 78],
  lagoon: [52, 80, 92],
  lake: [37, 60, 76],
  sand: [70, 62, 49],
  low: [43, 38, 33],
  low2: [48, 42, 36],
  grass: [53, 46, 39],
  meadow: [57, 50, 42],
  hill: [63, 55, 46],
  high: [70, 61, 51],
  rock: [79, 70, 59],
  snow: [118, 111, 100],
  forest: [37, 46, 35],
  field: [60, 53, 40],
  meadow2: [64, 70, 46], // grassy patches
  dirt: [92, 76, 56], // dry, bare ground
  marsh: [38, 49, 43], // wet ground by rivers and lakes
};
const BANDS = [
  [0.1, 'low'],
  [0.2, 'low2'],
  [0.32, 'grass'],
  [0.46, 'meadow'],
  [0.6, 'hill'],
  [0.74, 'high'],
  [0.88, 'rock'],
  [9, 'snow'],
];
const TREES = ['#3f5236', '#4a5e3c', '#38492f', '#53663f'];
const FIELDS = ['#5a4d33', '#4b4a30', '#5d5236', '#454731', '#62553a', '#4f5634'];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  const { W, H, gw, gh, h, water, fbm } = land;
  const N = gw * gh;
  const seaDist = distField(gw, gh, (k) => water[k] === 1); // land cells: how far from the sea
  const landDist = distField(gw, gh, (k) => water[k] !== 1 && water[k] !== 2); // water cells: how far from land
  const wetDist = distField(gw, gh, (k) => water[k] === 2 || water[k] === 3); // how far from rivers and lakes
  // relief: the model's height plus gentle swells and hollows, so even the
  // plains read as ground with valleys and rises. Presentation only — the
  // world model keeps land.h. Flattens toward rivers (valley floors) and on
  // the mountains (they have their own relief already).
  const relief = new Float32Array(N);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      if (water[k] === 1) relief[k] = -0.05;
      else if (water[k] === 2) relief[k] = Math.min(h[k], 0.02);
      else {
        const roll = (fbm(i / 13 + 61, j / 13 + 23) - 0.5) * 0.2 + (fbm(i / 5 + 7, j / 5 + 91) - 0.5) * 0.035;
        const valley = clamp(wetDist[k] / 5, 0, 1);
        const plain = 1 - sstep(0.5, 0.85, h[k]);
        relief[k] = h[k] + roll * valley * plain;
      }
    }
  // a wobbled height so colour bands read hand-drawn, not computed
  const hw = new Float32Array(N);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      hw[k] = water[k] === 1 ? -0.05 : relief[k] + (fbm(i / 7 + 11, j / 7 + 5) - 0.5) * 0.06;
    }
  const shade = new Float32Array(N);
  const at = (arr, i, j) => arr[clamp(j, 0, gh - 1) * gw + clamp(i, 0, gw - 1)];
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) shade[j * gw + i] = -(at(relief, i + 1, j) - at(relief, i - 1, j) + (at(relief, i, j + 1) - at(relief, i, j - 1))) * 0.5;
  // coarse patches of ground cover (meadow, bare earth) so no plain stays plain
  const cover = new Float32Array(N);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) cover[j * gw + i] = fbm(i / 6 + 40, j / 6 + 17);
  const out = { hw, relief, shade, seaDist, landDist, wetDist, cover, canvas: null, K };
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

function bandOf(v) {
  for (let b = 0; b < BANDS.length; b++) if (v < BANDS[b][0]) return b;
  return BANDS.length - 1;
}

/** The painted day map as a canvas (W*K × H*K). */
export function paintLand(land) {
  const P = paintedLand(land);
  if (P.canvas) return P.canvas;
  const { W, H, gw, gh, water } = land;
  const { hw, shade, seaDist, landDist, wetDist, cover } = P;

  // 1 · flat biome raster at 0.75 px / unit, upscaled (soft, painterly edges)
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
        if (wcode === 2) col = d < 1.1 ? C.lagoon : d < 2.4 ? C.shallow : C.lake;
        else col = d < 1.1 ? C.lagoon : d < 3 ? C.shallow : d < 7.5 ? C.sea : C.deep;
      } else {
        const v = bil(hw, gw, gh, x, y);
        col = C[BANDS[bandOf(v)][1]];
        const fo = sstep(0.35, 0.6, land.forestAt(x, y));
        if (fo > 0) col = mixC(col, C.forest, fo * 0.85);
        const fi = sstep(0.4, 0.62, land.fieldAt(x, y));
        if (fi > 0) col = mixC(col, C.field, fi * 0.25);
        // ground cover: grassy patches and bare earth break up the plains
        if (fo < 0.3 && fi < 0.3 && v < 0.58) {
          const cv = bil(cover, gw, gh, x, y);
          if (cv > 0.58) col = mixC(col, C.meadow2, sstep(0.58, 0.7, cv) * 0.45);
          else if (cv < 0.38) col = mixC(col, C.dirt, sstep(0.38, 0.26, cv) * 0.35);
        }
        // wet ground along rivers and lakes
        const wd = bil(wetDist, gw, gh, x, y);
        if (wd < 2.4 && v < 0.34) col = mixC(col, C.marsh, (1 - wd / 2.4) * 0.6);
        if (bil(seaDist, gw, gh, x, y) < 1.5 && v < 0.2) col = C.sand;
        const sh = bil(shade, gw, gh, x, y);
        // a fine grain so a surface reads as ground, not as a flat fill
        const grain = 0.975 + ((((qx * 73856093) ^ (py * 19349663)) >>> 0) % 997) / 997 * 0.05;
        // continuous hillshade (light from the north-west) + valleys sit darker
        const f = (1 + Math.max(-0.42, Math.min(0.3, sh * 15))) * (0.84 + Math.min(1, v) * 0.3) * grain;
        col = [col[0] * f, col[1] * f, col[2] * f];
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
  const lines = (field, level) => isolines(field, gw, gh, level).filter((l) => l.pts.length > 3).map((l) => ({ pts: chaikin(l.pts, l.closed, 2), closed: l.closed }));

  // 2 · stepped terraces on the high ground: each band a raised plate of the
  //     diorama (a drop shadow below its edge); the plains get contours
  [0.46, 0.6, 0.74, 0.88].forEach((lv, i) => {
    const ls = lines(hw, lv);
    ctx.save();
    ctx.translate(1.6, 2.4);
    ctx.strokeStyle = `rgba(0,0,0,${0.18 + i * 0.03})`;
    ctx.lineWidth = 3.4;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.restore();
  });

  // 3 · coast and lake shores: a soft band, then a crisp foam line
  const seaMask = new Float32Array(gw * gh);
  const lakeMask = new Float32Array(gw * gh);
  for (let k = 0; k < gw * gh; k++) {
    seaMask[k] = water[k] === 1 ? 1 : 0;
    lakeMask[k] = water[k] === 2 ? 1 : 0;
  }
  for (const [mask, dark] of [
    [seaMask, 'rgba(8,16,22,0.55)'],
    [lakeMask, 'rgba(8,16,22,0.6)'],
  ]) {
    const ls = lines(mask, 0.5);
    ctx.strokeStyle = 'rgba(143,193,216,0.08)';
    ctx.lineWidth = 9;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3.2;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
    ctx.strokeStyle = 'rgba(237,232,221,0.32)';
    ctx.lineWidth = 1.5;
    for (const l of ls) (poly(l.pts, l.closed), ctx.stroke());
  }

  // 4 · rivers: casing, body, a light thread down the middle
  for (const r of land.rivers) {
    const pts = r.pts;
    const n = pts.length;
    const wAt = (i) => (r.width ?? 1) * (2.5 + 5 * (i / (n - 1)));
    for (const [extra, color, kmul] of [
      [3.2, '#1b3242', 1],
      [0, '#4a7c98', 1],
      [0, 'rgba(143,193,216,0.55)', 0.3],
    ])
      for (let i = 1; i < n; i++) {
        ctx.strokeStyle = color;
        ctx.lineWidth = wAt(i) * kmul + extra;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
  }

  const rnd = rng((land.seed ?? 7) * 977 + 13);
  const dry = (x, y, pad = 6) => !land.isWater(x, y) && !land.isWater(x + pad, y) && !land.isWater(x - pad, y) && !land.isWater(x, y + pad) && !land.isWater(x, y - pad);

  // 4b · wet ground: reeds and puddles along rivers and lakes
  for (let y = 4; y < H; y += 10)
    for (let x = 4; x < W; x += 11) {
      const jx = x + rnd() * 9;
      const jy = y + rnd() * 8;
      if (land.isWater(jx, jy)) continue;
      const wd = bil(wetDist, gw, gh, jx, jy);
      const v = bil(hw, gw, gh, jx, jy);
      if (wd > 2.6 || v > 0.34 || rnd() > 0.6) continue;
      if (rnd() < 0.22) {
        ctx.fillStyle = 'rgba(40,70,88,0.85)';
        ctx.beginPath();
        ctx.ellipse(jx, jy, 2.8 + rnd() * 3.2, 1.4 + rnd() * 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(143,193,216,0.3)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(128,134,84,0.6)';
        ctx.lineWidth = 0.8;
        for (let r = -1; r <= 1; r++) {
          const h = 3.5 + rnd() * 3;
          ctx.beginPath();
          ctx.moveTo(jx + r * 1.6, jy);
          ctx.lineTo(jx + r * 1.6 + r * 0.8, jy - h);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(60,44,30,0.8)';
        ctx.fillRect(jx - 0.6, jy - 6.4, 1.2, 2.2);
      }
    }

  // 4c · orchards: rows of small trees in the ring around the fields
  for (let y = 8; y < H; y += 46)
    for (let x = 8; x < W; x += 54) {
      const cx = x + rnd() * 20;
      const cy = y + rnd() * 16;
      const fz = land.fieldAt(cx, cy);
      if (fz < 0.3 || fz > 0.78 || rnd() < 0.4 || !dry(cx, cy, 16)) continue;
      if (bil(hw, gw, gh, cx, cy) > 0.5 || land.forestAt(cx, cy) > 0.3) continue;
      const ang = (land.fbm(cx / 200, cy / 200 + 9) - 0.5) * 1.4;
      const rows = 3 + Math.floor(rnd() * 2);
      const cols = 4 + Math.floor(rnd() * 2);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const tx = (c - (cols - 1) / 2) * 6.2;
          const ty = (r - (rows - 1) / 2) * 6;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(tx + 1.2, ty + 1.6, 2.4, 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4a5c3a';
          ctx.beginPath();
          ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(150,170,110,0.3)';
          ctx.beginPath();
          ctx.arc(tx - 0.7, ty - 0.8, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      ctx.restore();
    }

  // 5 · patchwork fields around settlements
  for (let y = 6; y < H; y += 19)
    for (let x = 6; x < W; x += 24) {
      const jx = x + (rnd() - 0.5) * 8;
      const jy = y + (rnd() - 0.5) * 6;
      const keep = rnd();
      if (land.fieldAt(jx, jy) < 0.86 || keep < 0.5 || !dry(jx, jy, 8)) continue;
      const ang = (land.fbm(jx / 260, jy / 260 + 3) - 0.5) * 1.6;
      const big = rnd() < 0.25;
      const w = big ? 24 + rnd() * 10 : 12 + rnd() * 10;
      const hh = big ? 14 + rnd() * 6 : 8 + rnd() * 6;
      ctx.save();
      ctx.translate(jx, jy);
      ctx.rotate(ang);
      ctx.fillStyle = FIELDS[Math.floor(rnd() * FIELDS.length)];
      ctx.globalAlpha = 0.62; // the slope's light shows through: fields lie on the ground
      ctx.fillRect(-w / 2, -hh / 2, w, hh);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 0.7;
      for (let f = -w / 2 + 3; f < w / 2; f += 3.2) {
        ctx.beginPath();
        ctx.moveTo(f, -hh / 2 + 1);
        ctx.lineTo(f, hh / 2 - 1);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(20,26,16,0.55)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-w / 2, -hh / 2, w, hh);
      ctx.restore();
    }

  // 6 · sprites, painted back to front: grass tufts, hills, trees, mountains
  const sprites = [];
  for (let y = 4; y < H; y += 22)
    for (let x = 4; x < W; x += 22) {
      const jx = x + rnd() * 18;
      const jy = y + rnd() * 18;
      const v = bil(hw, gw, gh, jx, jy);
      if (v > 0.06 && v < 0.5 && rnd() < 0.25 && dry(jx, jy, 4) && land.forestAt(jx, jy) < 0.3 && land.fieldAt(jx, jy) < 0.3) sprites.push({ k: 'tuft', x: jx, y: jy });
    }
  for (let y = 6; y < H; y += 30)
    for (let x = 6; x < W; x += 34) {
      const jx = x + rnd() * 22;
      const jy = y + rnd() * 18;
      const v = bil(hw, gw, gh, jx, jy);
      if (v > 0.5 && v < 0.64 && rnd() < 0.55 && dry(jx, jy, 10) && land.forestAt(jx, jy) < 0.5) sprites.push({ k: 'hill', x: jx, y: jy, s: 9 + rnd() * 6 });
    }
  for (let y = 4; y < H; y += 9.5)
    for (let x = 4; x < W; x += 10) {
      const jx = x + (rnd() - 0.5) * 8;
      const jy = y + (rnd() - 0.5) * 8;
      const f = land.forestAt(jx, jy);
      if (f < 0.42 || rnd() > (f - 0.3) * 1.4 || !dry(jx, jy, 5)) continue;
      const v = bil(hw, gw, gh, jx, jy);
      if (v > 0.86) continue;
      sprites.push({ k: v > 0.6 ? 'pine' : 'tree', x: jx, y: jy, s: 3.8 + rnd() * 2.6, c: TREES[Math.floor(rnd() * TREES.length)], sh: bil(shade, gw, gh, jx, jy) * 15 });
    }
  for (let y = 0; y < H; y += 24)
    for (let x = 0; x < W; x += 26) {
      const jx = x + rnd() * 20;
      const jy = y + rnd() * 18;
      const v = bil(hw, gw, gh, jx, jy);
      if (v < 0.63 || rnd() > 0.85 || land.isWater(jx, jy)) continue;
      sprites.push({ k: 'mtn', x: jx, y: jy, s: 9 + (v - 0.63) * 62 + rnd() * 5, snow: v > 0.8 });
    }
  for (const p of land.peaks ?? []) sprites.push({ k: 'mtn', x: p.x, y: p.y + 6, s: 34, snow: true, named: true });
  // rocky ground on steep or high slopes, scrub on the mid slopes
  for (let y = 4; y < H; y += 16)
    for (let x = 4; x < W; x += 17) {
      const jx = x + rnd() * 14;
      const jy = y + rnd() * 12;
      if (!dry(jx, jy, 4) || land.forestAt(jx, jy) > 0.4) continue;
      const v = bil(hw, gw, gh, jx, jy);
      const sl = bil(land.slope, gw, gh, jx, jy);
      if ((sl > 0.012 || (v > 0.5 && v < 0.75)) && rnd() < 0.32) sprites.push({ k: 'rock', x: jx, y: jy, s: 1.6 + rnd() * 2.2, n: 1 + Math.floor(rnd() * 3) });
      else if (v > 0.28 && v < 0.56 && rnd() < 0.18 && land.fieldAt(jx, jy) < 0.4) sprites.push({ k: 'scrub', x: jx, y: jy, s: 1.6 + rnd() * 1.2 });
    }
  sprites.sort((a, b) => a.y - b.y);
  // a canopy facing away from the light sits in the slope's shadow, one
  // facing it catches a little more sun — the wood follows the ground
  const litTree = (x, y, r, sh = 0) => {
    if (sh < -0.03) {
      ctx.fillStyle = `rgba(6,8,6,${Math.min(0.5, -sh * 1.3)})`;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.02, 0, Math.PI * 2);
      ctx.fill();
    } else if (sh > 0.05) {
      ctx.fillStyle = `rgba(190,200,140,${Math.min(0.2, sh * 0.6)})`;
      ctx.beginPath();
      ctx.arc(x - r * 0.2, y - r * 0.25, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  for (const sp of sprites) {
    const { x, y } = sp;
    if (sp.k === 'rock') {
      for (let r = 0; r < sp.n; r++) {
        const rx = x + r * sp.s * 1.6 - sp.s;
        const ry = y + (r % 2) * sp.s * 0.7;
        const rs = sp.s * (1 - r * 0.18);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(rx + 0.8, ry + 0.9, rs * 1.1, rs * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#665d52';
        ctx.beginPath();
        ctx.ellipse(rx, ry, rs, rs * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(160,150,132,0.45)';
        ctx.beginPath();
        ctx.ellipse(rx - rs * 0.25, ry - rs * 0.25, rs * 0.5, rs * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }
    if (sp.k === 'scrub') {
      for (const [dx, dy] of [[0, 0], [sp.s * 1.3, sp.s * 0.4], [-sp.s * 1.1, sp.s * 0.5]]) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(x + dx + 0.7, y + dy + 0.8, sp.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3f4a31';
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, sp.s, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }
    if (sp.k === 'tuft') {
      ctx.strokeStyle = 'rgba(120,124,80,0.5)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - 2.5, y - 2.5);
      ctx.lineTo(x - 0.5, y + 1);
      ctx.lineTo(x + 0.6, y - 3);
      ctx.lineTo(x + 1.6, y + 1);
      ctx.lineTo(x + 3.4, y - 2);
      ctx.stroke();
    } else if (sp.k === 'hill') {
      const s = sp.s;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 1.5, s * 1.15, s * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a4137';
      ctx.beginPath();
      ctx.moveTo(x - s, y);
      ctx.quadraticCurveTo(x - s * 0.2, y - s * 1.05, x + s, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.moveTo(x + s * 0.05, y - s * 0.52);
      ctx.quadraticCurveTo(x + s * 0.55, y - s * 0.35, x + s, y);
      ctx.lineTo(x + s * 0.1, y);
      ctx.closePath();
      ctx.fill();
    } else if (sp.k === 'tree') {
      const s = sp.s;
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(x + 1.8, y + s * 0.75, s * 0.95, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2f24';
      ctx.fillRect(x - 0.6, y, 1.2, s * 0.7);
      ctx.fillStyle = sp.c;
      ctx.beginPath();
      ctx.arc(x, y - s * 0.15, s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(140,170,110,0.3)';
      ctx.beginPath();
      ctx.arc(x - s * 0.32, y - s * 0.5, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,12,6,0.55)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(x, y - s * 0.15, s, 0, Math.PI * 2);
      ctx.stroke();
      litTree(x, y - s * 0.15, s, sp.sh);
    } else if (sp.k === 'pine') {
      const s = sp.s * 1.15;
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(x + 2, y + 1.5, s * 0.8, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#34452f';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.9);
      ctx.lineTo(x + s * 0.85, y + 0.8);
      ctx.lineTo(x - s * 0.85, y + 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(120,150,100,0.26)';
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.9);
      ctx.lineTo(x, y + 0.8);
      ctx.lineTo(x - s * 0.85, y + 0.8);
      ctx.closePath();
      ctx.fill();
      litTree(x, y - s * 0.5, s * 0.9, sp.sh);
    } else if (sp.k === 'mtn') {
      const s = sp.s;
      const top = { x: x + s * 0.05, y: y - s };
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(x + s * 0.25, y + s * 0.38, s * 1.05, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      // lit face (light from the west) and shadow face
      ctx.fillStyle = sp.named ? '#7a6d5d' : '#6e6254';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.95, y + s * 0.38);
      ctx.lineTo(top.x, top.y);
      ctx.lineTo(x + s * 0.22, y + s * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = sp.named ? '#463c33' : '#3e362e';
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(x + s * 0.95, y + s * 0.38);
      ctx.lineTo(x + s * 0.22, y + s * 0.42);
      ctx.closePath();
      ctx.fill();
      if (sp.snow) {
        ctx.fillStyle = '#d6cdbb';
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(x + s * 0.34, y - s * 0.5);
        ctx.lineTo(x + s * 0.14, y - s * 0.44);
        ctx.lineTo(x - s * 0.02, y - s * 0.56);
        ctx.lineTo(x - s * 0.18, y - s * 0.42);
        ctx.lineTo(x - s * 0.38, y - s * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(80,90,110,0.45)';
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(x + s * 0.34, y - s * 0.5);
        ctx.lineTo(x + s * 0.14, y - s * 0.44);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(12,10,8,0.7)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.95, y + s * 0.38);
      ctx.lineTo(top.x, top.y);
      ctx.lineTo(x + s * 0.95, y + s * 0.38);
      ctx.stroke();
    }
  }

  P.canvas = cv;
  return cv;
}

export const PAINT_K = K;
