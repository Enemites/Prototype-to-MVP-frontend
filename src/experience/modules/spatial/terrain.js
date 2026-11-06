// PLATFORM · procedural geography for the spatial module.
//
// A content pack (written by the world model) never draws a map. It names
// regions with a centre point, sites and the paths between them, and picks a
// terrain archetype + seed. Everything visual — coastline, relief, borders,
// road geometry, urban fabric — is generated here, deterministically, so the
// same pack always produces the same place.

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

const TAU = Math.PI * 2;

/** Closed Catmull-Rom spline through points → smooth SVG path. */
export function smoothClosed(pts) {
  const n = pts.length;
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

/** Open Catmull-Rom spline. */
export function smoothOpen(pts) {
  if (pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/** A noisy blob around a centre — one landmass lobe. */
function blob(cx, cy, r, rnd, rough = 0.22, squash = 0.82) {
  const k = [rnd() * TAU, rnd() * TAU, rnd() * TAU, rnd() * TAU];
  const pts = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const n = Math.sin(a * 2 + k[0]) * 0.45 + Math.sin(a * 3 + k[1]) * 0.3 + Math.sin(a * 5 + k[2]) * 0.18 + Math.sin(a * 9 + k[3]) * 0.07;
    const rr = r * (1 + rough * n);
    pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * squash });
  }
  return pts;
}

/**
 * Land = union of lobes around every region centre (so every region is on
 * land by construction), plus a few seeded satellite islets for texture.
 * Archetypes: 'continent' (one connected mass), 'archipelago' (islands),
 * 'inland' (all land, no sea).
 */
export function buildTerrain({ seed = 7, archetype = 'continent', regions, width, height }) {
  const rnd = mulberry(seed);
  if (archetype === 'inland') {
    return { lobes: [], inland: true, islets: [], relief: relief(regions, rnd, 200), bbox: { x0: 0, y0: 0, x1: width, y1: height } };
  }
  const r = archetype === 'archipelago' ? 150 : 210;
  const radius = (g) => (g.size ?? 1) * r * (g.island ? 0.66 : 1);
  const lobes = [];
  regions.forEach((g) => {
    lobes.push(blob(g.at[0], g.at[1], radius(g), rnd, archetype === 'archipelago' ? 0.28 : 0.24));
    // peninsulas and capes so the coast reads as geography, not a bubble
    const n = 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < n; k++) {
      const a = rnd() * TAU;
      const d = radius(g) * (0.7 + rnd() * 0.25);
      lobes.push(blob(g.at[0] + Math.cos(a) * d, g.at[1] + Math.sin(a) * d * 0.8, radius(g) * (0.32 + rnd() * 0.18), rnd, 0.3));
    }
  });
  // bridges between near regions on a continent so it reads as one mass
  if (archetype === 'continent') {
    for (let i = 0; i < regions.length; i++)
      for (let j = i + 1; j < regions.length; j++) {
        const a = regions[i].at;
        const b = regions[j].at;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d < r * 2.1 && !regions[i].island && !regions[j].island) lobes.push(blob((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r * 0.66, rnd, 0.25));
      }
  }
  const islets = [];
  for (let i = 0; i < 9; i++) {
    const x = 60 + rnd() * (width - 120);
    const y = 60 + rnd() * (height - 120);
    if (regions.some((g) => Math.hypot(g.at[0] - x, g.at[1] - y) < r * 1.25)) continue;
    islets.push(blob(x, y, 14 + rnd() * 26, rnd, 0.35));
  }
  const xs = regions.map((g) => g.at[0]);
  const ys = regions.map((g) => g.at[1]);
  const bbox = { x0: Math.min(...xs) - r, y0: Math.min(...ys) - r * 0.85, x1: Math.max(...xs) + r, y1: Math.max(...ys) + r * 0.85 };
  return { lobes, islets, inland: false, relief: relief(regions, rnd, r), bbox };
}

/** Contour rings (relief) — a few concentric noisy rings inside some regions. */
function relief(regions, rnd, r) {
  const rings = [];
  regions.forEach((g, i) => {
    if (i % 2 === 1 && rnd() < 0.5) return;
    const ox = (rnd() - 0.5) * r * 0.5;
    const oy = (rnd() - 0.5) * r * 0.4;
    [0.62, 0.44, 0.28].forEach((s) => rings.push(blob(g.at[0] + ox, g.at[1] + oy, r * s, mulberry(i * 31 + 7), 0.3, 0.7)));
  });
  return rings;
}

// ── Voronoi regions (half-plane clipping; n is small) ─────────────────────

function clip(poly, px, py, nx, ny) {
  // keep points with (p - P)·n <= 0
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a.x - px) * nx + (a.y - py) * ny;
    const db = (b.x - px) * nx + (b.y - py) * ny;
    if (da <= 0) out.push(a);
    if (da * db < 0) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

export function voronoi(regions, width, height) {
  const rect = [
    { x: -400, y: -400 },
    { x: width + 400, y: -400 },
    { x: width + 400, y: height + 400 },
    { x: -400, y: height + 400 },
  ];
  const cells = regions.map((g, i) => {
    let poly = rect;
    const [sx, sy] = g.at;
    regions.forEach((h, j) => {
      if (i === j) return;
      const [tx, ty] = h.at;
      poly = clip(poly, (sx + tx) / 2, (sy + ty) / 2, tx - sx, ty - sy);
    });
    return { id: g.id, poly };
  });
  // unique border edges between neighbours (for dashed borders + adjacency)
  const key = (p) => `${Math.round(p.x)}:${Math.round(p.y)}`;
  const seen = new Map();
  cells.forEach((c) => {
    c.poly.forEach((a, k) => {
      const b = c.poly[(k + 1) % c.poly.length];
      const id = [key(a), key(b)].sort().join('|');
      const hit = seen.get(id);
      if (hit) hit.cells.push(c.id);
      else seen.set(id, { a, b, cells: [c.id] });
    });
  });
  const borders = [...seen.values()].filter((e) => e.cells.length === 2);
  const adjacency = {};
  borders.forEach((e) => {
    const [p, q] = e.cells;
    (adjacency[p] ??= new Set()).add(q);
    (adjacency[q] ??= new Set()).add(p);
  });
  return { cells, borders, adjacency };
}

export const polyPath = (poly) => `${poly.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} Z`;
export const centroid = (poly) => {
  const n = poly.length || 1;
  return { x: poly.reduce((s, p) => s + p.x, 0) / n, y: poly.reduce((s, p) => s + p.y, 0) / n };
};

// ── Paths (roads, sea lanes, air corridors) ───────────────────────────────

/**
 * Geometry for a path between two points. Roads wander a little (seeded),
 * sea lanes curve gently, air corridors are near-straight arcs. Returns a
 * polyline with cumulative lengths so units can be placed at any progress.
 */
export function routeGeometry(a, b, kind, seed) {
  const rnd = mulberry(seed);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const n = Math.max(3, Math.round(len / 46));
  const wobble = kind === 'air' ? 0 : kind === 'sea' ? 0.04 : kind === 'highway' ? 0.035 : 0.06;
  const arc = kind === 'air' ? 0.12 : kind === 'sea' ? (rnd() - 0.5) * 0.3 : (rnd() - 0.5) * 0.12;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const env = Math.sin(Math.PI * t);
    const off = (arc * env + (i > 0 && i < n ? (rnd() - 0.5) * wobble * 2 : 0) * env) * len;
    pts.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off });
  }
  // densify through the spline for smooth movement + cumulative length
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < 6; s++) {
      const t = s / 6;
      const t2 = t * t;
      const t3 = t2 * t;
      dense.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  dense.push(pts[pts.length - 1]);
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
  return { pts: dense, cum, length: cum[cum.length - 1], d: smoothOpen(pts) };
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

/** Partial path string from fraction f0 to f1 (for highlighted legs / progress). */
export function slice(geo, f0, f1, reverse = false) {
  const steps = 18;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const p = along(geo, f0 + ((f1 - f0) * i) / steps, reverse);
    pts.push(p);
  }
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

/** Urban fabric: street blocks around a settlement, scaled by its size. */
export function fabric(x, y, size, seed) {
  const rnd = mulberry(seed);
  const blocks = [];
  const R = 18 + size * 22;
  const tries = 40 + size * 60;
  for (let i = 0; i < tries && blocks.length < 14 + size * 30; i++) {
    const a = rnd() * TAU;
    const d = Math.sqrt(rnd()) * R;
    const bx = x + Math.cos(a) * d;
    const by = y + Math.sin(a) * d * 0.8;
    if (Math.hypot(bx - x, by - y) < 9) continue;
    const w = 3 + rnd() * 5;
    const h = 3 + rnd() * 4;
    if (blocks.some((q) => Math.abs(q.x - bx) < (q.w + w) / 2 + 1.5 && Math.abs(q.y - by) < (q.h + h) / 2 + 1.5)) continue;
    blocks.push({ x: bx, y: by, w, h, o: 0.35 + rnd() * 0.5 });
  }
  // a few short local streets radiating out
  const streets = [];
  for (let i = 0; i < 3 + size * 3; i++) {
    const a = rnd() * TAU;
    const l = R * (0.6 + rnd() * 0.6);
    streets.push(`M${x.toFixed(1)},${y.toFixed(1)} L${(x + Math.cos(a) * l).toFixed(1)},${(y + Math.sin(a) * l * 0.8).toFixed(1)}`);
  }
  return { blocks, streets, r: R };
}

export const blobPath = (pts) => smoothClosed(pts);
