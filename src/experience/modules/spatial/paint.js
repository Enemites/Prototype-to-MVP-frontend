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
  low: [47, 41, 36],
  grass: [44, 38, 34],
  meadow: [50, 44, 38],
  hill: [57, 50, 43],
  high: [65, 57, 48],
  rock: [76, 67, 57],
  snow: [118, 111, 100],
  forest: [37, 46, 35],
  field: [60, 53, 40],
};
const BANDS = [
  [0.16, 'low'],
  [0.32, 'grass'],
  [0.46, 'meadow'],
  [0.6, 'hill'],
  [0.74, 'high'],
  [0.88, 'rock'],
  [9, 'snow'],
];
const TREES = ['#3f5236', '#4a5e3c', '#38492f', '#53663f'];
const FIELDS = ['#4a4130', '#433d2c', '#4d4431', '#3f3a2b', '#514632'];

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
  // a wobbled height so bands and terrace lines read hand-drawn, not computed
  const hw = new Float32Array(N);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i;
      hw[k] = water[k] === 1 ? -0.05 : h[k] + (fbm(i / 7 + 11, j / 7 + 5) - 0.5) * 0.09;
    }
  const shade = new Float32Array(N);
  const at = (arr, i, j) => arr[clamp(j, 0, gh - 1) * gw + clamp(i, 0, gw - 1)];
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) shade[j * gw + i] = -(at(h, i + 1, j) - at(h, i - 1, j) + (at(h, i, j + 1) - at(h, i, j - 1))) * 0.5;
  const seaDist = distField(gw, gh, (k) => water[k] === 1); // land cells: how far from the sea
  const landDist = distField(gw, gh, (k) => water[k] !== 1 && water[k] !== 2); // water cells: how far from land
  const out = { hw, shade, seaDist, landDist, canvas: null, K };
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
  const { hw, shade, seaDist, landDist } = P;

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
        if (bil(seaDist, gw, gh, x, y) < 1.5 && v < 0.2) col = C.sand;
        const sh = bil(shade, gw, gh, x, y);
        const f = sh > 0.012 ? 1.09 : sh < -0.03 ? 0.8 : sh < -0.012 ? 0.9 : 1;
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

  // 2 · terrace edges (stylised contours, darker as you climb)
  [0.32, 0.46, 0.6, 0.74, 0.88].forEach((lv, i) => {
    ctx.strokeStyle = `rgba(0,0,0,${0.14 + i * 0.04})`;
    ctx.lineWidth = 1.1;
    for (const l of lines(hw, lv)) {
      poly(l.pts, l.closed);
      ctx.stroke();
    }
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

  // 5 · patchwork fields around settlements
  for (let y = 6; y < H; y += 19)
    for (let x = 6; x < W; x += 24) {
      const jx = x + (rnd() - 0.5) * 8;
      const jy = y + (rnd() - 0.5) * 6;
      const keep = rnd();
      if (land.fieldAt(jx, jy) < 0.78 || keep < 0.5 || !dry(jx, jy, 8)) continue;
      const ang = (land.fbm(jx / 260, jy / 260 + 3) - 0.5) * 1.6;
      const w = 15 + rnd() * 8;
      const hh = 9 + rnd() * 5;
      ctx.save();
      ctx.translate(jx, jy);
      ctx.rotate(ang);
      ctx.fillStyle = FIELDS[Math.floor(rnd() * FIELDS.length)];
      ctx.globalAlpha = 0.6;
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
      if (v > 0.1 && v < 0.46 && rnd() < 0.3 && dry(jx, jy, 4) && land.forestAt(jx, jy) < 0.3 && land.fieldAt(jx, jy) < 0.3) sprites.push({ k: 'tuft', x: jx, y: jy });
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
      sprites.push({ k: v > 0.6 ? 'pine' : 'tree', x: jx, y: jy, s: 3.8 + rnd() * 2.6, c: TREES[Math.floor(rnd() * TREES.length)] });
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
  sprites.sort((a, b) => a.y - b.y);

  for (const sp of sprites) {
    const { x, y } = sp;
    if (sp.k === 'tuft') {
      ctx.strokeStyle = 'rgba(107,106,74,0.35)';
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
