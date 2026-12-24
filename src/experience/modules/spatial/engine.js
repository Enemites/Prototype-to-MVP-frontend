// PLATFORM · Spatial Interaction — the theatre engine.
//
// Pure functions over a serialisable state. Domain-blind: the content pack
// supplies regions, sites, paths, units, operations (mapped onto a fixed set
// of engine archetypes), behaviours and a script. The engine owns movement
// along paths, region control (the scoreboard), fog, intents, doctrine, and
// the derived relation graph that the surface filters through lenses.

import { openCrisis, resolveCrisis } from '../kit/crisis';
import { buildLand, buildRoads, buildAreas, viewshed, inView, along, mulberry } from './terrain';

export const LINK_TYPES = ['supply', 'influence', 'threat', 'alliance', 'intel'];
export const OP_KINDS = ['capture', 'attack', 'defend', 'collect', 'scout', 'partner', 'build', 'repair'];
const SIDES = ['player', 'enemy', 'npc'];
const KIND_SPEED = { highway: 1.35, road: 1, track: 0.75, rail: 1.5, sea: 0.85, air: 1.6 };
/** Effective speed on a road: its kind, slowed by how much it climbs. */
const spd = (e) => (KIND_SPEED[e.kind] ?? 1) * (e.speedK ?? 1);

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = (at) => ({ x: at[0], y: at[1] });

// ── Static geography (computed once per pack, cached on the pack object) ──

const GEO = new WeakMap();
export function geographyOf(pack) {
  if (GEO.has(pack)) return GEO.get(pack);
  const land = buildLand(pack);
  const siteAt = {};
  pack.sites.forEach((x) => {
    const g = pack.regions.find((r) => r.id === x.region);
    siteAt[x.id] = x.at ? pt(x.at) : pt(g?.at ?? [land.W / 2, land.H / 2]);
  });
  const edges = buildRoads(land, siteAt, pack.paths ?? []);
  const areas = buildAreas(land, pack.regions, Object.values(siteAt));
  const adj = {};
  Object.values(edges).forEach((e) => {
    (adj[e.a] ??= []).push({ edge: e.id, to: e.b, reverse: false });
    (adj[e.b] ??= []).push({ edge: e.id, to: e.a, reverse: true });
  });
  const geo = { W: land.W, H: land.H, land, areas, siteAt, edges, adj };
  GEO.set(pack, geo);
  return geo;
}

/** 0 = day … 1 = night, from the pack clock (or a fixed light for day/step clocks). */
export function nightOf(pack, t) {
  if (pack.clock?.format !== 'time') return pack.light ?? 0.35;
  const hr = (((pack.clock.start ?? 0) + t * (pack.clock.per ?? 1)) % 1440) / 60;
  if (hr >= 19.5 || hr < 4.5) return 1;
  if (hr >= 17.5) return (hr - 17.5) / 2;
  if (hr < 6.5) return 1 - (hr - 4.5) / 2;
  return 0;
}

const inWeather = (s, p) => s.weather && Math.hypot(p.x - s.weather.x, p.y - s.weather.y) < s.weather.r;

// ── Setup ──────────────────────────────────────────────────────────────────

export function setupSpatial(pack) {
  const geo = geographyOf(pack);
  const sites = {};
  pack.sites.forEach((x) => {
    sites[x.id] = { ...x, region: x.region ?? geo.areas.regionAt(geo.siteAt[x.id].x, geo.siteAt[x.id].y), owner: x.side ?? null, strength: x.strength ?? (x.side ? 60 : 30), maxStrength: x.maxStrength ?? 100, pos: geo.siteAt[x.id], fort: 0, capture: null };
  });
  const units = {};
  (pack.units ?? []).forEach((u) => (units[u.id] = spawnUnit(pack, geo, u, u.at)));
  const s = {
    t: 0,
    duration: pack.duration ?? 120,
    sites,
    units,
    pool: (pack.pool ?? []).map((p) => ({ ...p, used: false })),
    res: { player: pack.resources?.player ?? 500, enemy: pack.resources?.enemy ?? 500 },
    seen: {},
    events: [],
    log: [],
    hist: [],
    script: (pack.script ?? []).map((e, i) => ({ ...e, key: `s${i}`, done: false, announced: false })),
    flags: {},
    seq: 1,
    ended: null,
    control: {},
    share: 0,
    links: [],
  };
  return refresh(pack, s);
}

function spawnUnit(pack, geo, u, at) {
  const p = geo.siteAt[at] ?? pt(u.pos ?? [0, 0]);
  return {
    ...u,
    side: u.side ?? 'player',
    at,
    pos: { ...p },
    heading: 0,
    leg: null,
    route: [],
    plan: [],
    task: null,
    strength: u.strength ?? 100,
    speed: u.speed ?? 26,
    range: u.range ?? 70,
    sensor: u.sensor ?? 150,
    mobility: u.mobility ?? 'road',
    ops: u.ops ?? [],
    intent: null,
    doctrine: u.doctrine ?? null,
    fired: 0,
  };
}

// ── Routing ────────────────────────────────────────────────────────────────

/** Dijkstra over the path graph. Returns legs [{edge, reverse, to}] or null. */
export function findRoute(pack, s, from, to, side = 'player') {
  const geo = geographyOf(pack);
  if (from === to) return [];
  const D = { [from]: 0 };
  const prev = {};
  const Q = new Set([from]);
  const done = new Set();
  while (Q.size) {
    let u = null;
    for (const q of Q) if (u == null || D[q] < D[u]) u = q;
    Q.delete(u);
    if (u === to) break;
    done.add(u);
    for (const nb of geo.adj[u] ?? []) {
      if (done.has(nb.to)) continue;
      const e = geo.edges[nb.edge];
      const hostile = s.sites[nb.to]?.owner && s.sites[nb.to].owner !== side && s.sites[nb.to].owner !== 'npc' ? 1.25 : 1;
      const w = (e.geo.length / spd(e)) * hostile;
      const nd = D[u] + w;
      if (D[nb.to] == null || nd < D[nb.to]) {
        D[nb.to] = nd;
        prev[nb.to] = { from: u, edge: nb.edge, reverse: nb.reverse };
        Q.add(nb.to);
      }
    }
  }
  if (D[to] == null) return null;
  const legs = [];
  let cur = to;
  while (cur !== from) {
    const p = prev[cur];
    legs.unshift({ edge: p.edge, reverse: p.reverse, to: cur });
    cur = p.from;
  }
  return legs;
}

/** ETA in ticks + geometry + risky stretches (inside known enemy reach). */
export function previewRoute(pack, s, unitId, to) {
  const geo = geographyOf(pack);
  const u = s.units[unitId];
  if (!u) return null;
  const target = geo.siteAt[to];
  if (!target) return null;
  if (u.mobility === 'air') {
    const from = u.pos;
    const d = dist(from, target);
    const ticks = Math.max(1, Math.ceil(d / (u.speed * KIND_SPEED.air)));
    const pts = Array.from({ length: 13 }, (_, i) => ({ x: from.x + ((target.x - from.x) * i) / 12, y: from.y + ((target.y - from.y) * i) / 12 }));
    return { ticks, segments: [{ pts, risky: pts.map((p) => riskAt(pack, s, p, 'player')) }], legs: 'air' };
  }
  const start = u.leg ? u.leg.to : u.at;
  const legs = findRoute(pack, s, start, to, u.side);
  if (!legs) return null;
  let len = 0;
  const segments = [];
  if (u.leg) {
    const e = geo.edges[u.leg.edge];
    const pts = Array.from({ length: 9 }, (_, i) => along(e.geo, u.leg.frac + ((1 - u.leg.frac) * i) / 8, u.leg.reverse));
    segments.push({ pts, risky: pts.map((p) => riskAt(pack, s, p, u.side)) });
    len += (1 - u.leg.frac) * e.geo.length / spd(e);
  }
  for (const l of legs) {
    const e = geo.edges[l.edge];
    const pts = Array.from({ length: 13 }, (_, i) => along(e.geo, i / 12, l.reverse));
    segments.push({ pts, risky: pts.map((p) => riskAt(pack, s, p, u.side)) });
    len += e.geo.length / spd(e);
  }
  return { ticks: Math.max(1, Math.ceil(len / u.speed)), segments, legs };
}

function riskAt(pack, s, p, side) {
  for (const x of Object.values(s.sites)) if (x.owner && x.owner !== side && x.owner !== 'npc' && x.range && dist(x.pos, p) < x.range) return true;
  for (const e of Object.values(s.units)) if (e.side !== side && e.side !== 'npc' && visible(s, e) && dist(e.pos, p) < e.range) return true;
  return false;
}

// ── Operations ─────────────────────────────────────────────────────────────

function targetRelation(s, unit, target) {
  if (!target) return null;
  const side = unit.side;
  if (target.kind === 'slot' && !target.owner) return 'slot';
  if (s.units[target.id]) return target.side === side ? 'own_unit' : target.side === 'npc' ? 'npc_unit' : 'enemy_unit';
  if (!target.owner) return 'free_site';
  if (target.owner === side) return 'own_site';
  if (target.owner === 'npc') return 'npc_site';
  return 'enemy_site';
}

/** Valid operations for a unit on a target (site or unit), ≤4, default first. */
export function opsFor(pack, s, unitId, targetId) {
  const u = s.units[unitId];
  const target = s.sites[targetId] ?? s.units[targetId];
  if (!u || !target) return [];
  const rel = targetRelation(s, u, target);
  const out = [];
  for (const id of u.ops) {
    const op = pack.ops?.[id];
    if (!op) continue;
    if (!(op.targets ?? []).includes(rel)) continue;
    const cost = op.cost ?? 0;
    out.push({ id, ...op, rel, afford: s.res.player >= cost, forecast: forecastOp(pack, s, u, target, op) });
  }
  out.sort((a, b) => (b.default ? 1 : 0) - (a.default ? 1 : 0));
  return out.slice(0, 4);
}

/** What the scoreboard would read if this op succeeds (for the drag preview). */
export function forecastOp(pack, s, u, target, op) {
  if (!['capture', 'partner', 'build', 'attack'].includes(op.kind) || !s.sites[target.id]) return null;
  const copy = { ...s, sites: { ...s.sites, [target.id]: { ...s.sites[target.id], owner: op.kind === 'attack' ? null : u.side, strength: 50 } } };
  const after = control(pack, copy);
  return { share: after.share - s.share, region: target.region };
}

// ── Region control: the scoreboard ─────────────────────────────────────────

export function control(pack, s) {
  const out = {};
  let total = 0;
  let mine = 0;
  let theirs = 0;
  for (const g of pack.regions) {
    const w = { player: 0, enemy: 0, npc: 0 };
    for (const x of Object.values(s.sites)) {
      if (x.region !== g.id || !x.owner) continue;
      w[x.owner] += (x.value ?? 1) * (0.4 + 0.6 * (x.strength / (x.maxStrength ?? 100)));
    }
    for (const u of Object.values(s.units)) {
      if (u.side === 'npc' || u.dead) continue;
      const home = s.sites[u.at];
      if (home?.region === g.id && !u.leg) w[u.side] += 0.25 * (u.strength / 100);
    }
    const sum = w.player + w.enemy + w.npc;
    const lead = SIDES.reduce((a, k) => (w[k] > w[a] ? k : a), 'player');
    const second = Math.max(...SIDES.filter((k) => k !== lead).map((k) => w[k]));
    const owner = sum < 0.05 ? null : w[lead] > second * 1.25 ? lead : 'contested';
    const value = g.value ?? 1;
    total += value;
    const pShare = sum ? w.player / sum : 0;
    const eShare = sum ? w.enemy / sum : 0;
    mine += value * pShare;
    theirs += value * eShare;
    out[g.id] = { owner, w, player: pShare, enemy: eShare, contested: owner === 'contested' };
  }
  return { regions: out, share: total ? mine / total : 0, enemyShare: total ? theirs / total : 0 };
}

// ── Fog ────────────────────────────────────────────────────────────────────

export function sensors(s) {
  return s.views ?? [];
}

/** Every player sensor sees as far as its range, the night and the weather
 *  allow — and no further than the ridges around it. */
function computeViews(pack, s) {
  const land = geographyOf(pack).land;
  const k = 1 - 0.3 * (s.night ?? 0);
  const out = [];
  const add = (id, p, r) => out.push({ id, ...viewshed(land, p.x, p.y, r * k * (inWeather(s, p) ? 0.7 : 1)) });
  for (const u of Object.values(s.units)) if (u.side === 'player' && !u.dead) add(u.id, u.pos, u.sensor * (u.scouting ? 1.8 : 1) * (u.mobility === 'air' ? 1.15 : 1));
  for (const x of Object.values(s.sites)) if (x.owner === 'player') add(x.id, x.pos, x.sensor ?? 95);
  return out;
}

export function visible(s, e) {
  if (!s.fog || e.side === 'player') return true;
  return !!s.vis?.[e.id];
}

// ── Relations (the graph the lenses filter) ────────────────────────────────

function deriveLinks(pack, s) {
  const links = [];
  const seenIds = new Set();
  const add = (l) => {
    const id = `${l.type}:${l.a}>${l.b}`;
    if (seenIds.has(id)) return;
    seenIds.add(id);
    links.push({ ...l, id });
  };
  const supplyHubs = Object.values(s.sites).filter((x) => x.owner === 'player' && x.supplier);
  // supply: each player unit is fed by the nearest player supplier — along roads
  for (const u of Object.values(s.units)) {
    if (u.side !== 'player' || u.dead) continue;
    let best = null;
    for (const h of supplyHubs) {
      const d = dist(h.pos, u.pos);
      if (!best || d < best.d) best = { h, d };
    }
    if (best) add({ type: 'supply', a: best.h.id, b: u.id, weight: u.strength / 100, road: true });
  }
  // influence: owned sites → their region
  for (const x of Object.values(s.sites)) if (x.owner === 'player' || x.owner === 'enemy') add({ type: 'influence', a: x.id, b: `region:${x.region}`, side: x.owner, weight: (x.value ?? 1) * (x.strength / 100) });
  // threat: known hostile reach onto player assets (and enemy intents)
  const hostiles = [...Object.values(s.units).filter((e) => e.side === 'enemy' && !e.dead && visible(s, e)), ...Object.values(s.sites).filter((x) => x.owner === 'enemy' && x.range)];
  const mineAll = [...Object.values(s.units).filter((u) => u.side === 'player' && !u.dead), ...Object.values(s.sites).filter((x) => x.owner === 'player')];
  for (const h of hostiles) {
    const reach = (h.range ?? 70) * 1.6;
    for (const m of mineAll) if (dist(h.pos, m.pos) < reach) add({ type: 'threat', a: h.id, b: m.id, weight: 1 - dist(h.pos, m.pos) / reach });
    if (h.intent?.target && s.sites[h.intent.target]?.owner === 'player') add({ type: 'threat', a: h.id, b: h.intent.target, weight: 1, intent: true });
  }
  // alliance / ownership: content relations + partnered sites
  for (const r of pack.relations ?? []) if (r.type === 'alliance') add({ type: 'alliance', a: r.a, b: r.b, label: r.label, weight: 1 });
  for (const x of Object.values(s.sites)) if (x.partneredBy) add({ type: 'alliance', a: x.partneredBy, b: x.id, weight: 1, label: 'Mitra' });
  // intel: player sensors → detected hostile contacts
  for (const e of Object.values(s.units)) {
    if (e.side !== 'enemy' || e.dead || !s.vis?.[e.id]) continue;
    const by = s.vis[e.id];
    add({ type: 'intel', a: by, b: e.id, weight: 1 });
  }
  // content-declared relations of other types
  for (const r of pack.relations ?? []) if (r.type !== 'alliance') add({ type: r.type, a: r.a, b: r.b, label: r.label, weight: r.weight ?? 1 });
  return links;
}

// ── Actions ────────────────────────────────────────────────────────────────

function clone(s) {
  return {
    ...s,
    sites: Object.fromEntries(Object.entries(s.sites).map(([k, x]) => [k, { ...x }])),
    units: Object.fromEntries(Object.entries(s.units).map(([k, u]) => [k, { ...u, pos: { ...u.pos }, leg: u.leg ? { ...u.leg } : null, route: [...u.route], plan: [...u.plan], task: u.task ? { ...u.task } : null }])),
    pool: s.pool.map((p) => ({ ...p })),
    res: { ...s.res },
    seen: { ...s.seen },
    script: s.script.map((e) => ({ ...e })),
    flags: { ...s.flags },
    events: [],
  };
}

const say = (s, text, tone = 'info', extra = {}) => s.events.push({ text, tone, ...extra });
const fill = (tpl, map) => tpl.replace(/\{(\w+)\}/g, (_, k) => map[k] ?? '');
const nameOf = (s, id) => s.sites[id]?.name ?? s.units[id]?.name ?? id;

function logInstr(s, entry) {
  s.log.push({ ...entry, t: s.t });
}

export function applySpatial(pack, prev, a) {
  const s = clone(prev);
  s.log = [...prev.log];
  switch (a.type) {
    case 'order': {
      const u = s.units[a.unit];
      if (!u || u.side !== 'player' || u.dead) return s;
      const steps = a.steps.filter(Boolean);
      u.plan = a.append ? [...u.plan, ...steps] : steps;
      if (!a.append) {
        u.task = null;
        u.route = [];
      }
      if (!a.append || (!u.route.length && !u.task && !u.leg)) startNextStep(pack, s, u);
      const ops = steps.filter((x) => x.op);
      if (steps.length > 1 || a.append)
        logInstr(s, { kind: 'plan', node_id: u.id, steps: steps.map((x) => (x.op ? { type: 'operation', operation: x.op, target_node_id: x.target } : { type: 'nav', target_position: x.to })) });
      else if (ops.length) logInstr(s, { kind: 'instruction', node_id: u.id, instruction_type: 'operation', operation: ops[0].op, target_node_id: ops[0].target });
      else logInstr(s, { kind: 'instruction', node_id: u.id, instruction_type: 'nav', target_position: steps[0]?.to });
      return s;
    }
    case 'cancel': {
      const u = s.units[a.unit];
      if (!u) return s;
      u.plan = [];
      u.task = null;
      u.route = [];
      say(s, `${u.name} menahan posisi.`, 'info');
      return s;
    }
    case 'deploy': {
      const p = s.pool.find((x) => x.id === a.pool);
      const site = s.sites[a.site];
      if (!p || p.used || !site || site.owner !== 'player') return s;
      if (s.res.player < (p.cost ?? 0)) {
        say(s, 'Sumber daya tidak cukup untuk menurunkan unit ini.', 'caution');
        return s;
      }
      p.used = true;
      s.res.player -= p.cost ?? 0;
      const geo = geographyOf(pack);
      const id = `${p.id}-${s.seq++}`;
      s.units[id] = { ...spawnUnit(pack, geo, { ...p, id, side: 'player' }, a.site), born: s.t };
      say(s, fill(pack.text?.deploy ?? '{unit} diturunkan di {site}.', { unit: p.name, site: site.name }), 'good', { sound: 'drop', at: id });
      logInstr(s, { kind: 'deployment', node_id: id, deploy_to: a.site });
      return s;
    }
    case 'crisis':
      return refresh(
        pack,
        resolveCrisis(s, a.option, (st, act) => applySpatial(pack, st, act), (st, e) => runEntry(pack, st, e), say),
        {}
      );
    case 'doctrine': {
      const u = s.units[a.unit];
      if (!u) return s;
      u.doctrine = a.rule;
      say(s, a.rule ? `${u.name} kini mengikuti doktrin.` : `Doktrin ${u.name} dilepas.`, 'info', { sound: 'tick' });
      logInstr(s, { kind: 'model', node_id: u.id, model: a.rule });
      return s;
    }
    default:
      return s;
  }
}

function startNextStep(pack, s, u) {
  while (u.plan.length) {
    const step = u.plan[0];
    if (step.to && step.to !== u.at) {
      if (u.mobility === 'air') {
        u.airTo = step.to;
        return;
      }
      const from = u.leg ? u.leg.to : u.at;
      const legs = findRoute(pack, s, from, step.to, u.side);
      if (!legs) {
        u.plan.shift();
        continue;
      }
      u.route = legs;
      return;
    }
    if (step.op) {
      const op = pack.ops?.[step.op];
      if (op && s.res[u.side] >= (op.cost ?? 0)) {
        s.res[u.side] -= op.cost ?? 0;
        u.task = { op: step.op, target: step.target, prog: 0, total: op.duration ?? 4 };
        u.plan.shift();
        return;
      }
      if (op && u.side === 'player') say(s, `Sumber daya kurang untuk ${op.label.toLowerCase()}.`, 'caution');
    }
    u.plan.shift();
  }
}

// ── Tick ───────────────────────────────────────────────────────────────────

/**
 * One world-model move, from the script or from a crisis answer. The same
 * small vocabulary for both: spawn, resource, weather, site, unit.
 */
function runEntry(pack, s, e) {
  const geo = geographyOf(pack);
  if (e.kind === 'spawn' && e.unit) {
    const id = `${e.unit.id}-${s.seq++}`;
    s.units[id] = { ...spawnUnit(pack, geo, { ...e.unit, id }, e.at), born: s.t };
  }
  if (e.kind === 'resource') s.res[e.side ?? 'player'] = Math.max(0, s.res[e.side ?? 'player'] + e.value);
  if (e.kind === 'weather') s.weather = { x: e.at[0], y: e.at[1], r: e.r ?? 170, vx: e.v?.[0] ?? 14, vy: e.v?.[1] ?? 0, until: s.t + (e.duration ?? 30), name: e.name };
  if (e.kind === 'site' && s.sites[e.site]) Object.assign(s.sites[e.site], e.patch);
  if (e.kind === 'unit') {
    const list = e.unit ? [s.units[e.unit]] : Object.values(s.units).filter((u) => u.side === (e.side ?? 'enemy') && !u.dead);
    for (const u of list) if (u) Object.assign(u, typeof e.patch === 'function' ? e.patch(u) : e.patch);
  }
  if (e.kind === 'hold') {
    // an opponent stands down for a while (a truce, a jammed sensor, a recall)
    for (const u of Object.values(s.units)) if (u.side === (e.side ?? 'enemy') && !u.dead) u.cool = s.t + (e.duration ?? 10);
  }
  return s;
}

export function tickSpatial(pack, prev, opts = {}) {
  const s = clone(prev);
  s.t = prev.t + 1;
  const geo = geographyOf(pack);
  const rand = mulberry((pack.seed ?? 7) * 131 + s.t);
  const quiet = opts.quiet;
  const ev = (text, tone, extra) => !quiet && say(s, text, tone, extra);
  const T = (key, fallback, map) => fill(pack.text?.[key] ?? fallback, map);

  // script (the world model's moves), announced ahead when it has a lead time
  for (const e of s.script) {
    if (!e.announced && e.lead && s.t >= e.t - e.lead && s.t < e.t) {
      e.announced = true;
      ev(e.warnText ?? e.text, 'caution', { warn: !!e.warn, at: e.site, forecast: true, voice: 'lead' });
    }
    if (!e.done && s.t >= e.t) {
      e.done = true;
      if (e.kind === 'crisis') {
        if (!quiet) openCrisis(s, e);
        continue;
      }
      runEntry(pack, s, e);
      if (e.after) ev(e.after, e.tone ?? 'bad', { warn: e.warn, critical: e.critical, at: e.site ?? e.at, sound: e.sound, voice: 'after' });
    }
  }

  if (s.weather) {
    s.weather = { ...s.weather, x: s.weather.x + s.weather.vx, y: s.weather.y + s.weather.vy };
    if (s.t >= s.weather.until) {
      s.weather = null;
      ev('Cuaca kembali cerah.', 'info', {});
    }
  }

  // AI: enemy & npc pick intents when idle; player doctrine fires when idle/triggered
  for (const u of Object.values(s.units)) {
    if (u.dead) continue;
    if (u.side === 'player') doctrine(pack, s, u, ev);
    else if (s.t < (pack.grace ?? 6) && u.side === 'enemy') continue;
    else if (!u.route.length && !u.task && !u.leg && !u.plan.length && !u.airTo) {
      // the opponent breathes between moves — windows the player can read and use
      if (u.cool == null) u.cool = s.t + (pack.aiPause ?? 5);
      if (s.t >= u.cool) {
        u.cool = null;
        behave(pack, s, u, rand);
      }
    }
  }

  // movement
  for (const u of Object.values(s.units)) {
    if (u.dead) continue;
    let budget = u.speed * (u.strength < 30 ? 0.7 : 1) * (inWeather(s, u.pos) ? 0.65 : 1);
    if (u.mobility === 'air' && u.airTo) {
      const target = geo.siteAt[u.airTo];
      const d = dist(u.pos, target);
      const step = budget * KIND_SPEED.air;
      u.heading = Math.atan2(target.y - u.pos.y, target.x - u.pos.x);
      if (d <= step) {
        u.pos = { ...target };
        u.at = u.airTo;
        u.airTo = null;
        arrive(pack, s, u, ev);
      } else {
        u.pos = { x: u.pos.x + Math.cos(u.heading) * step, y: u.pos.y + Math.sin(u.heading) * step };
        u.at = null;
      }
      continue;
    }
    while (budget > 0.01 && (u.leg || u.route.length)) {
      if (!u.leg) {
        const l = u.route.shift();
        u.leg = { edge: l.edge, reverse: l.reverse, to: l.to, frac: 0 };
        u.at = null;
      }
      const e = geo.edges[u.leg.edge];
      const L = e.geo.length;
      const step = budget * spd(e);
      const left = (1 - u.leg.frac) * L;
      if (step >= left) {
        budget -= left / spd(e);
        u.at = u.leg.to;
        u.pos = { ...geo.siteAt[u.at] };
        u.leg = null;
        if (!u.route.length) {
          arrive(pack, s, u, ev);
          break;
        }
      } else {
        u.leg.frac += step / L;
        const p = along(e.geo, u.leg.frac, u.leg.reverse);
        u.pos = { x: p.x, y: p.y };
        u.heading = p.ang;
        budget = 0;
      }
    }
  }

  // operations in progress
  for (const u of Object.values(s.units)) {
    if (u.dead || !u.task) continue;
    const op = pack.ops?.[u.task.op];
    const target = s.sites[u.task.target] ?? s.units[u.task.target];
    if (!op || !target || target.dead) {
      u.task = null;
      startNextStep(pack, s, u);
      continue;
    }
    const tp = target.pos;
    const inReach = dist(u.pos, tp) <= Math.max(u.range, op.range ?? 0) + 4;
    if (!inReach) {
      // walk to it first (sites: route; units: chase via nearest site)
      if (s.sites[target.id] && !u.route.length && !u.leg) {
        u.plan.unshift({ to: target.id, op: u.task.op, target: target.id });
        u.task = null;
        startNextStep(pack, s, u);
      } else if (!s.sites[target.id]) u.task = null;
      continue;
    }
    const contested = Object.values(s.units).some((e) => !e.dead && e.side !== u.side && e.side !== 'npc' && dist(e.pos, tp) < 40 && e.task?.op && pack.ops?.[e.task.op]?.kind === 'defend');
    if (op.kind === 'attack') {
      const isSite = !!s.sites[target.id];
      if (isSite && (!target.owner || target.owner === u.side)) {
        // already neutral (or ours): nothing left to press here
        u.task = null;
        startNextStep(pack, s, u);
        continue;
      }
      const dmg = (op.power ?? 12) * (u.power ?? 1) * (u.strength / 100) * (target.fort ? 0.5 : 1);
      target.strength -= dmg;
      u.task.prog += 1;
      if (target.strength <= 0) {
        if (s.units[target.id]) {
          target.dead = true;
          ev(T('unitDown', '{target} tersingkir oleh {unit}.', { target: target.name, unit: u.name }), u.side === 'player' ? 'good' : 'bad', { at: target.id, sound: 'thud', burst: target.id });
        } else {
          const was = target.owner;
          target.owner = null;
          target.strength = 20;
          u.plan = u.plan.filter((q) => q.op !== u.task.op || q.target !== target.id); // no paying to press an empty place
          ev(T('siteDown', '{target} lepas dari {side}.', { target: target.name, side: sideName(pack, was) }), u.side === 'player' ? 'good' : 'bad', { at: target.id, sound: 'thud', burst: target.id, warn: was === 'player' });
        }
        u.task = null;
        startNextStep(pack, s, u);
      } else if (u.task.prog >= u.task.total) {
        u.task = null;
        startNextStep(pack, s, u);
      }
      continue;
    }
    const stillValid =
      (op.kind === 'capture' && !target.owner && target.kind !== 'slot') ||
      (op.kind === 'build' && !target.owner && target.kind === 'slot') ||
      (op.kind === 'partner' && target.owner === 'npc') ||
      (['defend', 'repair', 'collect'].includes(op.kind) && target.owner === u.side) ||
      op.kind === 'scout';
    if (!stillValid) {
      // someone else got there first — drop it and move on
      if (u.side === 'player') ev(`${u.name}: ${target.name} sudah berubah tangan, tugas dibatalkan.`, 'caution', { at: u.id });
      u.task = null;
      startNextStep(pack, s, u);
      continue;
    }
    if (contested && ['capture', 'partner', 'build'].includes(op.kind)) continue; // held while defended
    u.task.prog += 1;
    if (op.kind === 'defend') target.fort = 2;
    if (op.kind === 'repair' || op.kind === 'defend') target.strength = Math.min(target.maxStrength ?? 100, target.strength + (op.power ?? 6));
    if (op.kind === 'collect') s.res[u.side] += op.power ?? 8;
    if (op.kind === 'scout') u.scouting = 2;
    if (u.task.prog < u.task.total) continue;
    // completion
    const map = { unit: u.name, site: target.name, target: target.name };
    if (op.kind === 'capture' || op.kind === 'build') {
      const was = target.owner;
      target.owner = u.side;
      target.strength = op.kind === 'build' ? 45 : 50;
      if (op.kind === 'build' && op.becomes) Object.assign(target, op.becomes);
      ev(fill(op.done ?? '{unit} menguasai {site}.', map), u.side === 'player' ? 'good' : 'bad', { at: target.id, sound: u.side === 'player' ? 'up' : 'down', burst: target.id, warn: was === 'player', capture: u.side });
    } else if (op.kind === 'partner') {
      if (rand() < (op.chance ?? 0.7)) {
        target.owner = u.side;
        target.partneredBy = u.id;
        ev(fill(op.done ?? '{site} bergabung dengan {unit}.', map), u.side === 'player' ? 'good' : 'bad', { at: target.id, sound: 'lights', burst: target.id });
      } else ev(fill(op.fail ?? '{site} menolak tawaran {unit}.', map), 'caution', { at: target.id });
    } else if (op.done && u.side === 'player') ev(fill(op.done, map), 'info', { at: target.id });
    u.task = null;
    startNextStep(pack, s, u);
  }

  // skirmish: opposing units close together wear each other down
  const live = Object.values(s.units).filter((u) => !u.dead && u.side !== 'npc');
  for (const a of live)
    for (const b of live) {
      if (a.side === b.side || a.id > b.id) continue;
      if (dist(a.pos, b.pos) > 26) continue;
      a.strength -= 3 * (b.strength / 100);
      b.strength -= 3 * (a.strength / 100);
      a.clash = b.clash = s.t;
      [a, b].forEach((x) => {
        if (x.strength <= 0 && !x.dead) {
          x.dead = true;
          ev(T('unitDown', '{target} tersingkir.', { target: x.name, unit: '' }), x.side === 'player' ? 'bad' : 'good', { at: x.id, burst: x.id, sound: 'thud', warn: x.side === 'player' });
        }
      });
    }

  // sites hold their ground: a garrisoned site wears down hostile units next to it
  for (const x of Object.values(s.sites)) {
    if (!x.owner || x.owner === 'npc' || x.strength < 20) continue;
    for (const e of Object.values(s.units)) {
      if (e.dead || e.side === x.owner || e.side === 'npc') continue;
      if (dist(e.pos, x.pos) < (x.range ?? 45)) e.strength -= x.fort ? 2.4 : 1.2;
    }
  }
  // sites: income, fort decay, slow regen
  for (const x of Object.values(s.sites)) {
    if (x.owner === 'player' || x.owner === 'enemy') s.res[x.owner] += (x.yield ?? 0) / 4;
    if (x.fort) x.fort -= 1;
    if (x.owner && x.strength < (x.maxStrength ?? 100)) x.strength = Math.min(x.maxStrength ?? 100, x.strength + 0.4);
  }
  for (const u of Object.values(s.units)) if (u.scouting) u.scouting -= 1;

  return refresh(pack, s, { quiet, rand, cheap: opts.cheap });
}

function arrive(pack, s, u, ev) {
  if (u.plan[0]?.to === u.at) {
    const step = u.plan[0];
    if (step.op) {
      u.plan[0] = { op: step.op, target: step.target };
    } else u.plan.shift();
  }
  startNextStep(pack, s, u);
  if (!u.plan.length && !u.task && u.side === 'player' && !u.route.length) ev(`${u.name} tiba di ${s.sites[u.at]?.name ?? 'tujuan'}.`, 'info', { at: u.id, quietFeed: true });
}

function sideName(pack, side) {
  return pack.sides?.[side]?.label ?? side ?? 'siapa pun';
}

/** Enemy / NPC behaviours from the pack. Each decision becomes a visible intent. */
function behave(pack, s, u, rand) {
  const b = u.behaviour ?? { kind: u.side === 'npc' ? 'trade' : 'expand' };
  const sites = Object.values(s.sites);
  const pick = (cands, score) => cands.sort((a, c) => score(c) - score(a))[0];
  const opOf = (kind) => u.ops.find((id) => pack.ops?.[id]?.kind === kind);
  if (b.kind === 'trade') {
    const cands = sites.filter((x) => x.id !== u.at && (b.sites ? b.sites.includes(x.id) : x.owner !== 'enemy'));
    const t = cands[Math.floor(rand() * cands.length)];
    if (t) {
      u.plan = [{ to: t.id }];
      startNextStep(pack, s, u);
    }
    return;
  }
  if (b.kind === 'hold') {
    const d = opOf('defend');
    if (d && u.at) u.task = { op: d, target: u.at, prog: 0, total: 6 };
    return;
  }
  if (b.kind === 'patrol' && b.sites?.length) {
    const i = (b.sites.indexOf(u.at) + 1) % b.sites.length;
    u.plan = [{ to: b.sites[i] }];
    u.intent = { kind: 'move', target: b.sites[i] };
    startNextStep(pack, s, u);
    return;
  }
  if (b.kind === 'raid') {
    const atk = opOf('attack');
    const t = pick(
      sites.filter((x) => x.owner === 'player'),
      (x) => (x.value ?? 1) * 200 - dist(x.pos, u.pos)
    );
    if (t && atk) {
      u.plan = [{ to: t.id, op: atk, target: t.id }];
      u.intent = { kind: 'attack', target: t.id, op: atk };
      startNextStep(pack, s, u);
    }
    return;
  }
  // expand (default): take the most attractive site not ours
  const cap = opOf('capture');
  const partner = opOf('partner');
  const atk = opOf('attack');
  const t = pick(
    sites.filter((x) => x.owner !== u.side && x.kind !== 'slot' && (x.owner !== 'npc' || partner) && (!b.region || b.region.includes(x.region))),
    (x) => (x.value ?? 1) * 260 - dist(x.pos, u.pos) - (x.owner === 'player' ? x.strength * 2 : 0) + (x.owner ? 0 : 60)
  );
  if (!t) return;
  if (t.owner === 'player' && atk) {
    u.plan = [{ to: t.id, op: atk, target: t.id }, { op: cap, target: t.id }];
    u.intent = { kind: 'attack', target: t.id, op: atk };
  } else if (t.owner === 'npc' && partner) {
    u.plan = [{ to: t.id, op: partner, target: t.id }];
    u.intent = { kind: 'partner', target: t.id, op: partner };
  } else if (cap && !t.owner) {
    u.plan = [{ to: t.id, op: cap, target: t.id }];
    u.intent = { kind: 'capture', target: t.id, op: cap };
  }
  startNextStep(pack, s, u);
}

/** Model (doctrine): WHEN condition DO operation ON target-rule, every tick. */
function doctrine(pack, s, u, ev) {
  const r = u.doctrine;
  if (!r) return;
  const busy = u.task || u.route.length || u.leg || u.plan.length || u.airTo;
  const hostiles = Object.values(s.units).filter((e) => e.side === 'enemy' && !e.dead && visible(s, e));
  const near = hostiles.filter((e) => dist(e.pos, u.pos) < u.range * 1.8);
  let fire = false;
  if (r.when === 'idle') fire = !busy;
  else if (r.when === 'threat') fire = near.length > 0 && !(u.task && pack.ops?.[u.task.op]?.kind === 'attack');
  else if (r.when === 'weak') fire = u.strength < 40 && !u.retreating;
  else if (r.when === 'site_hit') fire = !busy && Object.values(s.sites).some((x) => x.owner === 'player' && x.strength < 45);
  if (!fire || s.t - (u.fired ?? -99) < 3) return;
  const kindOp = (k) => u.ops.find((id) => pack.ops?.[id]?.kind === k);
  const sites = Object.values(s.sites);
  const rank = (list) => {
    if (r.on === 'weakest') return list.sort((a, b) => a.strength - b.strength)[0];
    if (r.on === 'richest') return list.sort((a, b) => (b.value ?? 1) - (a.value ?? 1))[0];
    if (r.on === 'home') return list.filter((x) => x.owner === 'player').sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos))[0];
    return list.sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos))[0];
  };
  let step = null;
  if (r.do === 'retreat') {
    const home = rank(sites.filter((x) => x.owner === 'player'));
    if (home) step = [{ to: home.id }];
    u.retreating = true;
  } else if (r.do === 'attack') {
    const op = kindOp('attack');
    const t = r.when === 'threat' ? near.sort((a, b) => dist(a.pos, u.pos) - dist(b.pos, u.pos))[0] : rank(sites.filter((x) => x.owner === 'enemy'));
    if (op && t) step = s.units[t.id] ? null : [{ to: t.id, op, target: t.id }];
    if (op && t && s.units[t.id]) {
      u.task = { op, target: t.id, prog: 0, total: pack.ops[op].duration ?? 4 };
      step = [];
    }
  } else if (r.do === 'capture') {
    const op = kindOp('capture') ?? kindOp('partner');
    const t = rank(sites.filter((x) => x.owner !== 'player' && x.kind !== 'slot' && x.owner !== 'enemy'));
    if (op && t) step = [{ to: t.id, op, target: t.id }];
  } else if (r.do === 'defend') {
    const op = kindOp('defend');
    const t = rank(sites.filter((x) => x.owner === 'player').sort((a, b) => a.strength - b.strength));
    if (op && t) step = [{ to: t.id, op, target: t.id }];
  } else if (r.do === 'collect') {
    const op = kindOp('collect');
    const t = rank(sites.filter((x) => x.owner === 'player' && x.yield));
    if (op && t) step = [{ to: t.id, op, target: t.id }];
  }
  if (!step) return;
  u.fired = s.t;
  u.ruleFlash = s.t;
  if (step.length) {
    u.plan = step;
    u.task = null;
    u.route = [];
    startNextStep(pack, s, u);
  }
  ev(`Doktrin ${u.name}: ${pack.doctrine?.do?.find((d) => d.id === r.do)?.label?.toLowerCase() ?? r.do}.`, 'info', { at: u.id, rule: u.id, quietFeed: true });
}

/** Recompute derived state: visibility, control, links, objectives, end. */
function refresh(pack, s, { quiet, cheap } = {}) {
  s.fog = pack.fog !== false;
  s.night = nightOf(pack, s.t);
  const land = geographyOf(pack).land;
  s.views = !s.fog ? [] : cheap && s.views ? s.views : computeViews(pack, s);
  const vis = {};
  for (const e of Object.values(s.units)) {
    if (e.side === 'player' || e.dead) continue;
    // forest hides what is not close; drones are seen from further away
    const hidden = land.isForest(e.pos.x, e.pos.y) && e.mobility !== 'air';
    const by = s.views.find((q) => inView(q, e.pos.x, e.pos.y) && (!hidden || Math.hypot(q.x - e.pos.x, q.y - e.pos.y) < q.r * 0.5));
    if (by) {
      vis[e.id] = by.id;
      s.seen[e.id] = { x: e.pos.x, y: e.pos.y, t: s.t };
    }
  }
  if (!quiet && s.vis)
    for (const id of Object.keys(vis))
      if (!s.vis[id] && s.units[id]?.side === 'enemy' && s.t > 0) say(s, `Kontak baru: ${s.units[id].name}.`, 'caution', { at: id, contact: id, sound: 'tick', quietFeed: s.flags[`seen-${id}`] });
  for (const id of Object.keys(vis)) s.flags[`seen-${id}`] = true;
  s.vis = vis;
  const c = control(pack, s);
  s.control = c.regions;
  s.share = c.share;
  s.enemyShare = c.enemyShare;
  s.links = deriveLinks(pack, s);
  s.hist = [...s.hist.filter((h) => h.t < s.t), { t: s.t, share: c.share, enemy: c.enemyShare, res: s.res.player }];
  s.objectives = (pack.objectives ?? []).map((o) => evalObjective(pack, s, o));
  const lostAll = !Object.values(s.sites).some((x) => x.owner === 'player') && !Object.values(s.units).some((u) => u.side === 'player' && !u.dead);
  if (!quiet && !s.flags.critical && c.enemyShare > c.share * 1.6 && s.t > 4) {
    s.flags.critical = true;
    say(s, `${sideName(pack, 'enemy')} menguasai wilayah.`, 'bad', { stamp: 'CRITICAL', warn: true });
  }
  if (!quiet && s.flags.critical && !s.flags.comeback && c.share > c.enemyShare * 1.2) {
    s.flags.comeback = true;
    say(s, 'Papan berbalik ke pihakmu.', 'good', { stamp: 'COMEBACK' });
  }
  if (s.t >= s.duration) s.ended = 'time';
  if (lostAll) s.ended = 'lost';
  return s;
}

function evalObjective(pack, s, o) {
  if (o.kind === 'share') return { ...o, progress: clamp(s.share / o.value), done: s.share >= o.value };
  if (o.kind === 'hold') {
    const own = o.sites.filter((id) => s.sites[id]?.owner === 'player').length;
    return { ...o, progress: own / o.sites.length, done: own === o.sites.length, failed: false };
  }
  if (o.kind === 'regions') {
    const n = Object.values(s.control).filter((c) => c.owner === 'player').length;
    return { ...o, progress: clamp(n / o.value), done: n >= o.value };
  }
  if (o.kind === 'resource') return { ...o, progress: clamp(s.res.player / o.value), done: s.res.player >= o.value };
  if (o.kind === 'protect') {
    const lost = s.flags[`lost-${o.site}`] || s.sites[o.site]?.owner !== 'player';
    if (lost) s.flags[`lost-${o.site}`] = true;
    return { ...o, progress: lost ? 0 : 1, done: !lost, failed: lost };
  }
  return { ...o, progress: 0, done: false };
}

// ── Output (Confluence: spatial_interaction action_data) ──────────────────

export function summarizeSpatial(pack, s) {
  const own = Object.values(s.sites).filter((x) => x.owner === 'player').length;
  const lostUnits = Object.values(s.units).filter((u) => u.side === 'player' && u.dead).length;
  return {
    ended: s.ended,
    share: s.share,
    enemyShare: s.enemyShare,
    sites: own,
    regions: Object.values(s.control).filter((c) => c.owner === 'player').length,
    resource: s.res.player,
    lostUnits,
    objectives: (s.objectives ?? []).map((o) => ({ id: o.id, label: o.label, done: !!o.done })),
    shareStart: s.hist[0]?.share ?? s.share,
    lead: Math.round((s.share - s.enemyShare) * 100),
    done: (s.objectives ?? []).filter((o) => o.done).map((o) => o.id),
  };
}

export function outputOfSpatial(pack, s) {
  const instructions = s.log.filter((l) => l.kind === 'instruction').map(({ kind, ...r }) => r);
  const plans = s.log.filter((l) => l.kind === 'plan').map(({ kind, ...r }) => r);
  const deployments = s.log.filter((l) => l.kind === 'deployment').map(({ kind, ...r }) => r);
  const models = s.log.filter((l) => l.kind === 'model').map(({ kind, ...r }) => r);
  return {
    module_type: 'spatial_interaction',
    feature_type: 'spatial',
    action_data: { instructions, plans, deployments, models, confirmed: true },
    summary: summarizeSpatial(pack, s),
    captured_at: new Date().toISOString(),
  };
}
