// PLATFORM · spatial tactics layer (100% domain-agnostic).
//
// Translates any dynamic content pack + live state into low-cognitive-load
// decision primitives:
//   - ARCHETYPE / archetypeOf: universal 4-color/icon grammar across domains
//   - smartDispatchFor: target-first — picks best reachable unit per action
//   - targetsForUnit: unit-first — highlights every valid target for a unit
//   - triageHotspots: attention-budget cap (≤1 threat, ≤2 opportunities)
//   - doctrinePresets: 1-click automation rules matched to a unit's ops

import { opsFor, previewRoute } from './engine';

export const ARCHETYPE = {
  expand: { id: 'expand', label: 'Kuasai', color: '#8fb3ff', accent: '#62ffb6', bg: 'rgba(143,179,255,0.16)', icon: 'claim' },
  pressure: { id: 'pressure', label: 'Tekan', color: '#ff6a3d', accent: '#ff8a5c', bg: 'rgba(255,106,61,0.16)', icon: 'strike' },
  protect: { id: 'protect', label: 'Jaga', color: '#62ffb6', accent: '#62ffb6', bg: 'rgba(98,255,182,0.15)', icon: 'fortify' },
  support: { id: 'support', label: 'Dukung', color: '#ffc24b', accent: '#ffd27d', bg: 'rgba(255,194,75,0.15)', icon: 'recon' },
};

const KIND_TO_ARCHETYPE = {
  capture: ARCHETYPE.expand,
  partner: ARCHETYPE.expand,
  build: ARCHETYPE.expand,
  attack: ARCHETYPE.pressure,
  defend: ARCHETYPE.protect,
  repair: ARCHETYPE.protect,
  collect: ARCHETYPE.support,
  scout: ARCHETYPE.support,
};

export function archetypeOf(kind) {
  return KIND_TO_ARCHETYPE[kind] ?? ARCHETYPE.support;
}

export function isUnitBusy(u) {
  return Boolean(u.dead || u.leg || u.airTo || u.task || (u.route?.length ?? 0) > 0);
}

/** Set of site IDs directly referenced in pack objectives (protect / hold). */
export function objectiveSiteIds(pack) {
  const ids = new Set();
  for (const o of pack?.objectives ?? []) {
    if (o.kind === 'protect' && o.site) ids.add(o.site);
    if (o.kind === 'hold' && Array.isArray(o.sites)) for (const id of o.sites) ids.add(id);
  }
  return ids;
}

function compareUnitCandidates(a, b, preferredUnitId) {
  const aPref = preferredUnitId && a.unit.id === preferredUnitId ? 1 : 0;
  const bPref = preferredUnitId && b.unit.id === preferredUnitId ? 1 : 0;
  if (aPref !== bPref) return bPref - aPref;
  const aIdle = isUnitBusy(a.unit) ? 0 : 1;
  const bIdle = isUnitBusy(b.unit) ? 0 : 1;
  if (aIdle !== bIdle) return bIdle - aIdle;
  if (a.eta !== b.eta) return a.eta - b.eta;
  return (b.unit.strength ?? 0) - (a.unit.strength ?? 0);
}

function strategicWeight(rec, { ownSite, urgent }) {
  const kind = rec.op.kind;
  const arch = rec.archetype.id;
  if (ownSite && urgent) {
    if (kind === 'defend') return 60;
    if (kind === 'repair') return 55;
    if (arch === 'pressure') return 45;
  }
  if (ownSite) {
    if (arch === 'protect') return 42;
    if (arch === 'support') return 30;
  } else {
    if (arch === 'expand') return 50;
    if (arch === 'pressure') return 44;
    if (arch === 'support') return 20;
  }
  return 10;
}

/**
 * Target-first smart dispatch: given any site or visible enemy unit, finds
 * the best player unit for each valid operation (preferring preferredUnitId,
 * idle units, shortest ETA, and highest strength).
 */
export function smartDispatchFor(pack, s, targetId, { preferredUnitId = null, threatened = false } = {}) {
  const site = s.sites[targetId];
  const enemyUnit = !site ? s.units[targetId] : null;
  const target = site ?? enemyUnit;
  if (!target) {
    return { target: null, isSite: false, toSite: null, recommendations: [], moveFallback: null, deployOptions: [] };
  }
  const toSite = site ? targetId : (enemyUnit?.at ?? enemyUnit?.leg?.to ?? null);
  const playerUnits = Object.values(s.units).filter((u) => u.side === 'player' && !u.dead);

  const byOp = new Map();
  let moveFallback = null;

  for (const u of playerUnits) {
    const atTarget = Boolean(toSite && u.at === toSite && !u.leg && !u.airTo);
    const preview = toSite ? previewRoute(pack, s, u.id, toSite) : null;
    const reachable = u.mobility === 'air' || atTarget || Boolean(preview);
    const eta = atTarget ? 0 : (preview?.ticks ?? null);

    if (toSite && reachable && !atTarget) {
      const mCand = { unit: u, eta: eta ?? 1, preview, toSite, redirect: isUnitBusy(u) };
      if (!moveFallback || compareUnitCandidates(mCand, moveFallback, preferredUnitId) < 0) moveFallback = mCand;
    }

    if (!reachable && u.mobility !== 'air') continue;

    const ops = opsFor(pack, s, u.id, targetId);
    for (const op of ops) {
      const cand = {
        op,
        unit: u,
        eta: eta ?? 0,
        preview,
        toSite,
        targetId,
        redirect: isUnitBusy(u),
      };
      if (!byOp.has(op.id)) byOp.set(op.id, []);
      byOp.get(op.id).push(cand);
    }
  }

  const ownSite = Boolean(site && site.owner === 'player');
  const urgent = Boolean(threatened || (ownSite && (site.strength ?? 100) < 45));

  const entries = [];
  for (const list of byOp.values()) {
    list.sort((a, b) => compareUnitCandidates(a, b, preferredUnitId));
    const best = list[0];
    entries.push({
      ...best,
      archetype: archetypeOf(best.op.kind),
      altUnits: list.map((c) => ({ unit: c.unit, eta: c.eta, preview: c.preview, redirect: c.redirect })),
    });
  }

  entries.sort((a, b) => {
    const aAff = a.op.afford ? 1 : 0;
    const bAff = b.op.afford ? 1 : 0;
    if (aAff !== bAff) return bAff - aAff;
    const aW = strategicWeight(a, { ownSite, urgent }) + (a.op.default ? 6 : 0);
    const bW = strategicWeight(b, { ownSite, urgent }) + (b.op.default ? 6 : 0);
    if (aW !== bW) return bW - aW;
    const aGain = a.op.forecast?.share ?? 0;
    const bGain = b.op.forecast?.share ?? 0;
    if (Math.abs(aGain - bGain) > 0.001) return bGain - aGain;
    return a.eta - b.eta;
  });

  const deployOptions = ownSite
    ? (s.pool ?? [])
        .filter((p) => !p.used)
        .map((pool) => ({ pool, afford: s.res.player >= (pool.cost ?? 0) }))
    : [];

  return {
    target,
    isSite: Boolean(site),
    toSite,
    recommendations: entries.slice(0, 3),
    moveFallback,
    deployOptions,
  };
}

/**
 * Unit-first aim helper: evaluates every site and visible enemy unit that
 * `unitId` can reach and act upon.
 */
export function targetsForUnit(pack, s, unitId, visibleUnitFn = () => true) {
  const u = s.units[unitId];
  if (!u || u.side !== 'player' || u.dead) return {};
  const out = {};
  const candidates = [
    ...Object.values(s.sites).map((x) => ({ tgt: x, isSite: true, toSite: x.id })),
    ...Object.values(s.units)
      .filter((e) => e.side === 'enemy' && visibleUnitFn(e))
      .map((e) => ({ tgt: e, isSite: false, toSite: e.at ?? e.leg?.to ?? null })),
  ];

  for (const { tgt, isSite, toSite } of candidates) {
    const ops = opsFor(pack, s, unitId, tgt.id);
    if (!ops.length) continue;
    const atTarget = Boolean(toSite && u.at === toSite && !u.leg && !u.airTo);
    const preview = toSite ? previewRoute(pack, s, unitId, toSite) : null;
    if (u.mobility !== 'air' && !atTarget && !preview) continue;
    const affordableOps = ops.filter((o) => o.afford);
    const bestOp = affordableOps[0] ?? ops[0];
    out[tgt.id] = {
      id: tgt.id,
      kind: isSite ? 'site' : 'unit',
      toSite,
      ops,
      affordableOps,
      bestOp,
      archetype: archetypeOf(bestOp.kind),
      eta: atTarget ? 0 : (preview?.ticks ?? 0),
      preview,
      afford: bestOp.afford,
      gain: bestOp.forecast?.share ?? 0,
    };
  }
  return out;
}

const GAIN_KINDS = ['capture', 'partner', 'build', 'attack'];

/**
 * Attention-budget salience triage: returns at most 1 urgent threat and at
 * most 2 top opportunities (total ≤ 3 beacons) so the map stays calm even on
 * large dynamic boards.
 */
export function triageHotspots(pack, world, intents = []) {
  // money and places already promised to a unit on its way are taken
  const mine = Object.values(world.units).filter((u) => u.side === 'player' && !u.dead);
  const s = { ...world, res: { ...world.res, player: freeRes(pack, world) } };
  const taken = new Set(mine.flatMap((u) => [u.task?.target, ...(u.plan ?? []).map((p) => p.target)]).filter(Boolean));
  const objIds = objectiveSiteIds(pack);
  const reach = (u, siteId) => {
    if (u.at === siteId && !u.leg && !u.airTo) return 0;
    return previewRoute(pack, s, u.id, siteId)?.ticks ?? null;
  };

  // 1 · Threat (≤ 1): player site targeted by rival, weak protect objective, or critically weak site
  const intentBySite = new Map();
  for (const e of intents) {
    const tid = e.intent?.target;
    if (tid && s.sites[tid]?.owner === 'player' && !intentBySite.has(tid)) {
      intentBySite.set(tid, e);
    }
  }

  const threatCands = [];
  for (const site of Object.values(s.sites)) {
    if (site.owner !== 'player') continue;
    const enemy = intentBySite.get(site.id) ?? null;
    const isObj = objIds.has(site.id);
    const str = site.strength ?? 100;
    const low = (isObj && str < 45) || str < 35;
    if (!enemy && !low) continue;
    const enemyEta = enemy ? reach(enemy, site.id) : null;
    const score =
      (isObj ? 1000 : 0) +
      (enemy ? 500 : 0) +
      (site.value ?? 1) * 40 +
      (100 - str) * 2;
    threatCands.push({ site, enemy, enemyEta, isObj, score });
  }
  threatCands.sort((a, b) => b.score - a.score);

  let threat = null;
  if (threatCands.length > 0) {
    const top = threatCands[0];
    const dispatch = smartDispatchFor(pack, s, top.site.id, { threatened: true });
    threat = {
      key: `threat:${top.site.id}:${top.enemy?.id ?? 'low'}`,
      kind: 'threat',
      site: top.site,
      enemy: top.enemy,
      enemyEta: top.enemyEta,
      isObj: top.isObj,
      label: top.enemy ? 'Diincar!' : 'Kritis!',
      archetype: ARCHETYPE.protect,
      dispatch,
      unit: dispatch.recommendations[0]?.unit ?? null,
      op: dispatch.recommendations[0]?.op ?? null,
      eta: dispatch.recommendations[0]?.eta ?? null,
    };
  }

  // 2 · Opportunities (≤ 2): only shown when there is at least one idle player unit
  const idleUnits = Object.values(s.units).filter((u) => u.side === 'player' && !isUnitBusy(u));
  const opportunities = [];

  if (idleUnits.length > 0) {
    const siteBest = new Map();
    for (const u of idleUnits) {
      for (const site of Object.values(s.sites)) {
        if (site.owner === 'player') continue;
        if (taken.has(site.id) || (threat && site.id === threat.site.id)) continue;
        const op = opsFor(pack, s, u.id, site.id).find((o) => o.afford && GAIN_KINDS.includes(o.kind));
        if (!op) continue;
        const eta = reach(u, site.id);
        if (eta == null) continue;
        const isObj = objIds.has(site.id);
        const objBoost = isObj ? 2.2 : 1;
        const valBoost = (site.value ?? 1) >= 2 ? 1.35 : 1;
        const gain = op.forecast?.share ?? 0;
        const baseGain = gain > 0 ? gain : 0.008 * (site.value ?? 1);
        const score = (baseGain * objBoost * valBoost) / (eta + (op.duration ?? 6) + 4);
        const prev = siteBest.get(site.id);
        if (!prev || score > prev.score) {
          siteBest.set(site.id, {
            key: `opp:${u.id}:${site.id}`,
            kind: 'opportunity',
            site,
            unit: u,
            op,
            eta,
            gain,
            isObj,
            score,
            label: gain >= 0.01 ? `+${Math.round(gain * 100)}%` : op.label,
            archetype: archetypeOf(op.kind),
          });
        }
      }
    }
    const ranked = [...siteBest.values()].sort((a, b) => b.score - a.score);
    for (const item of ranked.slice(0, 2)) opportunities.push(item);
  }

  return {
    threat,
    opportunities,
    all: [...(threat ? [threat] : []), ...opportunities],
  };
}

/** Resources not yet promised to an order under way. */
export function freeRes(pack, s) {
  const due = Object.values(s.units).filter((u) => u.side === 'player' && !u.dead).flatMap((u) => u.plan ?? []);
  return s.res.player - due.reduce((n, p) => n + (pack.ops?.[p.op]?.cost ?? 0), 0);
}

const HOLD_KINDS = ['defend', 'repair'];

/**
 * What the player could order right now, ready to tap (≤ 3): answer the threat,
 * take the best places, bring in a reserve, or put an idle unit to work at home.
 */
export function ordersNow(pack, world, hotspots) {
  const s = { ...world, res: { ...world.res, player: freeRes(pack, world) } };
  const out = [];
  const t = hotspots.threat;
  if (t) {
    const cands = [];
    for (const u of Object.values(s.units)) {
      if (u.side !== 'player' || u.dead || u.task?.target === t.site.id || u.plan?.[0]?.target === t.site.id) continue;
      const op = opsFor(pack, s, u.id, t.site.id).find((o) => o.afford && HOLD_KINDS.includes(o.kind));
      const eta = op && (u.at === t.site.id && !u.leg && !u.airTo ? 0 : previewRoute(pack, s, u.id, t.site.id)?.ticks);
      if (op && eta != null) cands.push({ unit: u, op, eta, busy: isUnitBusy(u) });
    }
    cands.sort((a, b) => a.busy - b.busy || a.eta - b.eta);
    if (cands[0]) out.push({ ...cands[0], key: t.key, kind: 'threat', site: t.site, gain: 0 });
  }
  for (const o of hotspots.opportunities) out.push(o);
  const home = Object.values(s.sites).filter((x) => x.owner === 'player');
  const pool = (s.pool ?? []).find((p) => !p.used && s.res.player >= (p.cost ?? 0));
  const base = pool && (home.find((x) => x.entry || x.supplier) ?? home[0]);
  if (base) out.push({ key: `pool:${pool.id}`, kind: 'reserve', pool, site: base, gain: 0 });
  if (out.length < 3) {
    for (const u of Object.values(s.units)) {
      if (u.side !== 'player' || u.dead || isUnitBusy(u) || out.some((o) => o.unit?.id === u.id)) continue;
      const best = home
        .map((site) => ({ site, op: opsFor(pack, s, u.id, site.id).find((o) => o.afford && (o.kind === 'collect' || HOLD_KINDS.includes(o.kind))) }))
        .filter((x) => x.op && (x.op.kind === 'collect' || (x.site.strength ?? 100) < 90))
        .sort((a, b) => (a.site.strength ?? 100) - (b.site.strength ?? 100))[0];
      const eta = best && (u.at === best.site.id ? 0 : previewRoute(pack, s, u.id, best.site.id)?.ticks);
      if (best && eta != null) out.push({ key: `home:${u.id}`, kind: 'home', unit: u, op: best.op, site: best.site, eta, gain: 0 });
    }
  }
  return out.slice(0, 3);
}

/**
 * 1-click automation presets matched purely against the unit's actual op kinds
 * and the pack's doctrine vocabulary.
 */
export function doctrinePresets(pack, unit) {
  const d = pack?.doctrine;
  if (!d || !unit) return [];
  const hasWhen = (id) => (d.when ?? []).some((x) => x.id === id);
  const hasDo = (id) => (d.do ?? []).some((x) => x.id === id);
  const hasOn = (id) => (d.on ?? []).some((x) => x.id === id);
  const opKinds = new Set((unit.ops ?? []).map((id) => pack.ops?.[id]?.kind).filter(Boolean));
  const doLabel = (id, fallback) => d.do?.find((x) => x.id === id)?.label ?? fallback;

  const candidates = [];
  if (hasWhen('idle') && hasDo('capture') && hasOn('nearest') && (opKinds.has('capture') || opKinds.has('partner'))) {
    candidates.push({
      id: 'auto-expand',
      label: `Auto ${doLabel('capture', 'ekspansi').toLowerCase()}`,
      sub: 'Saat menganggur → titik terdekat',
      rule: { when: 'idle', do: 'capture', on: 'nearest' },
    });
  }
  if (hasWhen('site_hit') && hasDo('defend') && hasOn('weakest') && opKinds.has('defend')) {
    candidates.push({
      id: 'auto-guard',
      label: `Jaga otomatis`,
      sub: 'Saat titik lemah → perkuat terlemah',
      rule: { when: 'site_hit', do: 'defend', on: 'weakest' },
    });
  }
  if (hasWhen('threat') && hasDo('attack') && hasOn('nearest') && opKinds.has('attack')) {
    candidates.push({
      id: 'auto-intercept',
      label: `Cegat ancaman`,
      sub: 'Saat lawan mendekat → tekan terdekat',
      rule: { when: 'threat', do: 'attack', on: 'nearest' },
    });
  }
  if (hasWhen('idle') && hasDo('collect') && hasOn('richest') && opKinds.has('collect')) {
    candidates.push({
      id: 'auto-collect',
      label: `Panen otomatis`,
      sub: 'Saat menganggur → titik paling bernilai',
      rule: { when: 'idle', do: 'collect', on: 'richest' },
    });
  }
  return candidates.slice(0, 3);
}
