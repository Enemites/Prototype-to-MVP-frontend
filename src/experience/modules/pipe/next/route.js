// PLATFORM · how wires find their way: Lee's maze routing, as chip tools do it.
//
// The floor is a coarse grid. Blocks are walls, cells already used by another
// wire are expensive, so two wires only meet where they cross. Turns are always
// 45° or 90°, as on a metro map. Pure: rectangles in, points out.

const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const TURN = [0, 0.7, 2.4];

export function router({ x, y, w, h, cell }, rects) {
  const C = Math.max(4, Math.floor(w / cell)), R = Math.max(4, Math.floor(h / cell)), cw = w / C, ch = h / R;
  const wall = new Array(C * R).fill(null);
  for (const [id, r] of Object.entries(rects)) {
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const px = x + (i + 0.5) * cw, py = y + (j + 0.5) * ch;
      if (px > r.x - 5 && px < r.x + r.w + 5 && py > r.y - 5 && py < r.y + r.h + 5) wall[j * C + i] = id;
    }
  }
  const at = (r) => [Math.max(0, Math.min(C - 1, Math.round((r.x + r.w / 2 - x) / cw - 0.5))), Math.max(0, Math.min(R - 1, Math.round((r.y + r.h / 2 - y) / ch - 0.5)))];
  const used = new Float32Array(C * R);

  function find(a, b) {
    const [ai, aj] = at(rects[a]), [bi, bj] = at(rects[b]);
    const best = new Float32Array(C * R * 8).fill(Infinity), from = new Int32Array(C * R * 8).fill(-1);
    const heap = [];
    const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
    const far = (i, j) => { const dx = Math.abs(i - bi), dy = Math.abs(j - bj); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    for (let d = 0; d < 8; d += 2) { const k = (aj * C + ai) * 8 + d; best[k] = 0; push(far(ai, aj), k); }
    let end = -1;
    while (heap.length) {
      const [, k] = pop(), d = k % 8, n = (k - d) / 8, i = n % C, j = (n - i) / C;
      if (i === bi && j === bj) { end = k; break; }
      for (let t = -2; t <= 2; t++) {
        const e = (d + t + 8) % 8, u = i + DIR[e][0], v = j + DIR[e][1];
        if (u < 0 || v < 0 || u >= C || v >= R) continue;
        const m = v * C + u, own = wall[m] === a || wall[m] === b;
        if (wall[m] && !own) continue;
        const edge = u === 0 || v === 0 || u === C - 1 || v === R - 1 ? 0.6 : 0;
        const c = best[k] + (e % 2 ? 1.414 : 1) + TURN[Math.abs(t)] + (own ? 0 : used[m] + edge), q = m * 8 + e;
        if (c < best[q] - 1e-4) { best[q] = c; from[q] = k; push(c + far(u, v), q); }
      }
    }
    if (end < 0) return [[ai, aj], [bi, bj]];
    const list = [];
    for (let k = end; k >= 0; k = from[k]) { const n = Math.floor(k / 8); list.push([n % C, Math.floor(n / C)]); }
    return list.reverse();
  }
  return {
    /** keep: later wires go around this one */
    wire(a, b, keep = true) {
      const cells = find(a, b);
      if (keep) for (const [i, j] of cells) if (!wall[j * C + i]) {
        used[j * C + i] += 3.2;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (i + dx >= 0 && i + dx < C && j + dy >= 0 && j + dy < R) used[(j + dy) * C + i + dx] += 0.7;
      }
      const pts = cells.map(([i, j]) => [x + (i + 0.5) * cw, y + (j + 0.5) * ch]);
      return pts.filter((p, k) => !k || k === pts.length - 1 || Math.abs((p[0] - pts[k - 1][0]) * (pts[k + 1][1] - p[1]) - (p[1] - pts[k - 1][1]) * (pts[k + 1][0] - p[0])) > 0.01);
    },
  };
}

/** Points to a path with rounded corners. */
export function draw(pts, r = 14) {
  let s = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, k = Math.min(r, la / 2, lc / 2);
    s += ` L${(b[0] + ((a[0] - b[0]) * k) / la).toFixed(1)} ${(b[1] + ((a[1] - b[1]) * k) / la).toFixed(1)} Q${b[0].toFixed(1)} ${b[1].toFixed(1)} ${(b[0] + ((c[0] - b[0]) * k) / lc).toFixed(1)} ${(b[1] + ((c[1] - b[1]) * k) / lc).toFixed(1)}`;
  }
  const z = pts.at(-1);
  return `${s} L${z[0].toFixed(1)} ${z[1].toFixed(1)}`;
}
/** How far a point is from a wire, and the spot on it. */
export function near(pts, x, y) {
  let best = { d: Infinity };
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l));
    const px = ax + t * (bx - ax), py = ay + t * (by - ay), d = Math.hypot(x - px, y - py);
    if (d < best.d) best = { d, x: px, y: py };
  }
  return best;
}
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Did a stroke from p to q go across this wire? */
export const crosses = (pts, p, q) => pts.some((b, i) => i && (p[0] !== q[0] || p[1] !== q[1]) && side(pts[i - 1], b, p) * side(pts[i - 1], b, q) <= 0 && side(p, q, pts[i - 1]) * side(p, q, b) <= 0 && near([pts[i - 1], b], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2).d < Math.hypot(p[0] - q[0], p[1] - q[1]));
/** The point halfway along, outside the blocks at its ends. */
export function middle(pts, rects) {
  const out = [];
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  const free = out.filter(([x, y]) => !rects.some((r) => x > r.x - 8 && x < r.x + r.w + 8 && y > r.y - 8 && y < r.y + r.h + 8));
  const l = free.length ? free : out;
  return l[Math.floor(l.length / 2)] ?? pts[0];
}
