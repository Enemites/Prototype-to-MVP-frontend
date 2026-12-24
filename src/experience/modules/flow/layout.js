// PLATFORM · Flow layout. Content never places a node: the platform lays the
// structure out in layers (sources → … → outputs) and re-flows it after every
// change, so the user only ever works on relationships. Two orientations:
//   h — layers left → right (desktop, tablet)
//   v — layers top → bottom (phone, portrait)
// Routes are orthogonal with rounded corners, bundled in the corridors
// between layers; backward links travel on a return rail outside the field.

export const SPEC = {
  h: { L: 214, R: 136, PU: 104, PV: 84, inU: 54, outU: 54, label: 44 },
  v: { L: 134, R: 122, PU: 66, PV: 64, inU: 50, outU: 72, label: 0 },
};

export function layoutFlow(g, orient = 'h', prevOrder = {}, opts = {}) {
  const S = opts.L ? { ...SPEC[orient], L: opts.L } : SPEC[orient];
  const ids = g.nodes.map((n) => n.id);
  const N = new Map(g.nodes.map((n) => [n.id, n]));
  const edges = g.edges.filter((e) => N.has(e.from) && N.has(e.to));
  const linked = new Set();
  edges.forEach((e) => {
    linked.add(e.from);
    linked.add(e.to);
  });
  const depth = {};
  ids.forEach((id) => (depth[id] = 0));
  // longest path, bounded so loops cannot run away
  for (let k = 0; k <= ids.length; k++) {
    let changed = false;
    for (const e of edges) {
      const b = N.get(e.to);
      if (b.type === 'source' || b.type === 'output') continue;
      const d = depth[e.from] + 1;
      if (d > depth[e.to] && d <= ids.length) {
        depth[e.to] = d;
        changed = true;
      }
    }
    if (!changed) break;
  }
  const inner = g.nodes.filter((n) => n.type !== 'source' && n.type !== 'output');
  const maxInner = Math.max(0, ...inner.filter((n) => linked.has(n.id)).map((n) => depth[n.id]));
  const last = Math.max(1, maxInner + 1);
  for (const n of g.nodes) {
    if (n.type === 'source') depth[n.id] = 0;
    else if (n.type === 'output') depth[n.id] = last;
    else if (!linked.has(n.id)) depth[n.id] = Math.min(Math.max(1, maxInner), last - 1) || 1;
    else depth[n.id] = Math.min(Math.max(1, depth[n.id]), last - 1);
  }
  const layers = Array.from({ length: last + 1 }, () => []);
  g.nodes.forEach((n) => layers[depth[n.id]].push(n.id));

  // order within a layer: keep what the user has seen; new nodes by barycentre
  const order = {};
  layers.forEach((L, li) => {
    const bary = (id) => {
      const ups = edges.filter((e) => e.to === id && order[e.from] != null).map((e) => order[e.from]);
      return ups.length ? ups.reduce((a, b) => a + b, 0) / ups.length : 50;
    };
    L.sort((a, b) => {
      const oa = !linked.has(a);
      const ob = !linked.has(b);
      if (oa !== ob) return oa ? 1 : -1; // loose parts wait at the end of their layer
      const pa = prevOrder[a];
      const pb = prevOrder[b];
      if (pa != null && pb != null && li > 0) return pa - pb;
      return bary(a) - bary(b) || ids.indexOf(a) - ids.indexOf(b);
    });
    L.forEach((id, i) => (order[id] = i + li * 0.001));
  });

  const rows = Math.max(1, ...layers.map((L) => L.length));
  const pos = {};
  layers.forEach((L, li) => {
    L.forEach((id, i) => {
      const u = S.PU + li * S.L;
      const v = S.PV + ((rows - L.length) * S.R) / 2 + i * S.R;
      pos[id] = { u, v, layer: li, row: i, ...(orient === 'h' ? { x: u, y: v } : { x: v, y: u }) };
    });
  });
  const Wu = S.PU * 2 + (layers.length - 1) * S.L;
  const Wv = S.PV * 2 + (rows - 1) * S.R + S.label;
  const nextOrder = {};
  layers.forEach((L) => L.forEach((id, i) => (nextOrder[id] = i)));
  return { orient, S, pos, layers, rows, W: orient === 'h' ? Wu : Wv, H: orient === 'h' ? Wv : Wu + 24, Wu, Wv, order: nextOrder };
}

const R = 12;

function smooth(pts) {
  if (pts.length < 3) return pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const l2 = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    const r = Math.min(R, l1 / 2, l2 / 2);
    const p = { x: b.x - ((b.x - a.x) / l1) * r, y: b.y - ((b.y - a.y) / l1) * r };
    const q = { x: b.x + ((c.x - b.x) / l2) * r, y: b.y + ((c.y - b.y) / l2) * r };
    d += ` L${p.x.toFixed(1)},${p.y.toFixed(1)} Q${b.x.toFixed(1)},${b.y.toFixed(1)} ${q.x.toFixed(1)},${q.y.toFixed(1)}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L${z.x.toFixed(1)},${z.y.toFixed(1)}`;
}

function withLength(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, len: cum[cum.length - 1], d: smooth(pts) };
}

/** Routes for every edge, in x/y. */
export function routeEdges(g, L) {
  const { S, pos, orient } = L;
  const xy = (p) => (orient === 'h' ? { x: p.u, y: p.v } : { x: p.v, y: p.u });
  const out = {};
  const list = g.edges.filter((e) => pos[e.from] && pos[e.to]);
  const corridor = {};
  list
    .slice()
    .sort((p, q) => pos[p.from].v + pos[p.to].v - (pos[q.from].v + pos[q.to].v))
    .forEach((e) => (corridor[pos[e.from].layer] ??= []).push(e.id));
  const track = (e) => {
    const c = corridor[pos[e.from].layer] ?? [];
    const i = c.indexOf(e.id);
    return (i - (c.length - 1) / 2) * 9;
  };
  // pairs that also have a second edge (e.g. sequence + dependency) sit side by side
  const twin = {};
  const twinIx = {};
  list.forEach((e) => {
    const k = `${e.from}>${e.to}`;
    twin[k] = (twin[k] ?? 0) + 1;
    twinIx[e.id] = twin[k] - 1;
  });
  const vMax = L.Wv - S.label;
  for (const e of list) {
    const A = pos[e.from];
    const B = pos[e.to];
    const off = twinIx[e.id] ? 7 * twinIx[e.id] : 0;
    const a = { u: A.u + S.outU, v: A.v + off };
    const b = { u: B.u - S.inU, v: B.v + off };
    let pts;
    if (B.layer > A.layer) {
      const uc = A.u + S.L / 2 + track(e);
      if (B.layer === A.layer + 1) {
        pts = Math.abs(a.v - b.v) < 1 ? [a, b] : [a, { u: uc, v: a.v }, { u: uc, v: b.v }, b];
      } else {
        // long hop: run in the lane between rows so no node is crossed
        const lane = B.v + (A.v <= B.v ? -S.R / 2 : S.R / 2) + track(e) * 0.5;
        const uc2 = B.u - S.L / 2 + track(e);
        pts = [a, { u: uc, v: a.v }, { u: uc, v: lane }, { u: uc2, v: lane }, { u: uc2, v: b.v }, b];
      }
    } else {
      // backward or same layer: a return rail outside the rows
      const rail = vMax + 8 + Math.abs(track(e));
      const uo = a.u + 18;
      const ui = b.u - 18;
      pts = [a, { u: uo, v: a.v }, { u: uo, v: rail }, { u: ui, v: rail }, { u: ui, v: b.v }, b];
    }
    out[e.id] = withLength(pts.map(xy));
  }
  return out;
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

/** Port positions in x/y for a node. */
export function ports(L, id) {
  const p = L.pos[id];
  if (!p) return null;
  const { S, orient } = L;
  const xy = (u, v) => (orient === 'h' ? { x: u, y: v } : { x: v, y: u });
  return { in: xy(p.u - S.inU, p.v), out: xy(p.u + S.outU, p.v) };
}
