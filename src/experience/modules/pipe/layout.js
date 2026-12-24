// PLATFORM · Plant layout. Nodes have no physical position (per spec), so the
// engine lays them out: layered columns left → right (sources → stages →
// sinks), stable ordering, orthogonal pipes with 45° chamfers bundled in the
// corridors between columns — transit-map discipline, never spaghetti.

export const COL = 262;
export const ROW = 150;
export const PADX = 140;
export const PADY = 92;
export const NODE_R = 38;

export function layoutPlant(s, prevOrder = {}) {
  const nodes = Object.values(s.nodes).filter((n) => n.state !== 'denied');
  const pipes = Object.values(s.pipes);
  const depth = {};
  nodes.forEach((n) => (depth[n.id] = n.role === 'source' ? 0 : n.role === 'sink' ? null : 1));
  // longest path from sources through intermediaries (bounded → cycles are safe)
  for (let k = 0; k < nodes.length + 1; k++) {
    let changed = false;
    for (const p of pipes) {
      const a = s.nodes[p.from];
      const b = s.nodes[p.to];
      if (!a || !b || b.role === 'sink' || b.role === 'source') continue;
      const d = (depth[p.from] ?? 0) + 1;
      if (d > (depth[p.to] ?? 0) && d <= nodes.length) {
        depth[p.to] = d;
        changed = true;
      }
    }
    if (!changed) break;
  }
  const inter = nodes.filter((n) => n.role !== 'source' && n.role !== 'sink');
  const maxD = Math.max(1, ...inter.map((n) => depth[n.id] ?? 1));
  nodes.forEach((n) => {
    if (n.role === 'sink') depth[n.id] = maxD + 1;
  });
  const layers = [];
  nodes.forEach((n) => (layers[depth[n.id]] ??= []).push(n));
  for (let i = 0; i < layers.length; i++) layers[i] ??= [];

  // order: previous order wins (no churn); new nodes slot in by barycentre
  const pos = {};
  const order = {};
  layers.forEach((L, li) => {
    const bary = (n) => {
      const ups = pipes.filter((p) => p.to === n.id && order[p.from] != null).map((p) => order[p.from]);
      return ups.length ? ups.reduce((a, b) => a + b, 0) / ups.length : 99;
    };
    L.sort((a, b) => {
      const pa = prevOrder[a.id];
      const pb = prevOrder[b.id];
      if (pa != null && pb != null) return pa - pb;
      return (pa ?? bary(a)) - (pb ?? bary(b)) || a.id.localeCompare(b.id);
    });
    L.forEach((n, i) => (order[n.id] = i + li * 0.001));
  });
  const rows = Math.max(...layers.map((L) => L.length), 1);
  const H = PADY * 2 + (rows - 1) * ROW + 56;
  layers.forEach((L, li) => {
    const top = PADY + 20 + ((rows - L.length) * ROW) / 2;
    L.forEach((n, i) => (pos[n.id] = { x: PADX + li * COL, y: top + i * ROW, layer: li, row: i }));
  });
  const W = PADX * 2 + (layers.length - 1) * COL + 120; // room for the town past the last column
  const nextOrder = {};
  layers.forEach((L) => L.forEach((n, i) => (nextOrder[n.id] = i)));
  return { pos, layers: layers.length, W, H, order: nextOrder, rows };
}

const chamfer = 14;

/** Orthogonal polyline from A's out-port to B's in-port, with 45° corners. */
function ortho(a, b, xc) {
  const pts = [a];
  if (Math.abs(a.y - b.y) < 1) {
    pts.push(b);
    return pts;
  }
  const dir = b.y > a.y ? 1 : -1;
  const c = Math.min(chamfer, Math.abs(b.y - a.y) / 2);
  pts.push({ x: xc - c, y: a.y }, { x: xc, y: a.y + dir * c }, { x: xc, y: b.y - dir * c }, { x: xc + c, y: b.y }, b);
  return pts;
}

/** Routes for every pipe: points, svg path, length — plus bypass loops. */
export function routePipes(s, L) {
  const out = {};
  const corridor = {};
  const pipes = Object.values(s.pipes).filter((p) => L.pos[p.from] && L.pos[p.to]);
  // bundle: give each pipe a track in the corridor after its source column
  pipes
    .slice()
    .sort((p, q) => L.pos[p.from].y + L.pos[p.to].y - (L.pos[q.from].y + L.pos[q.to].y))
    .forEach((p) => {
      const k = L.pos[p.from].layer;
      (corridor[k] ??= []).push(p.id);
    });
  const track = (p) => {
    const list = corridor[L.pos[p.from].layer] ?? [];
    const i = list.indexOf(p.id);
    return (i - (list.length - 1) / 2) * 9;
  };
  for (const p of pipes) {
    const A = L.pos[p.from];
    const B = L.pos[p.to];
    const a = { x: A.x + NODE_R + 6, y: A.y };
    const b = { x: B.x - NODE_R - 6, y: B.y };
    let pts;
    if (B.layer > A.layer) {
      const xc = A.x + COL / 2 + track(p);
      if (B.layer === A.layer + 1) pts = ortho(a, b, xc);
      else {
        // long hop: travel in the lane between rows so no node is crossed
        const lane = B.y + (A.y <= B.y ? -ROW / 2 : ROW / 2) + track(p) * 0.6;
        const xc2 = B.x - COL / 2 + track(p);
        pts = [...ortho(a, { x: xc2 - 20, y: lane }, xc).slice(0, -1), { x: xc2 - chamfer, y: lane }, ...ortho({ x: xc2 - chamfer, y: lane }, b, xc2).slice(1)];
      }
    } else {
      // return rail under the plant (cycles / backward pipes)
      const rail = L.H - 26 + track(p) * 0.5;
      const xo = A.x + COL / 2 - 30;
      const xi = B.x - COL / 2 + 30;
      pts = [a, { x: xo, y: A.y }, { x: xo, y: rail }, { x: xi, y: rail }, { x: xi, y: B.y }, b];
    }
    out[p.id] = withLength(pts);
    // bend: a bypass loop arcs over the skipped node and rejoins downstream
    if (p.bypass && p.bypassShare > 0) {
      const T = L.pos[p.bypass];
      const downs = Object.values(s.pipes).filter((q) => q.from === p.bypass).sort((x, y) => y.weight - x.weight);
      const R = downs[0] && L.pos[downs[0].to];
      if (T && R) {
        const top = Math.min(A.y, T.y, R.y) - 54;
        const xs = T.x - NODE_R - 26;
        const xe = T.x + NODE_R + 26;
        const bpts = [
          { x: xs - 40, y: A.y === T.y ? T.y : pts[Math.max(1, pts.length - 2)].y },
          { x: xs, y: top + 14 },
          { x: xs + 14, y: top },
          { x: xe - 14, y: top },
          { x: xe, y: top + 14 },
          { x: xe, y: R.y - Math.sign(R.y - top) * 14 },
          { x: xe + 14, y: R.y },
          { x: R.x - NODE_R - 6, y: R.y },
        ];
        out[`${p.id}:bypass`] = withLength(bpts);
        out[`${p.id}:bypass`].mid = { x: (xs + xe) / 2, y: top };
      }
    }
  }
  return out;
}

/* ── Manhattan nets (schematic motif) ─────────────────────────────────────
   Strictly orthogonal, vertical tracks snapped to an 8-unit grid, every
   input landing on its own pin of the symbol. Long hops and backward nets
   run along a channel above or below the plant instead of crossing a row.
   Corridor order keeps nets from crossing: rising nets first (lower
   source turns later), then falling nets (higher source turns later).
   Returns { routes, dots (branch / merge points), used (pins per node) }. */
const GRID = 8;
const snap = (v) => Math.round(v / GRID) * GRID;
const OUT = NODE_R + 6;

export function routeNets(s, L, pinsOf, isClock = () => false) {
  const pipes = Object.values(s.pipes).filter((p) => L.pos[p.from] && L.pos[p.to]);
  // 1. pins: spread each node's incoming nets over its symbol's input pins
  const inY = {};
  const used = {};
  const byTo = {};
  pipes.forEach((p) => (byTo[p.to] ??= []).push(p));
  for (const [to, list] of Object.entries(byTo)) {
    const spec = pinsOf(to) ?? {};
    const pins = spec.in?.length ? spec.in : [0];
    const B = L.pos[to];
    list.sort((p, q) => L.pos[p.from].y - L.pos[q.from].y || L.pos[p.from].x - L.pos[q.from].x);
    const rest = [];
    for (const p of list) {
      if (spec.clk != null && isClock(p)) inY[p.id] = spec.clk;
      else rest.push(p);
    }
    const free = new Set(pins);
    rest.forEach((p, i) => {
      let pick;
      if (rest.length === pins.length) pick = pins[i];
      else {
        const want = L.pos[p.from].y - B.y;
        const pool = free.size ? [...free] : pins;
        pick = pool.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
      }
      free.delete(pick);
      inY[p.id] = pick;
    });
    used[to] = new Set(list.map((p) => inY[p.id]));
  }
  // 2. geometry: one or two vertical runs per net, each in a corridor
  const lanes = { top: 0, bottom: 0 };
  const plan = {};
  const runs = {}; // corridor index → [{ id, part, a, b }]
  const addRun = (k, id, part, a, b) => (runs[k] ??= []).push({ id, part, a, b });
  for (const p of pipes) {
    const A = L.pos[p.from];
    const B = L.pos[p.to];
    const a = { x: A.x + OUT, y: A.y };
    const b = { x: B.x - OUT, y: B.y + (inY[p.id] ?? 0) };
    if (B.layer === A.layer + 1) {
      plan[p.id] = { a, b };
      if (Math.abs(a.y - b.y) > 0.5) addRun(A.layer, p.id, 0, a.y, b.y);
    } else {
      // long hop / backward: down to a channel, along it, up into the target corridor
      const low = B.layer <= A.layer || (a.y + b.y) / 2 > L.H / 2;
      const lane = low ? L.H - 30 - 8 * lanes.bottom++ : 46 + 8 * lanes.top++;
      plan[p.id] = { a, b, lane };
      addRun(A.layer, p.id, 0, a.y, lane);
      addRun(Math.max(0, B.layer - 1), p.id, 1, lane, b.y);
    }
  }
  const xs = {};
  for (const [k, list] of Object.entries(runs)) {
    const up = list.filter((r) => r.b < r.a).sort((r, q) => r.a + r.b - (q.a + q.b));
    const down = list.filter((r) => r.b > r.a).sort((r, q) => q.a + q.b - (r.a + r.b));
    const order = [...up, ...down];
    const mid = PADX + Number(k) * COL + COL / 2;
    order.forEach((r, i) => (xs[`${r.id}:${r.part}`] = snap(mid + (i - (order.length - 1) / 2) * 16)));
  }
  // 3. polylines
  const routes = {};
  for (const p of pipes) {
    const { a, b, lane } = plan[p.id];
    let pts;
    if (lane == null) {
      const xc = xs[`${p.id}:0`];
      pts = xc == null ? [a, b] : [a, { x: xc, y: a.y }, { x: xc, y: b.y }, b];
    } else {
      const x1 = xs[`${p.id}:0`];
      const x2 = xs[`${p.id}:1`];
      pts = [a, { x: x1, y: a.y }, { x: x1, y: lane }, { x: x2, y: lane }, { x: x2, y: b.y }, b];
    }
    routes[p.id] = withLength(dedupe(pts));
  }
  // 4. junction dots: where nets sharing a pin branch off (fan-out) or join (fan-in)
  const dots = [];
  const group = (key, list, pick) => {
    if (list.length < 2) return;
    const ends = list.map((p) => ({ p, x: pick(routes[p.id].pts) }));
    const far = key === 'out' ? Math.max(...ends.map((e) => e.x)) : Math.min(...ends.map((e) => e.x));
    ends.forEach((e) => {
      if (Math.abs(e.x - far) > 1) dots.push({ x: e.x, y: key === 'out' ? routes[e.p.id].pts[0].y : routes[e.p.id].pts.at(-1).y, pid: e.p.id });
    });
  };
  const byFrom = {};
  pipes.forEach((p) => (byFrom[p.from] ??= []).push(p));
  // fan-out: each net leaves the shared trunk at its first corner (a straight net runs the whole way)
  Object.values(byFrom).forEach((list) => group('out', list, (pts) => (pts.length > 2 ? pts[1].x : pts.at(-1).x)));
  // fan-in on one pin: each net joins the shared run at its last corner
  const byPin = {};
  pipes.forEach((p) => (byPin[`${p.to}@${inY[p.id] ?? 0}`] ??= []).push(p));
  Object.values(byPin).forEach((list) => group('in', list, (pts) => (pts.length > 2 ? pts.at(-2).x : pts[0].x)));
  // 5. bypass loops: square, over the skipped symbol, back onto the main net's pin
  for (const p of pipes) {
    if (!p.bypass || !(p.bypassShare > 0)) continue;
    const T = L.pos[p.bypass];
    const via = Object.values(s.pipes).filter((q) => q.from === p.bypass).sort((x, y) => y.weight - x.weight)[0];
    const R = via && L.pos[via.to];
    const main = routes[p.id];
    if (!T || !R || !main) continue;
    const yb = main.pts.at(-1).y;
    const ye = R.y + (inY[via.id] ?? 0);
    const top = snap(Math.min(yb, T.y, ye) - 56);
    const xs0 = snap(T.x - OUT - 32);
    const xe = snap(T.x + OUT + 24);
    const r = withLength(dedupe([{ x: xs0, y: yb }, { x: xs0, y: top }, { x: xe, y: top }, { x: xe, y: ye }, { x: R.x - OUT, y: ye }]));
    r.mid = { x: (xs0 + xe) / 2, y: top };
    routes[`${p.id}:bypass`] = r;
    const vr = routes[via.id];
    dots.push({ x: xs0, y: yb, pid: p.id }, { x: vr && vr.pts.length > 2 ? Math.max(xe, vr.pts.at(-2).x) : xe, y: ye, pid: p.id });
  }
  return { routes, dots, used };
}

function dedupe(pts) {
  const out = [];
  for (const q of pts) {
    const l = out[out.length - 1];
    if (l && Math.abs(l.x - q.x) < 0.01 && Math.abs(l.y - q.y) < 0.01) continue;
    // drop a middle point that lies on a straight run
    const k = out[out.length - 2];
    if (k && l && ((Math.abs(k.x - l.x) < 0.01 && Math.abs(l.x - q.x) < 0.01) || (Math.abs(k.y - l.y) < 0.01 && Math.abs(l.y - q.y) < 0.01))) out.pop();
    out.push(q);
  }
  return out;
}

function withLength(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const d = pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
  return { pts, cum, len: cum[cum.length - 1], d };
}

export function pointAt(r, dist) {
  const t = Math.max(0, Math.min(r.len, dist));
  let i = 1;
  while (i < r.cum.length - 1 && r.cum[i] < t) i++;
  const a = r.pts[i - 1];
  const b = r.pts[i];
  const seg = r.cum[i] - r.cum[i - 1] || 1;
  const k = (t - r.cum[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/** Distance from a point to a polyline (for hit tests and the cut gesture). */
export function distToRoute(r, p) {
  let best = Infinity;
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1];
    const b = r.pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2));
    const d = Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
    if (d < best) best = d;
  }
  return best;
}

/** Does segment p→q cross the route? Returns the crossing point or null. */
export function crosses(r, p, q) {
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1];
    const b = r.pts[i];
    const d = (q.x - p.x) * (b.y - a.y) - (q.y - p.y) * (b.x - a.x);
    if (Math.abs(d) < 1e-6) continue;
    const t = ((a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x)) / d;
    const u = ((a.x - p.x) * (q.y - p.y) - (a.y - p.y) * (q.x - p.x)) / d;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
  }
  return null;
}
