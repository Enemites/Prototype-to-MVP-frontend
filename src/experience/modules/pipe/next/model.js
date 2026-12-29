// PLATFORM · Technical Pipe Operation, new Lab version — the pure model.
//
// A directed graph: sources give a signal, blocks work on it, screens need it.
// Every signal has three qualities, the three of the spec: how much of it there
// is (volume), how clean it is (purity) and how long it took (velocity). The
// graph is solved at once, not simulated drop by drop, so whatever a finger is
// about to do can be shown before it does it.
//
// What keeps it alive is outside the graph: moments change what is needed, one
// at a time and never the same way, and may aim at the player's own design
// ('@busiest'). Content fills nodes, shelf and moments; every rule is here.

const num = (x, d) => (Number.isFinite(Number(x)) ? Number(x) : d);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const EPS = 1e-6;
export const HOP = 0.5; // what one wire costs in time
const TURBO = { cap: 1.7, delay: 0.5 };
const HOT = { cap: 0.34, delay: 2 }; // a block that overheated protects itself

const roleOf = (r) => (r === 'source' || r === 'sink' ? r : 'block');
const blockOf = (b, i) => ({
  id: String(b.id ?? `blok_${i + 1}`), role: 'block', name: b.name ?? b.label ?? `Blok ${i + 1}`, art: b.art ?? 'plain', capacity: num(b.capacity, 2), clean: b.clean ?? b.gain ?? 0, delay: num(b.delay, 1),
  hint: b.hint ?? '', cost: num(b.cost ?? b.resource_cost, 2), cools: num(b.cools, 0), type: b.node_type ?? b.type ?? b.art ?? 'block', calibration: num(b.calibration_delay_ms, 0) / 1000,
  approval: b.approval ? { by: b.approval.by ?? 'Atasan', wait: num(b.approval.wait, 6), ok: b.approval.ok !== false, say: b.approval.say ?? '' } : null,
});

export function normalize(pack) {
  const p = pack?.payload?.data ?? pack?.payload ?? pack ?? {};
  const flows = Object.entries(p.flows ?? {}).map(([id, f]) => ({ id, name: typeof f === 'string' ? f : f?.name ?? id }));
  const seen = new Set(flows.map((f) => f.id));
  const nodes = (p.nodes ?? []).map((n, i) => {
    const role = roleOf(n.role);
    if (role === 'block') return blockOf(n, i);
    const base = { id: String(n.id ?? `node_${i + 1}`), role, name: n.name ?? n.label ?? `${i + 1}`, icon: n.icon ?? n.glyph ?? 'dot', hint: n.hint ?? '' };
    if (role === 'source') {
      const flow = n.flow ?? 'a';
      if (!seen.has(flow)) { seen.add(flow); flows.push({ id: flow, name: flow }); }
      return { ...base, flow, rate: num(n.rate, 4), purity: clamp(num(n.purity, 0.8)) };
    }
    return { ...base, view: n.view ?? 'face', takes: [].concat(n.takes ?? n.flow ?? flows.map((f) => f.id)), need: needOf(n.need), open: n.open === true, words: n.words ?? {}, price: num(n.weight, 1) };
  });
  const moments = (p.moments ?? p.script ?? []).map((m) => [].concat(m)).filter((l) => l.length);
  return {
    title: p.title ?? '', prompt: p.prompt ?? '', owner: p.owner ?? null, finish: p.finish ?? 'Selesai', done: p.done ?? '',
    flows, nodes, pipes: (p.pipes ?? []).map((w) => ({ from: w.from, to: w.to })),
    shelf: (p.shelf ?? [...(p.build ?? []), ...(p.requests ?? [])]).map(blockOf),
    budget: num(p.budget, 10), wire: num(p.costs?.wire ?? p.costs?.connect, 1), cap: num(p.pipe_capacity, 4), moments,
  };
}
const needOf = (n = {}) => ({ volume: num(n.volume ?? n.rate, 2), purity: clamp(num(n.purity, 0.6)), speed: num(n.speed, 4) });

/** `pick` decides which variant of a moment happens; the same number, the same day. */
export function start(m, pick = Math.random) {
  const nodes = Object.fromEntries(m.nodes.map((n) => [n.id, { ...n, need: n.need && { ...n.need } }]));
  let s = { nodes, wires: {}, seq: 1, heat: {}, turbo: {}, hot: {}, ready: {}, sun: 0, budget: m.budget, shelf: m.shelf.map((b) => ({ ...b, state: b.approval ? 'locked' : 'free' })), log: [], day: m.moments.map((l) => l[Math.min(l.length - 1, Math.floor(pick() * l.length))]) };
  for (const w of m.pipes) s = { ...s, wires: { ...s.wires, [`p${s.seq}`]: { id: `p${s.seq}`, from: w.from, to: w.to, cap: m.cap, cost: 0 } }, seq: s.seq + 1 };
  return s;
}

/* ── the graph ─────────────────────────────────────────────────────── */
export const outs = (s, id) => Object.values(s.wires).filter((w) => w.from === id);
export const ins = (s, id) => Object.values(s.wires).filter((w) => w.to === id);

/** Which signal a node carries: its own, or that of whatever feeds it. */
export function flowOf(s, id, seen = new Set()) {
  const n = s.nodes[id];
  if (!n || seen.has(id)) return null;
  seen.add(id);
  if (n.role === 'source') return n.flow;
  for (const w of ins(s, id)) { const f = flowOf(s, w.from, seen); if (f) return f; }
  // not fed yet: what it is wired to already decides
  if (n.role === 'block') for (const w of outs(s, id)) { const f = ins(s, w.to).filter((q) => q.from !== id).map((q) => flowOf(s, q.from, seen)).find(Boolean); if (f) return f; }
  return null;
}
const reaches = (s, a, b) => a === b || outs(s, a).some((w) => reaches(s, w.to, b));

export function canWire(m, s, a, b) {
  const p = s.nodes[a], q = s.nodes[b];
  if (!p || !q || a === b || p.role === 'sink' || q.role === 'source' || q.cools || p.cools) return { ok: false, why: '' };
  if (q.role === 'sink' && !q.open) return { ok: false, why: '' };
  if (p.down || q.down) return { ok: false, why: `${(p.down ? p : q).name} mati. Cari jalan lain.` };
  if (ins(s, b).some((w) => w.from === a)) return { ok: false, why: 'Sudah tersambung.' };
  if (reaches(s, b, a)) return { ok: false, why: 'Sinyalnya akan berputar-putar.' };
  const f = flowOf(s, a), g = flowOf(s, b);
  const name = (id) => m.flows.find((x) => x.id === id)?.name ?? id;
  if (q.role === 'sink' && f && !q.takes.includes(f)) return { ok: false, why: `${q.name} tidak memakai ${name(f)}.` };
  if (f && g && f !== g) return { ok: false, why: `${q.name} sedang dipakai ${name(g)}.` };
  if (s.budget < m.wire) return { ok: false, why: 'Bahannya habis. Potong satu jalur dulu.' };
  return { ok: true };
}

const alive = (s, n) => !n.down && !(s.ready[n.id] > 0);
export const capOf = (s, n) => (!alive(s, n) ? 0 : n.capacity * (s.turbo[n.id] ? TURBO.cap : 1) * (s.hot[n.id] > 0 ? HOT.cap : 1));
const slowOf = (s, n) => n.delay * (s.turbo[n.id] ? TURBO.delay : 1) * (s.hot[n.id] > 0 ? HOT.delay : 1);
const cleanOf = (n, f) => clamp(typeof n.clean === 'object' ? num(n.clean[f] ?? n.clean.other, 0) : num(n.clean, 0));

/** Everything that flows, settled: per wire, per node, per screen. */
export function solve(s) {
  const wires = Object.values(s.wires), nodes = Object.values(s.nodes);
  const IN = {}, OUT = {};
  nodes.forEach((n) => { IN[n.id] = []; OUT[n.id] = []; });
  wires.forEach((w) => { OUT[w.from]?.push(w); IN[w.to]?.push(w); });
  // upstream before downstream
  const order = [], left = Object.fromEntries(nodes.map((n) => [n.id, IN[n.id].length])), stack = nodes.filter((n) => !IN[n.id].length).map((n) => n.id);
  while (stack.length) { const id = stack.pop(); order.push(id); for (const w of OUT[id]) if (!--left[w.to]) stack.push(w.to); }
  const cap = Object.fromEntries(nodes.map((n) => [n.id, n.role === 'source' ? (n.down ? 0 : n.rate) : n.role === 'sink' ? (n.open ? n.need.volume : 0) : capOf(s, n)]));
  const share = Object.fromEntries(wires.map((w) => [w.id, 1])), flow = {}, want = {}, raw = {}, rawW = {}; // raw: what would be asked if nothing had a limit
  for (let pass = 0; pass < 14; pass++) {
    // what is asked for, from the screens back to the sources
    for (const id of [...order].reverse()) {
      const n = s.nodes[id];
      const ask = n.role === 'sink' ? cap[id] : OUT[id].reduce((t, w) => t + want[w.id], 0);
      if (!pass) raw[id] = n.role === 'sink' ? cap[id] : OUT[id].reduce((t, w) => t + rawW[w.id], 0);
      const d = Math.min(ask, cap[id]), sum = IN[id].reduce((t, w) => t + share[w.id], 0) || 1;
      for (const w of IN[id]) { want[w.id] = Math.min(w.cap, (d * share[w.id]) / sum); if (!pass) rawW[w.id] = raw[id] / IN[id].length; }
    }
    // what arrives, from the sources on
    for (const id of order) {
      const has = s.nodes[id].role === 'source' ? cap[id] : Math.min(cap[id], IN[id].reduce((t, w) => t + (flow[w.id] ?? 0), 0));
      const ask = OUT[id].reduce((t, w) => t + want[w.id], 0);
      for (const w of OUT[id]) flow[w.id] = ask > has + EPS ? (want[w.id] * has) / ask : want[w.id];
    }
    // whoever still has room gives more next time
    for (const n of nodes) {
      const l = IN[n.id];
      if (l.length < 2) continue;
      const got = l.reduce((t, w) => t + flow[w.id], 0), ask = l.reduce((t, w) => t + want[w.id], 0);
      if (got > ask - EPS) continue;
      const free = l.filter((w) => flow[w.id] > want[w.id] - EPS);
      for (const w of l) share[w.id] = Math.max(EPS, flow[w.id] + (free.includes(w) ? (ask - got) / free.length : 0));
    }
  }
  const at = {};
  for (const id of order) {
    const n = s.nodes[id], l = IN[id].filter((w) => flow[w.id] > EPS), vol = l.reduce((t, w) => t + flow[w.id], 0);
    const mean = (f) => (vol ? l.reduce((t, w) => t + flow[w.id] * f(at[w.from]), 0) / vol : 0);
    if (n.role === 'source') at[id] = { vol: OUT[id].reduce((t, w) => t + flow[w.id], 0), purity: n.purity, delay: 0, strain: cap[id] ? raw[id] / cap[id] : 0 };
    else {
      const p = mean((u) => u.purity), t = mean((u) => u.delay) + (vol ? HOP : 0);
      const strain = n.role === 'block' && cap[id] ? raw[id] / cap[id] : 0;
      at[id] = n.role === 'sink' ? { vol, purity: p, delay: t, strain: 0 } : { vol, purity: 1 - (1 - p) * (1 - cleanOf(n, flowOf(s, id))), delay: t + slowOf(s, n) * (1 + Math.max(0, strain - 1)), strain, load: cap[id] ? vol / cap[id] : 0 };
    }
  }
  const sinks = {};
  for (const n of nodes) {
    if (n.role !== 'sink' || !n.open) continue;
    const a = at[n.id] ?? { vol: 0, purity: 0, delay: 0 }, q = n.need;
    const v = clamp(a.vol / q.volume), p = a.vol > EPS ? clamp(a.purity / q.purity) : 0, t = a.vol > EPS ? clamp(q.speed / Math.max(EPS, a.delay)) : 0;
    const okV = v > 0.97, okP = p > 0.985, okS = t > 0.985;
    sinks[n.id] = { volume: v, purity: p, speed: t, raw: a, ok: okV && okP && okS, wrong: a.vol <= EPS ? 'none' : !okV && v < Math.min(p, t) + 0.12 ? 'volume' : !okP ? 'purity' : !okS ? 'speed' : !okV ? 'volume' : null, joy: a.vol > EPS ? (v + p + t) / 3 : 0 };
  }
  return { at, flow, sinks };
}
export const joyOf = (r) => { const l = Object.values(r.sinks); return l.length ? l.reduce((t, x) => t + (x.ok ? 1 : x.joy * 0.7), 0) / l.length : 1; };
export const allOk = (r) => Object.values(r.sinks).every((x) => x.ok);

/** What stands in the way of the screen that is worst off: { sink, wrong, block, why }. */
export function blame(s, r) {
  const w = Object.entries(r.sinks).filter(([, x]) => !x.ok && x.wrong !== 'none').sort((a, b) => a[1].joy - b[1].joy)[0];
  if (!w) return null;
  const up = new Set(), walk = (id) => { for (const q of ins(s, id)) if (!up.has(q.from)) { up.add(q.from); walk(q.from); } };
  walk(w[0]);
  const l = [...up].map((id) => s.nodes[id]).filter((n) => n.role === 'block' && (r.at[n.id]?.vol ?? 0) > EPS);
  const most = (f) => l.map((n) => [n, f(n)]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const out = { sink: w[0], wrong: w[1].wrong, block: null, why: '' };
  if (out.wrong === 'speed') { const n = most((x) => slowOf(s, x) * Math.max(1, r.at[x.id].strain)); if (n) Object.assign(out, { block: n.id, why: `Paling lama di ${n.name}.` }); }
  if (out.wrong === 'volume') { const n = most((x) => r.at[x.id].strain); if (n && r.at[n.id].strain > 1.02) Object.assign(out, { block: n.id, why: `${n.name} kewalahan.` }); }
  if (out.wrong === 'purity' && !l.length) out.why = 'Belum ada yang membersihkannya.';
  return out;
}

/* ── what a finger can do ──────────────────────────────────────────── */
const log = (s, e) => [...s.log, e];

export function connect(m, s, a, b) {
  if (!canWire(m, s, a, b).ok) return s;
  const id = `p${s.seq}`;
  // a wire that jumps over a block already lying between the two is a shortcut
  const past = outs(s, a).find((w) => ins(s, b).some((v) => v.from === w.to));
  const e = past ? { action_type: 'bend', pipe_id: past.id, bypass_node_id: past.to, new_pipe_id: id } : { action_type: 'connect', from_node_id: a, to_node_id: b, pipe_id: id };
  return { ...s, seq: s.seq + 1, budget: s.budget - m.wire, wires: { ...s.wires, [id]: { id, from: a, to: b, cap: m.cap, cost: m.wire } }, log: log(s, e) };
}
export function cut(s, id) {
  const w = s.wires[id];
  if (!w) return s;
  const { [id]: gone, ...wires } = s.wires;
  return { ...s, wires, budget: s.budget + gone.cost, log: log(s, { action_type: 'disconnect', pipe_id: id, from_node_id: gone.from, to_node_id: gone.to }) };
}
export function boost(s, id, on = !s.turbo[id]) {
  if (s.nodes[id]?.role !== 'block' || s.hot[id] > 0 || !alive(s, s.nodes[id])) return s;
  return { ...s, turbo: { ...s.turbo, [id]: on }, log: log(s, { action_type: 'overclock', target_id: id, level: on ? 1 : 0, resource_cost: { heat: on ? 1 : 0 } }) };
}
/** Put a block from the shelf on the chip, into a wire if it was dropped on one. */
export function place(m, s, sid, wire) {
  const b = s.shelf.find((x) => x.id === sid);
  if (!b || b.state !== 'free' || s.budget < b.cost) return { s, why: !b || b.state !== 'free' ? '' : 'Bahannya tidak cukup.' };
  const w = wire && s.wires[wire];
  let next = { ...s, budget: s.budget - b.cost, nodes: { ...s.nodes, [sid]: { ...b } }, ready: { ...s.ready, [sid]: b.calibration }, shelf: s.shelf.map((x) => (x.id === sid ? { ...x, state: 'used' } : x)), log: log(s, { action_type: 'build_node', node_type: b.type, label: b.name, resource_cost: b.cost, calibration_delay_ms: b.calibration * 1000 }) };
  if (w && !b.cools) { // one wire becomes two, at no extra cost
    const { [w.id]: gone, ...wires } = next.wires;
    const a = `p${next.seq}`, z = `p${next.seq + 1}`;
    next = { ...next, seq: next.seq + 2, wires: { ...wires, [a]: { ...gone, id: a, to: sid }, [z]: { ...gone, id: z, from: sid, cost: 0 } } };
    next.log = [...next.log, { action_type: 'connect', from_node_id: gone.from, to_node_id: sid, pipe_id: a }, { action_type: 'connect', from_node_id: sid, to_node_id: gone.to, pipe_id: z }];
  }
  return { s: next };
}
/** Ask somebody for a block that is not yours to take. */
export function request(s, sid) {
  const b = s.shelf.find((x) => x.id === sid);
  if (b?.state !== 'locked') return s;
  return { ...s, shelf: s.shelf.map((x) => (x.id === sid ? { ...x, state: 'asked', left: b.approval.wait } : x)), log: log(s, { action_type: 'request_node', node_type: b.type, label: b.name, approver: b.approval.by, approval_status: 'pending' }) };
}

/* ── what time does ────────────────────────────────────────────────── */
/** dt in seconds of the world. Returns the next state and what happened in it. */
export function tick(m, s, r, dt) {
  const heat = { ...s.heat }, hot = { ...s.hot }, ready = { ...s.ready }, said = [];
  let turbo = s.turbo, shelf = s.shelf, lg = s.log;
  const cool = Object.values(s.nodes).reduce((t, n) => t + (n.cools || 0), 0);
  for (const n of Object.values(s.nodes)) {
    if (n.role !== 'block') continue;
    if (ready[n.id] > 0) ready[n.id] = Math.max(0, ready[n.id] - dt);
    const work = r.at[n.id]?.load ?? 0;
    const up = (turbo[n.id] ? 0.055 + 0.05 * s.sun : 0.012 * work + 0.03 * s.sun * work) / (1 + cool), down = 0.045 * (1 + cool);
    heat[n.id] = clamp((heat[n.id] ?? 0) + (turbo[n.id] || (s.sun && work) ? up : -down) * dt);
    if (hot[n.id] > 0) { hot[n.id] = Math.max(0, hot[n.id] - dt); if (!hot[n.id]) { heat[n.id] = 0.35; said.push({ kind: 'cool', id: n.id }); } }
    else if (heat[n.id] >= 1) { hot[n.id] = 7; turbo = { ...turbo, [n.id]: false }; said.push({ kind: 'hot', id: n.id }); }
  }
  if (shelf.some((b) => b.state === 'asked')) {
    shelf = shelf.map((b) => {
      if (b.state !== 'asked') return b;
      const q = b.left - dt;
      if (q > 0) return { ...b, left: q };
      lg = [...lg, { action_type: 'request_node', node_type: b.type, label: b.name, approver: b.approval.by, approval_status: b.approval.ok ? 'approved' : 'rejected' }];
      said.push({ kind: b.approval.ok ? 'granted' : 'denied', id: b.id, say: b.approval.say, by: b.approval.by });
      return { ...b, state: b.approval.ok ? 'free' : 'denied', left: 0 };
    });
  }
  return { s: { ...s, heat, hot, ready, turbo, shelf, log: lg }, said };
}

/** '@busiest' is the block most of the signal passes through: the weak spot of this very design. */
export function aim(s, r, target) {
  if (target !== '@busiest') return s.nodes[target] ? target : null;
  return Object.values(s.nodes).filter((n) => n.role === 'block' && !n.cools).sort((a, b) => (r.at[b.id]?.vol ?? 0) - (r.at[a.id]?.vol ?? 0))[0]?.id ?? null;
}
/** A moment of the day: screens open and close, needs, sources and blocks change. */
export function happen(m, s, r, e) {
  const nodes = { ...s.nodes }, hit = [];
  let wires = s.wires, budget = s.budget;
  const put = (id, patch) => { if (nodes[id]) { nodes[id] = { ...nodes[id], ...patch }; hit.push(id); } };
  const drop = (test) => { // wires go, their material comes back
    budget += Object.values(wires).filter(test).reduce((t, w) => t + w.cost, 0);
    wires = Object.fromEntries(Object.entries(wires).filter(([, w]) => !test(w)));
  };
  for (const id of [].concat(e.close ?? [])) {
    if (!nodes[id]) continue;
    nodes[id] = { ...nodes[id], open: false };
    drop((w) => w.to === id);
  }
  for (const id of [].concat(e.open ?? [])) put(id, { open: true });
  for (const c of [].concat(e.set ?? [])) {
    const id = aim(s, r, c.node ?? c.target);
    if (!id) continue;
    const { node, target, need, ...rest } = c;
    put(id, { ...rest, ...(need && { need: { ...nodes[id].need, ...need } }) });
    // what died lets go of its wires: the material is there to go around it
    if (rest.down) drop((w) => w.from === id || w.to === id);
  }
  return { s: { ...s, nodes, wires, budget: budget + num(e.budget, 0), sun: e.sun != null ? num(e.sun, 0) : s.sun }, hit };
}

/** The Confluence action_data, and what came of it. */
export const actionData = (s, sum) => ({ actions: s.log, confirmed: true, ...sum });
