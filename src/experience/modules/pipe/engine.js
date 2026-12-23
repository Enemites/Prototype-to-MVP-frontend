// PLATFORM · Technical Pipe Operation — the flow engine.
//
// Pure functions over a serialisable state. Knows nothing about any domain:
// a content pack supplies nodes (source / relay / buffer / transformer /
// sink), pipes, buildables, requestable nodes and a requirement script; the
// engine moves volume through the graph one step at a time.
//
// Physics in one paragraph: every node holds a stock {vol, pur, dist, time}.
// Volume leaves a node through open pipes (split by valve weights), travels
// for `lag / velocity` steps, and lands in the next stock. Transformers raise
// purity; bypass (bend) and overclock raise velocity and cost purity. A sink
// measures what actually arrives: velocity = distance travelled / time it
// took, purity = what survived the trip. Its AI-set need is a box in that
// speed × quality space — the whole module is about getting the dot into the
// box and keeping it there while the box moves.

import { openCrisis, resolveCrisis } from '../kit/crisis';

export const ROLES = ['source', 'relay', 'buffer', 'transformer', 'sink'];
const OUT_ROLES = new Set(['source', 'relay', 'buffer', 'transformer']);
const IN_ROLES = new Set(['relay', 'buffer', 'transformer', 'sink']);

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const r1 = (v) => Math.round(v * 10) / 10;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const emptyStock = () => ({ vol: 0, pur: 1, dist: 0, time: 0 });

function mix(stock, add) {
  const v = stock.vol + add.vol;
  if (v <= 1e-6) return { ...emptyStock() };
  return {
    vol: v,
    pur: (stock.pur * stock.vol + add.pur * add.vol) / v,
    dist: (stock.dist * stock.vol + add.dist * add.vol) / v,
    time: (stock.time * stock.vol + add.time * add.vol) / v,
  };
}

function take(stock, vol) {
  const v = Math.min(vol, stock.vol);
  const out = { vol: v, pur: stock.pur, dist: stock.dist, time: stock.time };
  stock.vol -= v;
  if (stock.vol < 1e-6) Object.assign(stock, emptyStock());
  return out;
}

export function storageOf(n) {
  if (n.role === 'buffer') return n.storage ?? 120;
  if (n.role === 'sink') return Infinity; // sinks never push back: surplus is spilled, not queued
  if (n.role === 'source') return (n.rate ?? 10) * 2;
  return n.storage ?? (n.capacity ?? 20) * 1.5;
}

/** Throughput of a node this step, with overclock and heat. */
export function throughputOf(n) {
  const base = n.role === 'source' ? n.rate ?? 0 : n.capacity ?? 20;
  if (n.state === 'offline' || n.state === 'pending' || n.state === 'calibrating') return 0;
  const oc = 1 + 0.35 * (n.oc ?? 0);
  const hot = n.state === 'overheated' ? 0.25 : 1;
  return base * oc * hot;
}

export function pipeVelocity(p) {
  const oc = 1 + 0.45 * (p.oc ?? 0);
  const hot = p.state === 'overheated' ? 0.5 : 1;
  return oc * hot;
}

export function pipeCapacity(p) {
  const oc = 1 + 0.3 * (p.oc ?? 0);
  const hot = p.state === 'overheated' ? 0.3 : 1;
  return (p.capacity ?? 20) * oc * hot;
}

// ── Setup ──────────────────────────────────────────────────────────────────

export function setupPipe(pack) {
  const nodes = {};
  for (const d of pack.nodes) {
    nodes[d.id] = {
      ...d,
      rate0: d.rate ?? null,
      state: d.state ?? 'active',
      oc: 0,
      heat: 0,
      calib: 0,
      stock: { ...emptyStock(), vol: d.role === 'buffer' ? (d.fill ?? 0.4) * storageOf(d) : 0, pur: d.purity ?? 0.8 },
      reserve: d.reserve ?? null,
      reserve0: d.reserve ?? null,
      sat: d.role === 'sink' ? 0.6 : null,
      got: { vol: 0, pur: 0, vel: 0 },
      trail: [],
      streak: 0,
      starve: 0,
      need: d.need ? { ...d.need } : undefined,
      flowType: d.flow ?? null,
    };
  }
  const pipes = {};
  pack.pipes.forEach((p, i) => {
    const id = p.id ?? `p${i + 1}`;
    pipes[id] = newPipe(id, p);
  });
  let s = {
    pack: { id: pack.id, duration: pack.duration ?? 120 },
    t: 0,
    duration: pack.duration ?? 120,
    budget: pack.budget ?? 1000,
    spent: 0,
    nodes,
    pipes,
    seq: Object.keys(pipes).length + 1,
    nseq: 1,
    script: (pack.script ?? []).map((e, i) => ({ ...e, key: `s${i}`, done: false, announced: false })),
    requests: (pack.requests ?? []).map((r) => ({ ...r, status: 'available' })),
    build: pack.build ?? [],
    costs: { connect: 40, overclock: 2, disconnectBase: 0, ...(pack.costs ?? {}) },
    future: {},
    events: [],
    log: [],
    hist: [],
    metrics: { service: 0.6, purity: 0.8, velocity: 1, shocks: 0, overheats: 0, cuts: 0 },
    flags: {},
    ended: null,
    seed: pack.seed ?? 11,
  };
  // settle: run a few silent steps so the plant is already flowing when shown
  for (let i = 0; i < (pack.warmup ?? 18); i++) s = tick(s, { quiet: true, settle: true });
  s.t = 0;
  s.hist = [];
  s.events = [];
  return s;
}

function newPipe(id, p) {
  return {
    id,
    from: p.from,
    to: p.to,
    capacity: p.capacity ?? 20,
    lag: p.lag ?? 3,
    weight: p.weight ?? 1,
    oc: 0,
    heat: 0,
    state: p.state ?? 'active',
    building: p.building ?? 0,
    bypass: null, // node id skipped by a bend
    bypassShare: 0, // 0, 0.5, 1
    transit: [],
    flow: 0,
    pur: 1,
    vel: 1,
    pressure: 0,
  };
}

// ── Queries used by the surface (previews, valid targets) ─────────────────

export function outPipes(s, nodeId) {
  return Object.values(s.pipes).filter((p) => p.from === nodeId);
}
export function inPipes(s, nodeId) {
  return Object.values(s.pipes).filter((p) => p.to === nodeId);
}

/** Flow type a node emits (follows conversions / upstream). */
export function emits(s, id, seen = new Set()) {
  const n = s.nodes[id];
  if (!n || seen.has(id)) return null;
  seen.add(id);
  if (n.role === 'source') return n.flow;
  if (n.converts) return n.converts.to;
  for (const p of inPipes(s, id)) {
    const f = emits(s, p.from, seen);
    if (f) return f;
  }
  return n.flow ?? null;
}

export function canConnect(s, from, to) {
  const a = s.nodes[from];
  const b = s.nodes[to];
  if (!a || !b || from === to) return { ok: false, why: 'Tidak bisa ke dirinya sendiri' };
  if (!OUT_ROLES.has(a.role) || a.state === 'pending') return { ok: false, why: 'Node ini tidak mengalirkan keluar' };
  if (!IN_ROLES.has(b.role) || b.state === 'pending') return { ok: false, why: 'Node ini tidak menerima aliran' };
  if (Object.values(s.pipes).some((p) => p.from === from && p.to === to)) return { ok: false, why: 'Sudah tersambung' };
  const f = emits(s, from);
  const want = b.converts?.from ?? (b.role === 'sink' ? b.need?.flow ?? b.flow : null);
  if (f && want && f !== want) return { ok: false, why: 'Jenis aliran tidak cocok' };
  if (s.budget < s.costs.connect) return { ok: false, why: 'Anggaran tidak cukup' };
  return { ok: true, cost: s.costs.connect };
}

/** Main downstream of an intermediary (where a bypass rejoins). */
export function mainDownstream(s, nodeId) {
  const outs = outPipes(s, nodeId).filter((p) => p.state !== 'cut');
  if (!outs.length) return null;
  return outs.sort((a, b) => b.weight - a.weight)[0].to;
}

export function canBend(s, pipeId) {
  const p = s.pipes[pipeId];
  if (!p) return { ok: false };
  const t = s.nodes[p.to];
  if (!t || !['relay', 'buffer', 'transformer'].includes(t.role)) return { ok: false, why: 'Hanya pipa yang masuk ke node perantara' };
  if (t.converts) return { ok: false, why: `${t.name} mengubah jenis aliran. Tidak bisa dilewati` };
  const down = mainDownstream(s, p.to);
  if (!down) return { ok: false, why: 'Node itu belum punya jalur keluar' };
  return { ok: true, skip: p.to, rejoin: down };
}

export function shockOf(s, pipeId) {
  const p = s.pipes[pipeId];
  if (!p) return 0;
  return p.transit.reduce((a, q) => a + q.vol, 0);
}

// ── Actions ────────────────────────────────────────────────────────────────

function clone(s) {
  return {
    ...s,
    nodes: Object.fromEntries(Object.entries(s.nodes).map(([k, n]) => [k, { ...n, stock: { ...n.stock }, got: { ...n.got }, trail: n.trail, need: n.need ? { ...n.need } : n.need }])),
    pipes: Object.fromEntries(Object.entries(s.pipes).map(([k, p]) => [k, { ...p, transit: p.transit.map((q) => ({ ...q })) }])),
    requests: s.requests.map((r) => ({ ...r })),
    script: s.script.map((e) => ({ ...e })),
    metrics: { ...s.metrics },
    flags: { ...s.flags },
    future: { ...s.future },
    crisis: s.crisis ? { ...s.crisis } : null,
    events: [],
  };
}

function say(s, text, tone = 'info', extra = {}) {
  s.events.push({ text, tone, ...extra });
}

function record(s, entry) {
  // append without mutating: clone() shares the log array, so a push here
  // would leak projected (what-if) records into the live state's log
  s.log = [...s.log, { ...entry, t: s.t, captured_at: new Date().toISOString() }];
}

export function applyPipe(prev, act) {
  // content (crisis options) may name a pipe by its two ends
  const a = !act.pipe && act.from && act.to && act.type !== 'connect' ? { ...act, pipe: pipeBetween(prev, act.from, act.to) } : act;
  const s = clone(prev);
  s.log = [...prev.log];
  const N = (id) => s.nodes[id]?.name ?? id;
  switch (a.type) {
    case 'connect': {
      const ok = canConnect(s, a.from, a.to);
      if (!ok.ok) {
        say(s, ok.why, 'caution');
        return s;
      }
      const id = `p${s.seq++}`;
      const layerGap = 1;
      s.pipes[id] = newPipe(id, { from: a.from, to: a.to, capacity: a.capacity ?? 18, lag: 2 + layerGap, building: 2, state: 'building' });
      s.budget -= ok.cost;
      s.spent += ok.cost;
      say(s, `Pipa ${N(a.from)} → ${N(a.to)} dipasang.`, 'good', { sound: 'drop' });
      record(s, { action_type: 'connect', from_node_id: a.from, to_node_id: a.to, pipe_id: id, resource_cost: ok.cost });
      return s;
    }
    case 'disconnect': {
      const p = s.pipes[a.pipe];
      if (!p) return s;
      const shock = shockOf(s, a.pipe);
      delete s.pipes[a.pipe];
      s.metrics.cuts += 1;
      if (shock > 2) {
        s.metrics.shocks += 1;
        // shock: everything downstream within two hops loses quality for a while
        const hit = new Set([p.to]);
        outPipes(s, p.to).forEach((q) => hit.add(q.to));
        hit.forEach((id) => {
          const n = s.nodes[id];
          if (!n) return;
          n.stock.pur = clamp(n.stock.pur - 0.12 - shock / 300);
          n.shocked = 6;
        });
        s.flags.lastShock = { at: p.to, size: shock, t: s.t };
        say(s, `Guncangan: ${r1(shock)} unit tumpah saat ${N(p.from)} → ${N(p.to)} diputus paksa.`, 'bad', { warn: true, sound: 'thud', shock: true, node: p.to });
      } else {
        say(s, `Pipa ${N(p.from)} → ${N(p.to)} dilepas dengan bersih.`, 'info', { sound: 'drop' });
      }
      record(s, { action_type: 'disconnect', pipe_id: a.pipe, from_node_id: p.from, to_node_id: p.to, shock: r1(shock) });
      return s;
    }
    case 'valve': {
      const p = s.pipes[a.pipe];
      if (!p) return s;
      p.weight = clamp(a.weight, 0, 1);
      record(s, { action_type: 'valve', pipe_id: a.pipe, weight: p.weight });
      return s;
    }
    case 'bend': {
      const p = s.pipes[a.pipe];
      const ok = canBend(s, a.pipe);
      if (!p || !ok.ok) {
        if (ok.why) say(s, ok.why, 'caution');
        return s;
      }
      p.bypass = a.share > 0 ? ok.skip : null;
      p.bypassShare = a.share;
      say(s, a.share > 0 ? `${Math.round(a.share * 100)}% aliran melewati ${N(ok.skip)}. Lebih cepat, kurang bersih.` : `Bypass ${N(ok.skip)} ditutup.`, a.share > 0 ? 'caution' : 'info', { sound: 'swipe' });
      record(s, { action_type: 'bend', pipe_id: a.pipe, bypass_node_id: ok.skip, share: a.share });
      return s;
    }
    case 'overclock': {
      const target = a.pipe ? s.pipes[a.pipe] : s.nodes[a.node];
      if (!target) return s;
      target.oc = clamp(Math.round(a.level), 0, 3);
      if (a.clean) target.heat = Math.max(0, target.heat - 20);
      const name = a.pipe ? `pipa ${N(target.from)} → ${N(target.to)}` : N(a.node);
      say(s, target.oc ? `Overclock ${name} ×${target.oc}${a.clean ? ', tepat di titik manis' : ''}.` : `Overclock ${name} dilepas.`, target.oc ? 'caution' : 'info', { sound: target.oc ? 'charge' : 'down' });
      record(s, { action_type: 'overclock', target_id: a.pipe ?? a.node, level: target.oc, resource_cost: { per_step: target.oc * s.costs.overclock } });
      return s;
    }
    case 'build': {
      const spec = s.build.find((b) => b.kind === a.kind);
      if (!spec || s.budget < spec.cost) {
        say(s, 'Anggaran tidak cukup.', 'caution');
        return s;
      }
      const id = `n${s.nseq++}-${spec.kind}`;
      s.nodes[id] = {
        ...spec,
        id,
        role: spec.role ?? spec.kind,
        origin: 'built',
        state: spec.calibration ? 'calibrating' : 'active',
        calib: spec.calibration ?? 0,
        calibTotal: spec.calibration ?? 0,
        oc: 0,
        heat: 0,
        stock: emptyStock(),
        got: { vol: 0, pur: 0, vel: 0 },
        trail: [],
        born: s.t,
      };
      s.budget -= spec.cost;
      s.spent += spec.cost;
      if (a.onPipe && s.pipes[a.onPipe]) {
        const p = s.pipes[a.onPipe];
        const to = p.to;
        p.to = id;
        p.bypass = null;
        p.bypassShare = 0;
        const nid = `p${s.seq++}`;
        s.pipes[nid] = newPipe(nid, { from: id, to, capacity: p.capacity, lag: Math.max(2, Math.round(p.lag / 2)) });
        p.lag = Math.max(2, Math.round(p.lag / 2));
        // in-transit volume now arrives at the new node
      }
      say(s, `${spec.name} dipasang${spec.calibration ? `. Kalibrasi ${spec.calibration} langkah` : ''}.`, 'good', { sound: 'drop', node: id });
      record(s, { action_type: 'build_node', node_type: spec.role ?? spec.kind, label: spec.name, node_id: id, on_pipe: a.onPipe ?? null, resource_cost: spec.cost, calibration_delay: spec.calibration ?? 0 });
      return s;
    }
    case 'request': {
      const r = s.requests.find((x) => x.id === a.id);
      if (!r || r.status !== 'available') return s;
      r.status = 'pending';
      r.until = s.t + (r.wait ?? 12);
      s.nodes[r.id] = {
        ...r,
        id: r.id,
        origin: 'natural',
        state: 'pending',
        oc: 0,
        heat: 0,
        stock: emptyStock(),
        got: { vol: 0, pur: 0, vel: 0 },
        trail: [],
        sat: r.role === 'sink' ? 0.5 : null,
        need: r.need ? { ...r.need } : undefined,
        reserve: r.reserve ?? null,
        reserve0: r.reserve ?? null,
        until: r.until,
      };
      say(s, `Permintaan ${r.name} diajukan. Keputusan dalam ${r.wait ?? 12} langkah.`, 'info', { sound: 'tick', node: r.id });
      record(s, { action_type: 'request_node', node_type: 'natural_world', label: r.name, node_id: r.id, approval_status: 'pending' });
      return s;
    }
    case 'crisis': {
      // the answer to a world-model interrupt: its orders are the module's own verbs
      const keep = (st, act) => {
        const n = applyPipe(st, act);
        n.events = [...(st.events ?? []), ...n.events];
        return n;
      };
      return resolveCrisis(s, a.option, keep, (st, e) => runEffect(st, e), (st, text, tone, extra) => say(st, text, tone, { sound: 'commit', ...extra }));
    }
    default:
      return s;
  }
}

/**
 * One script entry (the world model's vocabulary). Used by the timed script
 * and by crisis options, so a crisis never needs new code.
 */
export function runEffect(s, e) {
  const n = s.nodes[e.node];
  if (e.kind === 'need' && n) {
    n.need = { ...n.need, ...e.need };
    delete s.future[e.node];
  } else if (e.kind === 'capacity' && n) n.capacity = e.value;
  else if (e.kind === 'rate' && n) n.rate = e.value;
  else if (e.kind === 'outage' && n) {
    n.state = 'offline';
    n.offlineUntil = s.t + (e.duration ?? 10);
  } else if (e.kind === 'restore' && n) {
    if (n.state === 'offline') n.state = 'active';
  } else if (e.kind === 'purity' && n) n.purity = e.value;
  else if (e.kind === 'heat' && n) n.heat = clamp((n.heat ?? 0) + (e.value ?? 30), 0, 130);
  else if (e.kind === 'budget') {
    s.budget += e.value ?? 0;
    if ((e.value ?? 0) < 0) s.spent -= e.value;
  } else if (e.kind === 'pipe' && s.pipes[e.pipe]) Object.assign(s.pipes[e.pipe], e.patch ?? {});
  else if (e.kind === 'pipeBetween') {
    const p = Object.values(s.pipes).find((q) => q.from === e.from && q.to === e.to);
    if (p) Object.assign(p, e.patch ?? {});
  }
  return s;
}

/** Find the pipe between two nodes (content names pipes by their ends). */
export const pipeBetween = (s, from, to) => Object.values(s.pipes).find((p) => p.from === from && p.to === to)?.id ?? null;

/** Horizon series point: what the sinks need vs what actually reaches them. */
export function seriesOf(s) {
  const sinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
  const need = sinks.reduce((a, n) => a + (n.need?.rate ?? 0), 0);
  const have = sinks.reduce((a, n) => a + (n.got?.vol ?? 0) + (n.surplus ?? 0), 0);
  return { t: s.t, a: need, b: have };
}

/** 0 = day … 1 = night, from the pack clock (fixed light for step clocks). */
export function nightOfPipe(pack, t) {
  if (pack.clock?.format !== 'time') return pack.light ?? 0.3;
  const hr = (((pack.clock.start ?? 0) + t * (pack.clock.per ?? 1)) % 1440) / 60;
  if (hr >= 19.5 || hr < 4.5) return 1;
  if (hr >= 17.5) return (hr - 17.5) / 2;
  if (hr < 6.5) return 1 - (hr - 4.5) / 2;
  return 0;
}

// ── Tick ───────────────────────────────────────────────────────────────────

export function tick(prev, opts = {}) {
  const s = clone(prev);
  s.t = prev.t + 1;
  const quiet = opts.quiet;
  const rand = rng(s.seed * 7919 + s.t);
  const N = (id) => s.nodes[id]?.name ?? id;
  const ev = (text, tone, extra) => {
    if (!quiet) say(s, text, tone, extra);
  };

  // 1. requirement script (the AI's moves), announced ahead with a lead time
  for (const e of s.script) {
    if (!e.announced && e.lead && s.t >= e.t - e.lead && s.t < e.t) {
      e.announced = true;
      if (e.need && e.node) s.future[e.node] = { ...s.nodes[e.node]?.need, ...e.need, at: e.t };
      ev(e.warnText ?? e.text, 'caution', { warn: !!e.warn, node: e.node, forecast: true, voice: 'lead' });
    }
    if (!e.done && s.t >= e.t) {
      e.done = true;
      if (e.kind === 'crisis') {
        // a projection never opens a crisis: the future is forecast without it
        if (!quiet && !opts.settle) {
          for (const x of e.effects ?? []) runEffect(s, x);
          openCrisis(s, e);
          ev(e.title, 'bad', { node: e.focus, sound: 'alarm', crisis: true });
        }
        continue;
      }
      runEffect(s, e);
      if (e.after) ev(e.after, e.tone ?? 'bad', { warn: e.warn, critical: e.critical, node: e.node, sound: e.sound, voice: 'after' });
    }
  }

  // 2. node states: calibration, cooling, outages, pending requests
  for (const n of Object.values(s.nodes)) {
    if (n.state === 'calibrating') {
      n.calib -= 1;
      if (n.calib <= 0) {
        n.state = 'active';
        ev(`${n.name} selesai kalibrasi. Aliran mulai lewat.`, 'good', { node: n.id, sound: 'up' });
      }
    }
    if (n.state === 'offline' && n.offlineUntil && s.t >= n.offlineUntil) {
      n.state = 'active';
      ev(`${n.name} kembali beroperasi.`, 'good', { node: n.id });
    }
    if (n.shocked) n.shocked -= 1;
    // heat
    if (n.oc) n.heat = clamp(n.heat + 4 * n.oc * n.oc - 2, 0, 130);
    else n.heat = Math.max(0, n.heat - 5);
    if (n.heat >= 100 && n.state === 'active') {
      n.state = 'overheated';
      s.metrics.overheats += 1;
      ev(`${n.name} kepanasan. Kapasitas anjlok sampai dingin.`, 'bad', { warn: true, node: n.id, sound: 'spark' });
    }
    if (n.state === 'overheated' && n.heat < 35) {
      n.state = 'active';
      ev(`${n.name} sudah dingin.`, 'info', { node: n.id });
    }
    if (n.oc) {
      s.budget -= n.oc * s.costs.overclock;
      s.spent += n.oc * s.costs.overclock;
    }
  }
  for (const r of s.requests) {
    if (r.status === 'pending' && s.t >= r.until) {
      const service = s.metrics.service;
      const odds = clamp((r.odds ?? 0.6) * (r.minService && service < r.minService ? 0.45 : 1));
      const n = s.nodes[r.id];
      if (rand() < odds) {
        r.status = 'approved';
        if (n) {
          n.state = 'active';
          n.born = s.t;
        }
        ev(`${r.name} disetujui. Sambungkan agar ikut mengalir.`, 'good', { warn: false, node: r.id, sound: 'power' });
        record(s, { action_type: 'request_node', label: r.name, node_id: r.id, approval_status: 'approved' });
      } else {
        r.status = 'denied';
        delete s.nodes[r.id];
        Object.values(s.pipes)
          .filter((p) => p.from === r.id || p.to === r.id)
          .forEach((p) => delete s.pipes[p.id]);
        ev(`${r.name} ditolak.${r.minService ? ' Layananmu belum cukup meyakinkan.' : ''}`, 'bad', { node: r.id });
        record(s, { action_type: 'request_node', label: r.name, node_id: r.id, approval_status: 'denied' });
      }
    }
  }

  // 3. pipes: build, heat, transit → deliveries
  const deliveries = {};
  const pushDelivery = (id, q) => {
    deliveries[id] = deliveries[id] ? mix(deliveries[id], q) : { ...q };
  };
  for (const p of Object.values(s.pipes)) {
    if (p.state === 'building') {
      p.building -= 1;
      if (p.building <= 0) p.state = 'active';
      continue;
    }
    if (p.oc) {
      p.heat = clamp(p.heat + 3.2 * p.oc * p.oc - 1.5, 0, 130);
      s.budget -= p.oc * s.costs.overclock * 0.5;
      s.spent += p.oc * s.costs.overclock * 0.5;
    } else p.heat = Math.max(0, p.heat - 5);
    if (p.heat >= 100 && p.state === 'active') {
      p.state = 'overheated';
      s.metrics.overheats += 1;
      ev(`Pipa ${N(p.from)} → ${N(p.to)} kepanasan.`, 'bad', { warn: true, node: p.to, sound: 'spark' });
    }
    if (p.state === 'overheated' && p.heat < 35) p.state = 'active';
    const v = pipeVelocity(p);
    p.vel = v;
    const target = s.nodes[p.to];
    const room = target ? storageOf(target) - target.stock.vol - (deliveries[p.to]?.vol ?? 0) : 0;
    let roomLeft = Math.max(0, room);
    const keep = [];
    let delivered = 0;
    let dPur = 0;
    for (const q of p.transit) {
      const rate = v / p.lag;
      q.prog += rate;
      q.time += 1;
      if (q.prog >= 1 && roomLeft > 0.01) {
        const vol = Math.min(q.vol, roomLeft);
        roomLeft -= vol;
        // continuous time: subtract the overshoot of this step
        const t = q.time - Math.min(0.99, (q.prog - 1) / rate);
        const piece = { vol, pur: q.pur, dist: q.dist + p.lag, time: t };
        // a bend sends part of the stream straight past the intermediary
        if (p.bypass && p.bypassShare > 0) {
          const rejoin = mainDownstream(s, p.bypass);
          const via = Object.values(s.pipes).find((x) => x.from === p.bypass && x.to === rejoin);
          if (rejoin && via) {
            const skip = { vol: vol * p.bypassShare, pur: clamp(q.pur - 0.05), dist: q.dist + p.lag + via.lag + 2, time: t };
            pushDelivery(rejoin, skip);
            piece.vol = vol * (1 - p.bypassShare);
          }
        }
        if (piece.vol > 0.001) pushDelivery(p.to, piece);
        delivered += vol;
        dPur += vol * q.pur;
        if (q.vol - vol > 0.01) keep.push({ ...q, vol: q.vol - vol, prog: 1 });
      } else keep.push(q);
    }
    p.transit = keep;
    p.flow = p.flow * 0.6 + delivered * 0.4;
    if (delivered > 0) p.pur = dPur / delivered;
    const inPipe = keep.reduce((a, q) => a + q.vol, 0);
    const stalled = keep.reduce((a, q) => a + (q.prog >= 1 ? q.vol : 0), 0);
    p.util = clamp(inPipe / (pipeCapacity(p) * Math.max(1, p.lag / v)), 0, 1.5); // how full the pipe runs
    p.pressure = clamp(stalled / pipeCapacity(p), 0, 2); // volume that arrived but cannot get in
  }

  // 4. nodes: receive, produce/process, consume
  for (const n of Object.values(s.nodes)) {
    // waiting in an intermediary costs time (a queue lowers delivered velocity);
    // the share that only just arrived has not waited yet
    if (['relay', 'buffer', 'transformer'].includes(n.role) && n.stock.vol > 0) n.stock.time += Math.min(1, n.stock.vol / Math.max(1, throughputOf(n) || 1));
    if (deliveries[n.id]) n.stock = mix(n.stock, deliveries[n.id]);
    if (n.state === 'pending') continue;
    if (n.role === 'source' && n.state === 'active') {
      let make = throughputOf(n);
      if (n.reserve != null) {
        make = Math.min(make, n.reserve);
        n.reserve = Math.max(0, n.reserve - make + (n.regen ?? 0));
        if (n.reserve <= 0.5 && !n.depletedSaid) {
          n.depletedSaid = true;
          n.state = 'depleted';
          ev(`${n.name} habis.`, 'bad', { warn: true, node: n.id });
        }
      }
      const room = storageOf(n) - n.stock.vol;
      make = Math.max(0, Math.min(make, room));
      const pur = clamp((n.purity ?? 0.8) - 0.04 * (n.oc ?? 0));
      n.stock = mix(n.stock, { vol: make, pur, dist: 0, time: 0 });
      n.made = make;
    }
    if (n.role === 'transformer' && n.state !== 'calibrating') {
      // purity gain on what passes through this step (applied on send)
      n.gainNow = (n.gain ?? 0.5) * (1 - 0.18 * (n.oc ?? 0)) * (n.state === 'overheated' ? 0.4 : 1);
    }
    if (n.role === 'sink') {
      const need = n.need ?? { rate: 10, purity: 0.7, speed: 1 };
      const eat = take(n.stock, need.rate * (n.state === 'offline' ? 0 : 1));
      n.surplus = n.stock.vol;
      n.stock = emptyStock();
      const vel = eat.vol > 0 ? eat.dist / Math.max(1, eat.time) : 0;
      n.got = { vol: eat.vol, pur: eat.vol > 0 ? eat.pur : n.got.pur, vel: eat.vol > 0 ? vel : n.got.vel * 0.9 };
      const volF = clamp(eat.vol / need.rate);
      const vOK = need.speed ? clamp(n.got.vel / need.speed) ** 0.8 : 1;
      const pOK = need.purity ? clamp(n.got.pur / need.purity) ** 3 : 1;
      const now = volF * Math.min(vOK, pOK);
      n.sat = n.sat == null ? now : n.sat * 0.75 + now * 0.25;
      n.inBox = volF > 0.85 && n.got.vel >= (need.speed ?? 0) && n.got.pur >= (need.purity ?? 0);
      n.trail = [...(n.trail ?? []).slice(-11), { v: n.got.vel, p: n.got.pur }];
      n.streak = n.inBox ? (n.streak ?? 0) + 1 : 0;
      n.starve = volF < 0.35 ? (n.starve ?? 0) + 1 : 0;
      if (!quiet && n.streak === 15) say(s, `${n.name} sekarang aman.`, 'good', { lock: n.id, node: n.id, sound: 'lights' });
      if (n.starve === 6 && n.vital && !opts.settle) s.flags.vitalStarved = true;
      if (!quiet && n.starve === 6) say(s, `${n.name} kekurangan aliran.`, 'bad', { warn: true, critical: !!n.vital, node: n.id, sound: 'alarm' });
    }
  }

  // 5. send: every node pushes stock into its open pipes, split by valve weight
  for (const n of Object.values(s.nodes)) {
    if (n.role === 'sink' || n.state === 'pending') continue;
    const outs = Object.values(s.pipes).filter((p) => p.from === n.id && p.state !== 'building' && p.weight > 0.001);
    if (!outs.length) continue;
    let can = Math.min(n.stock.vol, n.role === 'source' ? n.stock.vol : throughputOf(n));
    if (n.role === 'transformer' && n.state === 'calibrating') can = 0;
    if (can <= 0.001) continue;
    // water-filling across pipes by weight, each limited by its entry capacity and pressure
    const cap = Object.fromEntries(outs.map((p) => [p.id, p.pressure >= 1 ? 0 : pipeCapacity(p) * (1 - p.pressure * 0.5)]));
    const give = Object.fromEntries(outs.map((p) => [p.id, 0]));
    let left = can;
    for (let round = 0; round < 3 && left > 0.01; round++) {
      const open = outs.filter((p) => cap[p.id] - give[p.id] > 0.01);
      const W = open.reduce((a, p) => a + p.weight, 0);
      if (!W) break;
      let used = 0;
      for (const p of open) {
        const share = Math.min(left * (p.weight / W), cap[p.id] - give[p.id]);
        give[p.id] += share;
        used += share;
      }
      left -= used;
    }
    for (const p of outs) {
      if (give[p.id] <= 0.001) continue;
      const q = take(n.stock, give[p.id]);
      let pur = q.pur;
      if (n.role === 'transformer') pur = pur + (1 - pur) * (n.gainNow ?? 0.5);
      if (n.role === 'transformer' && n.hold) q.time += n.hold;
      pur = clamp(pur - 0.035 * (p.oc ?? 0));
      p.transit.push({ vol: q.vol, pur, dist: q.dist, time: q.time, prog: 0 });
    }
  }

  // 6. metrics
  const sinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
  const W = sinks.reduce((a, n) => a + (n.vital ? 2 : 1), 0) || 1;
  const service = sinks.reduce((a, n) => a + (n.sat ?? 0) * (n.vital ? 2 : 1), 0) / W;
  const got = sinks.reduce((a, n) => a + n.got.vol, 0) || 1;
  s.metrics.service = service;
  s.metrics.purity = sinks.reduce((a, n) => a + n.got.pur * n.got.vol, 0) / got;
  s.metrics.velocity = sinks.reduce((a, n) => a + n.got.vel * n.got.vol, 0) / got;
  if (!opts.settle) {
    const sp = seriesOf(s);
    s.hist = [...s.hist, { t: s.t, service, purity: s.metrics.purity, velocity: s.metrics.velocity, need: sp.a, have: sp.b }];
  }

  // Experience moments the system itself earned
  if (!quiet) {
    if (service < 0.45 && !s.flags.critical && s.t > 6) {
      s.flags.critical = true;
      s.events.push({ text: 'Layanan jatuh di bawah separuh.', tone: 'bad', stamp: 'CRITICAL' });
    }
    if (s.flags.critical && !s.flags.comeback && service > 0.82) {
      s.flags.comeback = true;
      s.events.push({ text: 'Layanan pulih di atas 80%.', tone: 'good', stamp: 'COMEBACK' });
    }
  }
  if (s.budget < 0 && !s.flags.broke) {
    s.flags.broke = true;
    ev('Anggaran minus. Overclock dihentikan otomatis.', 'bad', { warn: true });
    Object.values(s.nodes).forEach((n) => (n.oc = 0));
    Object.values(s.pipes).forEach((p) => (p.oc = 0));
  }
  if (s.t >= s.duration) s.ended = 'time';
  return s;
}

// ── Output (Confluence: tech_pipe_operation action_data) ──────────────────

export function objectivesOf(pack, s) {
  return (pack.objectives ?? []).map((o) => {
    if (o.kind === 'service') {
      const avg = s.hist.length ? s.hist.reduce((a, h) => a + h.service, 0) / s.hist.length : s.metrics.service;
      return { ...o, progress: Math.min(1, avg / o.value), done: avg >= o.value, value: avg };
    }
    if (o.kind === 'vital') return { ...o, progress: s.flags.vitalStarved ? 0 : 1, done: !s.flags.vitalStarved, failed: !!s.flags.vitalStarved };
    if (o.kind === 'budget') return { ...o, progress: s.budget >= o.value ? 1 : 0, done: s.budget >= o.value, failed: s.budget < o.value };
    return { ...o, progress: 0, done: false };
  });
}

export function summarizePipe(s) {
  const sinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
  const avg = (k) => (s.hist.length ? s.hist.reduce((a, h) => a + h[k], 0) / s.hist.length : 0);
  return {
    ended: s.ended,
    service: s.metrics.service,
    serviceAvg: avg('service'),
    purity: s.metrics.purity,
    velocity: s.metrics.velocity,
    budget: s.budget,
    spent: s.spent,
    shocks: s.metrics.shocks,
    overheats: s.metrics.overheats,
    sinks: Object.fromEntries(sinks.map((n) => [n.id, { name: n.name, sat: n.sat, vital: !!n.vital, inBox: !!n.inBox }])),
    locked: sinks.filter((n) => n.inBox).length,
    vitalStarved: !!s.flags.vitalStarved,
  };
}

export function outputOf(s) {
  return {
    module_type: 'tech_pipe_operation',
    feature_type: 'flow',
    action_data: { actions: s.log, confirmed: true },
    summary: summarizePipe(s),
    captured_at: new Date().toISOString(),
  };
}
