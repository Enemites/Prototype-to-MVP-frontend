// PLATFORM · Flow — what could be done right here.
//
// A stuck station is only a problem until you see a way out of it. For the
// station under the finger this tries every single change the board allows
// (swap it, double it, skip it, put it on another pipe, connect it), runs each
// one, and keeps the few that get more through. Nothing is ranked as "best":
// they are listed by price, with what each would deliver.

import * as E from './engine';

const carries = (e) => e.type !== 'dependency';

/** What arrives where it is needed (a full shop does not make up for an empty one). */
export function served(g, a) {
  const outs = g.nodes.filter((n) => n.type === 'output' && n.need != null);
  return outs.length ? outs.reduce((x, n) => x + Math.min(a.st[n.id].got, Number(n.need)), 0) : a.totals.delivered;
}

/** Take `id` out and let `make` put something else on the pipes that touched it. */
function swap(m, g, id, inId, base) {
  const ins = g.edges.filter((e) => e.to === id && carries(e));
  const outs = g.edges.filter((e) => e.from === id && carries(e));
  const kept = base.edges.filter((e) => e.from !== id && e.to !== id);
  let next = { nodes: base.nodes.filter((n) => n.id !== id), edges: kept };
  for (const e of ins) {
    const r = E.connect(m, next, e.from, inId, e.type);
    if (r.error) return null;
    next = r.g;
  }
  for (const e of outs) {
    const r = E.connect(m, next, inId, e.to, e.type);
    if (r.error) return null;
    next = r.g;
  }
  return next;
}

export function fixesFor(m, g, id) {
  const n = g.nodes.find((x) => x.id === id);
  if (!n) return [];
  const now = E.analyze(g);
  const ev0 = E.evaluate(m, g, now, true);
  const ok0 = new Set(ev0.checks.filter((c) => c.ok).map((c) => c.id));
  const used = new Set(g.edges.filter(carries).flatMap((e) => [e.from, e.to]));
  const name = (x) => g.nodes.find((k) => k.id === x)?.label ?? x;
  const ins = g.edges.filter((e) => e.to === id && carries(e));
  const outs = g.edges.filter((e) => e.from === id && carries(e));
  const out = [];
  const add = (label, g2, op, cost = 0, direct = 0) => g2 && out.push({ label, g: g2, op, cost: cost ?? 0, direct });

  if (n.type !== 'source' && n.type !== 'output' && used.has(id)) {
    if (!n.locked) {
      for (const p of m.parts) {
        const r = E.addNode(m, g, p);
        if (r.error || p.type === 'decision') continue;
        add(`Ganti dengan ${p.label}`, swap(m, g, id, r.node.id, r.g), { op: 'replace', node: id, with: p.id }, p.cost);
        // a second one beside it, on the same pipes
        let twin = r.g;
        for (const e of ins) twin = twin && (E.connect(m, twin, e.from, r.node.id, e.type).g ?? null);
        for (const e of outs) twin = twin && (E.connect(m, twin, r.node.id, e.to, e.type).g ?? null);
        add(`Tambah ${p.label} di sampingnya`, twin, { op: 'add_node', part: p.id, beside: id }, p.cost);
      }
      for (const x of g.nodes) if (!used.has(x.id) && x.id !== id && x.type === 'process') add(`Lewat ${x.label} saja`, swap(m, g, id, x.id, g), { op: 'replace', node: id, with: x.id });
      add('Lepas dari alur', E.removeNode(g, id).g, { op: 'remove', node: id });
    }
  }
  // it waits for a station that is not running: feed that one too
  for (const d of g.edges.filter((e) => e.to === id && !carries(e) && !used.has(e.from))) {
    for (const e of ins) {
      add(`Jalankan ${name(d.from)} lebih dulu`, E.moveNode(g, d.from, e.id).g, { op: 'reorder', node: d.from, on: e.id }, 0, 1);
      const fed = E.connect(m, g, e.from, d.from).g;
      add(`Jalankan ${name(d.from)} bersamaan`, fed && (E.connect(m, fed, d.from, id).g ?? null), { op: 'connect', from: e.from, to: d.from }, 0, 1);
    }
  }
  if (!used.has(id) && !n.locked) for (const e of g.edges.filter(carries)) add(`Taruh di antara ${name(e.from)} dan ${name(e.to)}`, E.moveNode(g, id, e.id).g, { op: 'reorder', node: id, on: e.id });
  if (n.type === 'output') for (const x of g.nodes) if (x.id !== id && x.type !== 'source') add(`Sambungkan dari ${x.label}`, E.connect(m, g, x.id, id).g, { op: 'connect', from: x.id, to: id });

  const worth = (f) => f.direct * 1000 + f.sent + (f.solved < 0 ? 12 : 5) * f.solved;
  const seen = new Set();
  return out
    .map((f) => {
      const a = E.analyze(f.g);
      const ev = E.evaluate(m, f.g, a, true);
      return { ...f, sent: served(f.g, a), was: served(g, now), solved: ev.checks.filter((c) => c.ok).length - ev0.checks.filter((c) => c.ok).length, clears: (now.issues[id]?.length ?? 0) > (a.issues[id]?.length ?? 0), broke: ev.checks.some((c) => c.group !== 'goal' && !c.ok && ok0.has(c.id)) };
    })
    .filter((f) => !f.broke && (f.sent > f.was + 0.05 || (f.sent > f.was - 0.05 && (f.solved > 0 || f.clears))))
    .sort((p, q) => worth(q) - worth(p) || p.cost - q.cost)
    .filter((f) => !seen.has(f.label) && seen.add(f.label))
    .slice(0, 3)
    .sort((p, q) => p.cost - q.cost);
}

/** Where one change would help most right now, or null when nothing would. */
export function nextSpot(m, g) {
  let best = null;
  let gain = 0.05;
  for (const n of g.nodes)
    for (const f of fixesFor(m, g, n.id)) {
      const v = f.sent - f.was + f.solved * 6 + (f.clears ? 3 : 0);
      if (v > gain) [best, gain] = [n.id, v];
    }
  return best;
}
