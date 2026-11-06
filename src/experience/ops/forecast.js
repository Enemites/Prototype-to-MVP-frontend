// Forward projection for the horizon strip: "what the evening looks like if
// nothing else changes". Cheap, approximate, and honest about what it knows:
// announced events only, no network constraints, no surprises.

const lerpCurve = (pts, t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    }
  }
  return pts.at(-1)[1];
};

export function project(s, step = 2) {
  const N = s.nodes;
  const sinks = Object.values(N).filter((n) => n.kind === 'sink');
  const sources = Object.values(N).filter((n) => n.kind === 'source');
  const store = Object.fromEntries(sources.filter((g) => g.reservoir != null || g.energy != null).map((g) => [g.id, g.reservoir ?? g.energy]));
  const points = [];
  let firstGap = null;
  for (let m = s.t; m <= s.duration; m += step) {
    const ahead = m - s.t;
    let d = 0;
    for (const k of sinks) {
      let v = lerpCurve(k.curve, m);
      if (k.id === 'home') v *= s.heatwave ?? 1;
      if (k.shed) v *= 0.65;
      if (k.dr === 'active' && ahead < k.drLeft) v *= 0.55;
      d += v;
    }
    d *= 1.03;
    let firm = 0;
    const flex = [];
    for (const g of sources) {
      const online = g.status === 'online' || ((g.status === 'starting' || g.status === 'calibrating') && ahead >= g.left);
      if (!online) continue;
      let cap = g.cap;
      if (g.solar) cap = Math.min(cap, lerpCurve(g.solar, m));
      if (g.reservoir != null) cap = store[g.id] > 0 ? Math.min(cap, g.conserve ? 140 : cap) : 0;
      if (g.energy != null) cap = store[g.id] > 0 ? cap : 0;
      if (store[g.id] != null) flex.push({ g, cap });
      else firm += cap;
    }
    let need = Math.max(0, d - firm);
    let cap = firm;
    for (const { g, cap: c } of flex) {
      cap += c;
      const use = Math.min(c, need);
      need -= use;
      store[g.id] = Math.max(0, store[g.id] - (use * step) / 60);
    }
    if (cap < d && firstGap == null) firstGap = m;
    points.push({ t: m, d, cap });
  }
  return { points, firstGap };
}
