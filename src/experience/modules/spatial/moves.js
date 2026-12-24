// PLATFORM · Spatial: what a team can do, reduced to one sentence.
//
//   "Send a team to a place and the place becomes yours."
//
// The operation follows from the place (empty → take, local → partner, rival →
// press then take, yours and in danger → guard), so the player only ever
// chooses who goes where. Pure functions over the engine's state.

import { control, previewRoute } from './engine';

const KIND = { free: 'capture', npc: 'partner', slot: 'build', enemy: 'attack', own: 'defend' };
export const relOf = (x) => (x.owner === 'player' ? 'own' : x.owner === 'npc' ? 'npc' : x.owner === 'enemy' ? 'enemy' : x.kind === 'slot' ? 'slot' : 'free');

export const isBusy = (u) => Boolean(u.task || u.leg || u.route?.length || u.plan?.length || u.airTo);
export const myTeams = (s) => Object.values(s.units).filter((u) => u.side === 'player' && !u.dead);
/** Where a moving or working unit will end up. */
export const headingFor = (u) => u.airTo ?? u.route?.[u.route.length - 1]?.to ?? u.leg?.to ?? (u.task ? u.task.target : null);

const opOf = (pack, u, kind) => u.ops.find((id) => pack.ops?.[id]?.kind === kind);
const anyOp = (pack, kind) => Object.keys(pack.ops ?? {}).find((id) => pack.ops[id].kind === kind);

/** My sites a rival is heading for, or that are nearly lost. */
export function dangers(s) {
  const out = {};
  for (const u of Object.values(s.units)) {
    if (u.side !== 'enemy' || u.dead || !u.intent) continue;
    const to = u.task?.target ?? headingFor(u);
    if (to && s.sites[to]?.owner === 'player') out[to] = u.id;
  }
  return out;
}

const shareIf = (pack, s, id, owner) => control(pack, { ...s, sites: { ...s.sites, [id]: { ...s.sites[id], owner, strength: 50 } } }).share;

/** Everything about sending this team there, or { block } with who could. */
export function moveTo(pack, s, u, id) {
  const x = s.sites[id];
  if (!x || !u) return null;
  const rel = relOf(x);
  const kind = KIND[rel];
  const op = opOf(pack, u, kind);
  if (!op) {
    const able = myTeams(s).find((q) => opOf(pack, q, kind));
    return { site: id, rel, block: able ? `Butuh ${able.name}` : 'Belum bisa' };
  }
  const mate = rel !== 'own' && myTeams(s).find((q) => q.id !== u.id && isBusy(q) && (q.task?.target ?? headingFor(q)) === id);
  if (mate) return { site: id, rel, block: `${mate.name} sudah ke sana` };
  const here = u.at === id && !u.leg && !u.airTo;
  const way = here ? { ticks: 0, segments: [] } : previewRoute(pack, s, u.id, id);
  if (!way) return { site: id, rel, block: 'Tidak ada jalan ke sana' };
  const o = pack.ops[op];
  const steps = [];
  let cost = 0;
  let work = 0;
  if (rel === 'enemy') {
    const hit = Math.max(1, (o.power ?? 12) * (u.power ?? 1) * Math.max(0.4, u.strength / 100) - 0.6);
    const need = Math.ceil((x.strength + 2) / hit);
    const turns = Math.min(4, Math.ceil(need / (o.duration ?? 4)));
    for (let n = 0; n <= turns; n++) steps.push({ op, target: id }); // one spare: dropped unpaid once the place gives way
    cost += (o.cost ?? 0) * turns;
    work += need;
    const take = opOf(pack, u, 'capture') ?? anyOp(pack, 'capture');
    if (take) {
      steps.push({ op: take, target: id });
      cost += pack.ops[take].cost ?? 0;
      work += pack.ops[take].duration ?? 4;
    }
  } else {
    steps.push({ op, target: id });
    cost = o.cost ?? 0;
    work = o.duration ?? 4;
  }
  steps[0] = { ...steps[0], to: id };
  const gain = rel === 'own' ? 0 : shareIf(pack, s, id, 'player') - s.share;
  const stake = rel === 'own' ? s.share - shareIf(pack, s, id, 'enemy') : 0;
  return { site: id, rel, op: { id: op, ...o }, steps, cost, way, ticks: way.ticks + work, gain, stake, afford: s.res.player >= cost };
}

/** The few places worth showing for this team, best first. */
export function movesFor(pack, s, u, most = 4) {
  const taken = new Set(myTeams(s).filter((q) => q.id !== u.id && isBusy(q)).map((q) => q.task?.target ?? headingFor(q)));
  const risk = dangers(s);
  const list = [];
  for (const x of Object.values(s.sites)) {
    if (taken.has(x.id) || (x.owner === 'player' && !risk[x.id])) continue;
    const m = moveTo(pack, s, u, x.id);
    if (!m || m.block || !m.afford) continue;
    if (m.rel !== 'own' && m.gain < 0.01) continue;
    list.push({ ...m, by: risk[x.id], worth: (m.gain + m.stake * 0.9) / (m.ticks + 9) });
  }
  return list.sort((a, b) => b.worth - a.worth).slice(0, most);
}
