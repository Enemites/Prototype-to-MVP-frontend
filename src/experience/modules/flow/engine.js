// PLATFORM · Flow engine. Pure functions over a serialisable graph.
//
// Confluence primitive: nodes + connections + constraints → user modifies
// structure → system evaluates structure. The AI only fills values (nodes,
// edges, node_types, edge_types, rules, constraints, evaluation); everything
// here — the flow model, what a rule means, how an operation rewires the
// graph and the output schema — belongs to the platform.
//
// Flow model (steady state, one "run"):
//   source   emits `rate` units
//   process  passes up to `capacity`; the rest queues (bottleneck)
//   decision splits its flow over outgoing edges by `weight` (default equal)
//   output   collects; compared with `need`
//   blocker  swallows everything that reaches it
//   carrying edges (sequence, route, cause) move units; a dependency edge
//   moves nothing but gates its target: no throughput until the dependency
//   itself runs.

export const NODE_TYPES = ['source', 'process', 'decision', 'output', 'blocker'];
export const EDGE_TYPES = ['sequence', 'route', 'cause', 'dependency'];
export const CARRY = new Set(['sequence', 'route', 'cause']);

export const TYPE_LABEL = { source: 'Sumber', process: 'Proses', decision: 'Cabang', output: 'Tujuan', blocker: 'Hambatan' };
export const EDGE_LABEL = { sequence: 'Alur', route: 'Rute', cause: 'Menyebabkan', dependency: 'Bergantung' };
const DEFAULT_GLYPH = { source: 'circle', process: 'square', decision: 'diamond', output: 'target', blocker: 'octagon' };

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
export const rateOf = (n) => num(n.rate, 10);
export const capOf = (n) => (n.capacity == null ? Infinity : num(n.capacity, Infinity));

let SEQ = 0;
const nid = (p) => `${p}_${(Date.now() % 1e6).toString(36)}${(SEQ++).toString(36)}`;

/* ------------------------------------------------------------------ */
/* Normalise: a Lab pack, or the arena's legacy flow payload            */
/* ------------------------------------------------------------------ */

function fromCanvas(raw, p) {
  const c = p.canvas;
  const list = c.nodes ?? [];
  const nodes = list.map((n, i) => ({
    id: String(n.id),
    label: n.label ?? n.name ?? `Langkah ${i + 1}`,
    type: NODE_TYPES.includes(n.type) ? n.type : n.shape === 'diamond' ? 'decision' : i === 0 ? 'source' : i === list.length - 1 ? 'output' : 'process',
    locked: n.state === 'locked' || n.locked === true,
  }));
  const edges = (c.edges ?? []).map((e, i) => ({
    id: String(e.id ?? `e${i}`),
    from: String(e.from?.nodeId ?? e.from),
    to: String(e.to?.nodeId ?? e.to),
    type: EDGE_TYPES.includes(e.type) ? e.type : 'sequence',
    locked: e.state === 'locked' || e.locked === true,
  }));
  const type = raw?.module_type ?? raw?.type;
  const editable = c.mode === 'edit' || c.locked === false || type === 'flow_input';
  return {
    ...p,
    parameters: { mode: editable ? 'input' : 'output', editable, ...(p.parameters ?? {}) },
    nodes,
    edges,
  };
}

/** One model for every source: Lab pack, inline world-model pack, arena payload. */
export function normalize(raw) {
  let p = raw?.payload?.data ?? raw?.payload ?? raw ?? {};
  if (p.pack && typeof p.pack === 'object') p = p.pack;
  if (!p.nodes && p.canvas) p = fromCanvas(raw, p);
  const prm = p.parameters ?? {};
  const types = (p.node_types?.length ? p.node_types : NODE_TYPES).map((t) => (typeof t === 'string' ? { key: t, label: TYPE_LABEL[t] ?? t } : { key: t.key ?? t.id, label: t.label ?? TYPE_LABEL[t.key ?? t.id] }));
  const etypes = (p.edge_types?.length ? p.edge_types : ['sequence', 'dependency']).map((t) => (typeof t === 'string' ? { key: t, label: EDGE_LABEL[t] ?? t } : { key: t.key ?? t.id, label: t.label ?? EDGE_LABEL[t.key ?? t.id] }));
  const typeKeys = new Set(types.map((t) => t.key));
  const edgeKeys = new Set(etypes.map((t) => t.key));
  const carry = etypes.find((t) => CARRY.has(t.key))?.key ?? 'sequence';
  const defaultEdge = edgeKeys.has(prm.default_edge) ? prm.default_edge : carry;
  const nodes = (p.nodes ?? []).map((n, i) => ({
    ...n,
    id: String(n.id ?? `n${i}`),
    label: n.label ?? n.name ?? `Node ${i + 1}`,
    type: NODE_TYPES.includes(n.type) ? n.type : 'process',
    glyph: n.glyph ?? DEFAULT_GLYPH[n.type] ?? 'circle',
    origin: 'ai',
  }));
  const edges = (p.edges ?? []).map((e, i) => ({
    ...e,
    id: String(e.id ?? `e${i}`),
    from: String(e.from?.nodeId ?? e.from),
    to: String(e.to?.nodeId ?? e.to),
    type: EDGE_TYPES.includes(e.type) ? e.type : defaultEdge,
    origin: 'ai',
  }));
  const mode = prm.mode === 'output' ? 'output' : 'input';
  return {
    title: p.title,
    kicker: p.kicker,
    prompt: p.prompt,
    mode,
    editable: mode === 'input' ? prm.editable !== false : prm.editable === true,
    unit: prm.unit ?? 'u',
    defaultEdge,
    types,
    typeKeys,
    typeLabel: (k) => types.find((t) => t.key === k)?.label ?? TYPE_LABEL[k] ?? k,
    edgeTypes: etypes,
    edgeLabel: (k) => etypes.find((t) => t.key === k)?.label ?? EDGE_LABEL[k] ?? k,
    parts: (p.content?.parts ?? []).map((x, i) => ({ ...x, id: String(x.id ?? `part${i}`), type: NODE_TYPES.includes(x.type) ? x.type : 'process', glyph: x.glyph ?? DEFAULT_GLYPH[x.type] })),
    budgetUnit: p.content?.budget_unit ?? '',
    messages: p.content?.messages ?? {},
    rules: (p.rules ?? []).map((r, i) => ({ ...r, id: String(r.id ?? `rule${i}`) })),
    constraints: p.constraints ?? {},
    evaluation: { feedback: 'run', pass: 0.8, goals: [], ...(p.evaluation ?? {}) },
    graph: { nodes, edges },
  };
}

/* ------------------------------------------------------------------ */
/* Graph helpers                                                        */
/* ------------------------------------------------------------------ */

function index(g) {
  const N = new Map(g.nodes.map((n) => [n.id, n]));
  const outs = {};
  const ins = {};
  const deps = {};
  const any = {};
  g.nodes.forEach((n) => {
    outs[n.id] = [];
    ins[n.id] = [];
    deps[n.id] = [];
    any[n.id] = 0;
  });
  const edges = g.edges.filter((e) => N.has(e.from) && N.has(e.to));
  for (const e of edges) {
    any[e.from]++;
    any[e.to]++;
    if (CARRY.has(e.type)) {
      outs[e.from].push(e);
      ins[e.to].push(e);
    } else deps[e.to].push(e);
  }
  return { N, outs, ins, deps, any, edges };
}

/** Can `to` be reached from `from` over carrying edges? (optionally avoiding a node) */
function reaches(ix, from, to, avoid) {
  if (from === avoid) return false;
  const seen = new Set([from]);
  const q = [from];
  while (q.length) {
    const id = q.shift();
    if (id === to) return true;
    for (const e of ix.outs[id] ?? []) {
      if (e.to === avoid || seen.has(e.to)) continue;
      seen.add(e.to);
      q.push(e.to);
    }
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Analysis: what happens when the machine runs                         */
/* ------------------------------------------------------------------ */

export function analyze(g) {
  const ix = index(g);
  const { N, outs, ins, deps } = ix;
  // topological order over carrying edges; what is left sits in a loop
  const indeg = {};
  g.nodes.forEach((n) => (indeg[n.id] = ins[n.id].length));
  const q = g.nodes.filter((n) => indeg[n.id] === 0).map((n) => n.id);
  const order = [];
  while (q.length) {
    const id = q.shift();
    order.push(id);
    for (const e of outs[id]) if (--indeg[e.to] === 0) q.push(e.to);
  }
  const cyclic = new Set(g.nodes.map((n) => n.id).filter((id) => !order.includes(id)));
  const seq = [...order, ...g.nodes.map((n) => n.id).filter((id) => cyclic.has(id))];
  const rank = Object.fromEntries(seq.map((id, i) => [id, i]));

  let active = {};
  let st = {};
  let ef = {};
  let loopEdges = new Set();
  for (let pass = 0; pass < 5; pass++) {
    st = {};
    ef = {};
    loopEdges = new Set();
    g.nodes.forEach((n) => (st[n.id] = { inflow: 0, avail: 0, thru: 0, queue: 0, lost: 0, stuck: 0, got: 0, loop: 0, waiting: [], active: false }));
    for (const id of seq) {
      const n = N.get(id);
      const s = st[id];
      const avail = n.type === 'source' ? rateOf(n) : s.inflow;
      s.avail = avail;
      const waitOn = deps[id].filter((e) => !active[e.from]).map((e) => e.from);
      s.waiting = waitOn;
      if (avail > 1e-9) {
        if (waitOn.length) s.queue = avail;
        else if (n.type === 'blocker') s.lost = avail;
        else if (n.type === 'output') {
          s.got = avail;
          s.thru = avail;
        } else {
          s.thru = Math.min(avail, capOf(n));
          s.queue = avail - s.thru;
        }
      }
      s.active = s.thru > 1e-9;
      if (n.type === 'output') continue;
      const os = outs[id];
      if (!os.length) {
        s.stuck = s.thru;
        continue;
      }
      const W = os.reduce((a, e) => a + Math.max(0, num(e.weight, 1)), 0) || 1;
      for (const e of os) {
        const f = (s.thru * Math.max(0, num(e.weight, 1))) / W;
        ef[e.id] = f;
        if (rank[e.to] <= rank[id]) {
          loopEdges.add(e.id);
          s.loop += f;
        } else st[e.to].inflow += f;
      }
    }
    const next = Object.fromEntries(g.nodes.map((n) => [n.id, st[n.id].active]));
    const same = g.nodes.every((n) => !!active[n.id] === next[n.id]);
    active = next;
    if (same && pass > 0) break;
  }

  // per-node issues, worst first
  const issues = {};
  for (const n of g.nodes) {
    const s = st[n.id];
    const list = [];
    const linked = ix.any[n.id] > 0;
    if (!linked) list.push('orphan');
    if (cyclic.has(n.id)) list.push('loop');
    if (n.type === 'blocker' && s.lost > 1e-9) list.push('blocked');
    if (s.waiting.length && s.avail > 1e-9) list.push('waiting');
    else if (s.queue > 1e-9) list.push('bottleneck');
    if (s.stuck > 1e-9) list.push('deadend');
    if (n.type === 'output') {
      const need = n.need == null ? null : num(n.need, 0);
      if (need != null && s.got + 1e-9 < need * 0.95) list.push(s.got > 1e-9 ? 'short' : 'starved');
      else if (s.got > 1e-9) list.push('met');
    }
    issues[n.id] = list;
  }
  const outputs = g.nodes.filter((n) => n.type === 'output');
  const totals = {
    supply: g.nodes.filter((n) => n.type === 'source').reduce((a, n) => a + rateOf(n), 0),
    delivered: outputs.reduce((a, n) => a + st[n.id].got, 0),
    need: outputs.reduce((a, n) => a + num(n.need, 0), 0),
    queued: g.nodes.reduce((a, n) => a + (st[n.id].waiting.length ? 0 : st[n.id].queue), 0),
    waiting: g.nodes.reduce((a, n) => a + (st[n.id].waiting.length ? st[n.id].queue : 0), 0),
    lost: g.nodes.reduce((a, n) => a + st[n.id].lost, 0),
    stuck: g.nodes.reduce((a, n) => a + st[n.id].stuck + st[n.id].loop, 0),
  };
  const maxEdge = Math.max(1e-9, ...Object.values(ef));
  return { st, ef, maxEdge, cyclic, loopEdges, issues, totals, ix };
}

/* ------------------------------------------------------------------ */
/* Evaluation: rules (valid?), constraints, goals → lamps + score        */
/* ------------------------------------------------------------------ */

function longestSteps(g, ix, cyclic) {
  // longest source → output path in hops, over the acyclic part
  const memo = {};
  const visit = (id, depth) => {
    if (depth > g.nodes.length) return -Infinity;
    const n = ix.N.get(id);
    if (n.type === 'output') return 0;
    if (memo[id] != null) return memo[id];
    let best = -Infinity;
    for (const e of ix.outs[id]) if (!cyclic.has(e.to)) best = Math.max(best, 1 + visit(e.to, depth + 1));
    memo[id] = best;
    return best;
  };
  let best = 0;
  for (const n of g.nodes) if (n.type === 'source') best = Math.max(best, visit(n.id, 0));
  return Number.isFinite(best) ? best : 0;
}

export function spentOf(g) {
  return g.nodes.reduce((a, n) => a + (n.origin === 'user' ? num(n.cost, 0) : 0), 0);
}

const nameOf = (g, id) => g.nodes.find((n) => n.id === id)?.label ?? id;
const r1 = (v) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1).replace('.', ','));
export const fmt = r1;

export function evaluate(m, g, a, ran) {
  const { ix, st, issues, cyclic } = a;
  const checks = [];
  const feedback = m.evaluation.feedback ?? 'run';
  const liveStruct = feedback !== 'none';
  const livePerf = feedback === 'live';
  const known = (live) => live || ran;
  const push = (c, group, live) => checks.push({ ...c, group, live, known: known(live) });

  for (const r of m.rules) {
    const base = { id: r.id, label: r.label ?? r.kind, kind: r.kind, hard: !!r.hard };
    if (r.kind === 'no_orphan') {
      const bad = g.nodes.filter((n) => issues[n.id].includes('orphan')).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad, value: bad.length ? `${bad.length} lepas` : null }, 'rule', liveStruct);
    } else if (r.kind === 'no_dead_end') {
      const bad = g.nodes.filter((n) => n.type !== 'output' && n.type !== 'blocker' && !ix.outs[n.id].length && (n.type === 'source' || ix.ins[n.id].length)).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad, value: bad.length ? `${bad.length} buntu` : null }, 'rule', liveStruct);
    } else if (r.kind === 'branches') {
      const bad = g.nodes.filter((n) => n.type === 'decision' && ix.outs[n.id].length < 2).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad, value: bad.length ? `${bad.length} cabang tunggal` : null }, 'rule', liveStruct);
    } else if (r.kind === 'acyclic') {
      push({ ...base, ok: !cyclic.size, culprits: [...cyclic] }, 'rule', liveStruct);
    } else if (r.kind === 'forbid') {
      const bad = ix.edges.filter((e) => (!r.from || e.from === r.from) && (!r.to || e.to === r.to) && (!r.type || e.type === r.type)).map((e) => e.id);
      push({ ...base, ok: !bad.length, culprits: bad }, 'rule', liveStruct);
    } else if (r.kind === 'reach') {
      const srcs = g.nodes.filter((n) => n.type === 'source');
      const bad = g.nodes.filter((n) => n.type === 'output' && !srcs.some((s) => reaches(ix, s.id, n.id))).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad }, 'rule', liveStruct);
    }
  }

  const c = m.constraints ?? {};
  for (const o of c.order ?? []) {
    const srcs = g.nodes.filter((n) => n.type === 'source');
    const has = ix.N.has(o.before) && ix.N.has(o.after);
    const reached = has && srcs.some((s) => reaches(ix, s.id, o.after));
    const through = has && reached && reaches(ix, o.before, o.after) && !srcs.some((s) => reaches(ix, s.id, o.after, o.before));
    push({ id: `order:${o.before}>${o.after}`, kind: 'order', label: o.label ?? `${nameOf(g, o.before)} sebelum ${nameOf(g, o.after)}`, ok: !!through, culprits: [o.before, o.after] }, 'constraint', liveStruct);
  }
  if (c.max_steps != null) {
    const steps = longestSteps(g, ix, cyclic);
    push({ id: 'max_steps', kind: 'max_steps', label: `Maks. ${c.max_steps} langkah sampai tujuan`, ok: steps <= c.max_steps, value: `${steps} langkah`, culprits: [] }, 'constraint', liveStruct);
  }
  if (c.budget != null) {
    const spent = spentOf(g);
    push({ id: 'budget', kind: 'budget', label: 'Dalam anggaran', ok: spent <= c.budget, value: `${r1(spent)}/${r1(c.budget)} ${m.budgetUnit}`.trim(), culprits: [] }, 'constraint', liveStruct);
  }

  for (const goal of m.evaluation.goals ?? []) {
    const base = { id: goal.id ?? goal.kind, kind: goal.kind, label: goal.label ?? goal.kind };
    if (goal.kind === 'need') {
      const outs = g.nodes.filter((n) => n.type === 'output' && n.need != null);
      const bad = outs.filter((n) => issues[n.id].includes('short') || issues[n.id].includes('starved')).map((n) => n.id);
      const tot = outs.reduce((x, n) => x + Math.min(st[n.id].got, num(n.need, 0)), 0);
      const need = outs.reduce((x, n) => x + num(n.need, 0), 0) || 1;
      push({ ...base, ok: !bad.length, culprits: bad, value: `${Math.round((tot / need) * 100)}%` }, 'goal', livePerf);
    } else if (goal.kind === 'no_bottleneck') {
      const bad = g.nodes.filter((n) => issues[n.id].includes('bottleneck')).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad, value: bad.length ? `${r1(a.totals.queued)} ${m.unit} antre` : null }, 'goal', livePerf);
    } else if (goal.kind === 'no_blocked') {
      const bad = g.nodes.filter((n) => issues[n.id].includes('blocked') || issues[n.id].includes('deadend')).map((n) => n.id);
      const v = a.totals.lost + a.totals.stuck;
      push({ ...base, ok: !bad.length, culprits: bad, value: bad.length ? `${r1(v)} ${m.unit} hilang` : null }, 'goal', livePerf);
    } else if (goal.kind === 'no_waiting') {
      const bad = g.nodes.filter((n) => issues[n.id].includes('waiting')).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad, value: bad.length ? `${r1(a.totals.waiting)} ${m.unit} menunggu` : null }, 'goal', livePerf);
    } else if (goal.kind === 'reach') {
      const bad = g.nodes.filter((n) => n.type === 'output' && st[n.id].got <= 1e-9).map((n) => n.id);
      push({ ...base, ok: !bad.length, culprits: bad }, 'goal', livePerf);
    }
  }

  const w = m.evaluation.weights ?? {};
  const W = checks.reduce((x, k) => x + num(w[k.id], 1), 0) || 1;
  const score = checks.reduce((x, k) => x + (k.ok ? num(w[k.id], 1) : 0), 0) / W;
  const valid = checks.filter((k) => k.group !== 'goal').every((k) => k.ok);
  const pass = valid && score + 1e-9 >= num(m.evaluation.pass, 0.8);
  return { checks, score, valid, pass };
}

/* ------------------------------------------------------------------ */
/* Operations (each returns {g, op} or {error})                         */
/* ------------------------------------------------------------------ */

export function canConnect(m, g, from, to) {
  if (!from || !to) return { ok: false, why: '' };
  if (from === to) return { ok: false, why: 'Tidak bisa ke dirinya sendiri' };
  const A = g.nodes.find((n) => n.id === from);
  const B = g.nodes.find((n) => n.id === to);
  if (!A || !B) return { ok: false, why: '' };
  if (A.type === 'output') return { ok: false, why: `${m.typeLabel('output')} tidak punya keluaran` };
  if (B.type === 'source') return { ok: false, why: `${m.typeLabel('source')} tidak menerima masukan` };
  if (g.edges.some((e) => (e.from === from && e.to === to) || (e.from === to && e.to === from && CARRY.has(e.type)))) return { ok: false, why: 'Sudah tersambung' };
  for (const r of m.rules) {
    if (r.kind === 'forbid' && r.hard && (!r.from || r.from === from) && (!r.to || r.to === to)) return { ok: false, why: r.label ?? 'Dilarang aturan' };
    if (r.kind === 'acyclic' && r.hard && reaches(index(g), to, from)) return { ok: false, why: 'Membuat putaran' };
  }
  return { ok: true, why: '' };
}

export function connect(m, g, from, to, type) {
  const c = canConnect(m, g, from, to);
  if (!c.ok) return { error: c.why };
  const e = { id: nid('e'), from, to, type: type ?? m.defaultEdge, origin: 'user' };
  return { g: { ...g, edges: [...g.edges, e] }, op: { op: 'connect', from, to, type: e.type, edge: e.id } };
}

export function disconnect(g, id) {
  const e = g.edges.find((x) => x.id === id);
  if (!e) return { error: '' };
  if (e.locked) return { error: 'Sambungan ini dikunci AI' };
  return { g: { ...g, edges: g.edges.filter((x) => x.id !== id) }, op: { op: 'disconnect', from: e.from, to: e.to, edge: id } };
}

/** Put node `id` on edge `edgeId` (A→B becomes A→id→B). */
function spliceInto(g, id, edgeId) {
  const e = g.edges.find((x) => x.id === edgeId);
  const n = g.nodes.find((x) => x.id === id);
  if (!e || !n) return { error: '' };
  if (e.from === id || e.to === id) return { error: 'Sudah di sambungan ini' };
  if (n.type === 'source' || n.type === 'output') return { error: `${n.type === 'source' ? 'Sumber' : 'Tujuan'} tidak bisa disisipkan` };
  if (e.locked) return { error: 'Sambungan ini dikunci AI' };
  const edges = g.edges.filter((x) => x.id !== edgeId);
  edges.push({ id: nid('e'), from: e.from, to: id, type: e.type, weight: e.weight, origin: 'user' });
  edges.push({ id: nid('e'), from: id, to: e.to, type: e.type, origin: 'user' });
  return { g: { ...g, edges } };
}

function freeLabel(g, label) {
  if (!g.nodes.some((n) => n.label === label)) return label;
  for (let k = 2; k < 99; k++) if (!g.nodes.some((n) => n.label === `${label} ${k}`)) return `${label} ${k}`;
  return label;
}

export function canAdd(m, g, part) {
  const c = m.constraints ?? {};
  if (c.max_nodes != null && g.nodes.length >= c.max_nodes) return { ok: false, why: `Maks. ${c.max_nodes} node` };
  if (c.budget != null && spentOf(g) + num(part.cost, 0) > c.budget + 1e-9) return { ok: false, why: 'Anggaran tidak cukup' };
  if (part.max != null && g.nodes.filter((n) => n.part === part.id).length >= part.max) return { ok: false, why: 'Stok habis' };
  return { ok: true, why: '' };
}

export function addNode(m, g, part, at = {}) {
  const c = canAdd(m, g, part);
  if (!c.ok) return { error: c.why };
  const node = {
    id: nid(part.id),
    label: freeLabel(g, part.label),
    type: part.type,
    glyph: part.glyph,
    part: part.id,
    cost: part.cost,
    origin: 'user',
    ...(part.capacity != null ? { capacity: part.capacity } : {}),
    ...(part.rate != null ? { rate: part.rate } : {}),
    ...(part.need != null ? { need: part.need } : {}),
    ...(part.note ? { note: part.note } : {}),
  };
  let next = { ...g, nodes: [...g.nodes, node] };
  if (at.edge) {
    const s = spliceInto(next, node.id, at.edge);
    if (s.error) return { error: s.error };
    next = s.g;
  } else if (at.after) {
    const k = connect(m, next, at.after, node.id);
    if (!k.error) next = k.g;
  }
  return { g: next, op: { op: 'add_node', node: node.id, part: part.id, ...(at.edge ? { on: at.edge } : {}), ...(at.after ? { after: at.after } : {}) }, node };
}

export function removeNode(g, id, { bridge = true } = {}) {
  const n = g.nodes.find((x) => x.id === id);
  if (!n) return { error: '' };
  if (n.locked) return { error: 'Node ini dikunci AI' };
  const ins = g.edges.filter((e) => e.to === id && CARRY.has(e.type));
  const outs = g.edges.filter((e) => e.from === id && CARRY.has(e.type));
  let edges = g.edges.filter((e) => e.from !== id && e.to !== id);
  let bridged = 0;
  if (bridge && ins.length && outs.length && ins.length * outs.length <= 4) {
    for (const a of ins)
      for (const b of outs) {
        if (a.from === b.to || edges.some((e) => e.from === a.from && e.to === b.to)) continue;
        edges.push({ id: nid('e'), from: a.from, to: b.to, type: b.type, weight: a.weight, origin: 'user' });
        bridged++;
      }
  }
  return { g: { nodes: g.nodes.filter((x) => x.id !== id), edges }, op: { op: 'remove', node: id, bridged }, removed: n };
}

/** Reorder: lift a node out of its place (bridging) and splice it into another edge. */
export function moveNode(g, id, edgeId) {
  const e = g.edges.find((x) => x.id === edgeId);
  const n = g.nodes.find((x) => x.id === id);
  if (!e || !n) return { error: '' };
  if (n.locked) return { error: 'Node ini dikunci AI' };
  if (e.from === id || e.to === id) return { error: 'Sudah di sambungan ini' };
  const r = removeNode(g, id);
  if (r.error) return r;
  // the target edge survives removal (it does not touch the node)
  const s = spliceInto({ ...r.g, nodes: [...r.g.nodes, n] }, id, edgeId);
  if (s.error) return s;
  return { g: s.g, op: { op: 'reorder', node: id, on: edgeId } };
}

export function retype(g, id, type) {
  const n = g.nodes.find((x) => x.id === id);
  if (!n || n.type === type) return { error: '' };
  if (n.locked) return { error: 'Node ini dikunci AI' };
  let edges = g.edges;
  if (type === 'source') edges = edges.filter((e) => !(e.to === id && CARRY.has(e.type)));
  if (type === 'output') edges = edges.filter((e) => !(e.from === id && CARRY.has(e.type)));
  const node = { ...n, type };
  if (type === 'source' && node.rate == null) node.rate = 10;
  return { g: { nodes: g.nodes.map((x) => (x.id === id ? node : x)), edges }, op: { op: 'change_type', node: id, from: n.type, to: type } };
}

export function setEdgeType(g, id, type) {
  const e = g.edges.find((x) => x.id === id);
  if (!e || e.type === type) return { error: '' };
  if (e.locked) return { error: 'Sambungan ini dikunci AI' };
  return { g: { ...g, edges: g.edges.map((x) => (x.id === id ? { ...x, type } : x)) }, op: { op: 'change_edge_type', edge: id, from: e.type, to: type } };
}

/* ------------------------------------------------------------------ */
/* Output (Confluence "Output Internal")                                */
/* ------------------------------------------------------------------ */

export function buildOutput(m, g, log, a, ev, { mode, partial } = {}) {
  const names = [];
  for (const o of log) if (!names.includes(o.op)) names.push(o.op);
  return {
    module_type: 'flow',
    feature_type: 'flow',
    action_data: {
      nodes: g.nodes.map((n) => ({
        id: n.id,
        label: n.label,
        type: n.type,
        ...(n.capacity != null ? { capacity: n.capacity } : {}),
        ...(n.locked ? { locked: true } : {}),
        origin: n.origin,
      })),
      edges: g.edges.map((e) => ({ id: e.id, from: e.from, to: e.to, type: e.type })),
      operations: names,
      valid: ev.valid,
      confirmed: !partial,
      // extra, for the world model: the full log and what the platform measured
      operation_log: log,
      mode: { presented: m.mode, final: mode ?? m.mode },
      evaluation: {
        score: Math.round(ev.score * 100),
        pass: ev.pass,
        delivered: Math.round(a.totals.delivered * 10) / 10,
        supply: Math.round(a.totals.supply * 10) / 10,
        checks: ev.checks.map((k) => ({ id: k.id, kind: k.kind, ok: k.ok })),
      },
    },
    captured_at: new Date().toISOString(),
    ...(partial ? { partial: true } : {}),
  };
}

/** Plain-language line for one node issue (platform words + domain unit). */
export function issueText(m, g, n, a, key) {
  const s = a.st[n.id];
  const u = m.unit;
  switch (key) {
    case 'orphan':
      return 'Terlepas: belum tersambung ke apa pun.';
    case 'loop':
      return 'Berputar: sebagian aliran kembali ke belakang dan hilang.';
    case 'blocked':
      return `Tertahan: ${r1(s.lost)} ${u} berhenti di sini.`;
    case 'waiting':
      return `Menunggu ${s.waiting.map((id) => nameOf(g, id)).join(', ')}: ${r1(s.queue)} ${u} tertahan sampai itu berjalan.`;
    case 'bottleneck':
      return `Macet: ${r1(s.queue)} ${u} antre — kapasitas hanya ${r1(capOf(n))}. Buka jalur paralel atau kurangi beban.`;
    case 'deadend':
      return `Buntu: ${r1(s.stuck)} ${u} tidak punya jalan lanjut.`;
    case 'short':
      return `Kurang: ${r1(s.got)} dari ${r1(num(n.need, 0))} ${u}.`;
    case 'starved':
      return `Kosong: 0 dari ${r1(num(n.need, 0))} ${u} sampai.`;
    case 'met':
      return n.need != null ? `Terpenuhi: ${r1(s.got)} dari ${r1(num(n.need, 0))} ${u}.` : `Menerima ${r1(s.got)} ${u}.`;
    default:
      return '';
  }
}
