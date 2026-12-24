// PLATFORM · Voting (Ruang Sidang) — pure model.
//
// shared options → actor votes → aggregation rule → collective decision.
// Normalises a Lab pack / arena payload, projects the tally from what every
// actor has *said* (lean + sway), and counts what they actually *do* (vote)
// once the box is opened. No rendering here.

export const payloadOf = (raw) => raw?.payload?.data ?? raw?.payload ?? raw ?? {};

const BALLOTS = new Set(['single', 'ranked', 'weighted', 'veto', 'approval']);
export const RULE_OF = { single: 'majority', veto: 'majority', ranked: 'ranked', weighted: 'weighted', approval: 'approval' };
export const USER = 'user';

const initialsOf = (n) => (n ? n.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2) || null : null);
const arr = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]);

function tieOf(t) {
  if (!t) return { rule: 'chair' };
  if (typeof t === 'string') return { rule: t };
  return { rule: t.rule ?? 'chair', option_id: t.option_id ?? null, label: t.label ?? null };
}

function quorumOf(q, n) {
  if (q == null) return { need: 0, label: null };
  if (typeof q === 'number') return { need: q <= 1 ? Math.ceil(q * n) : Math.round(q), label: null };
  if (q.ratio != null) return { need: Math.ceil(q.ratio * n), label: q.label ?? null };
  return { need: Number(q.min ?? q.count ?? 0), label: q.label ?? null };
}

export function normalize(raw) {
  const p = payloadOf(raw);
  const ballot = BALLOTS.has(p.ballot_type) ? p.ballot_type : 'single';
  const options = (p.options ?? []).map((o, i) => ({
    id: String(o.id ?? o.option_id ?? `opsi_${i + 1}`),
    index: i,
    kicker: o.kicker ?? `Opsi ${String.fromCharCode(65 + i)}`,
    label: o.label ?? o.title ?? `Opsi ${String.fromCharCode(65 + i)}`,
    description: o.description ?? '',
    glyph: o.glyph ?? null,
    status_quo: !!o.status_quo,
  }));
  const ids = new Set(options.map((o) => o.id));
  const okId = (x) => (x != null && ids.has(String(x)) ? String(x) : null);
  const weighting = p.weighting && typeof p.weighting === 'object' ? p.weighting : {};

  // discussion_state: arguments said before the vote (attached to actors)
  const ds = p.discussion_state;
  const args = Array.isArray(ds) ? ds : Array.isArray(ds?.arguments) ? ds.arguments : [];

  const user = p.user ?? {};
  const actors = (p.actors ?? []).map((a, i) => {
    const id = String(a.id ?? a.actor_id ?? `aktor_${i + 1}`);
    const lean = arr(a.lean).map(okId).filter(Boolean);
    const sway = {};
    for (const [k, v] of Object.entries(a.sway ?? {})) if (okId(k) && okId(v)) sway[k] = String(v);
    return {
      id,
      index: i,
      name: a.name ?? `Aktor ${i + 1}`,
      role: a.role ?? '',
      initials: (a.initials ?? initialsOf(a.name) ?? `A${i + 1}`).slice(0, 2).toUpperCase(),
      glyph: a.glyph ?? null,
      weight: Number(weighting[id] ?? a.weight ?? 1) || 1,
      present: a.present !== false,
      lean, // what the actor has said publicly (single id, ranking, or approval set)
      certainty: Math.max(0, Math.min(1, Number(a.certainty ?? 0.6))),
      hidden: !!a.hidden, // keeps its lean to itself
      vote: a.vote != null ? arr(a.vote).map(okId).filter(Boolean) : null, // what it will actually do
      veto: okId(a.veto),
      sway, // { if the chair backs X : I back Y }
      stance: a.stance ?? null,
      args: args.filter((g) => String(g.actor_id) === id).map((g) => ({ text: g.text ?? g.argument ?? '', option_id: okId(g.option_id) })),
    };
  });
  const voters = actors.filter((a) => a.present).length + 1;
  return {
    title: p.title ?? null,
    prompt: p.prompt ?? null,
    ballot,
    rule: RULE_OF[ballot],
    options,
    actors,
    user: {
      id: String(user.id ?? USER),
      name: user.name ?? 'Kamu',
      role: user.role ?? 'Ketua sidang',
      weight: Number(weighting[user.id ?? USER] ?? user.weight ?? 1) || 1,
      max_approvals: user.max_approvals ?? null,
    },
    quorum: quorumOf(p.quorum, actors.length + 1),
    tie: tieOf(p.tie_breaker),
    challenge: !!(p.challenge_allowed ?? p.rules?.challenge_allowed),
    rankDepth: Math.min(options.length, Number(p.rank_depth ?? options.length)),
    voters,
  };
}

/* ── what each actor does ─────────────────────────────────────────── */

/** Apply sway: if the chair backs X, the actor moves its first choice to sway[X]. */
function swayed(a, list, userTop) {
  const to = userTop ? a.sway[userTop] : null;
  if (!to) return list;
  return [to, ...list.filter((x) => x !== to)];
}

/** Projected ballot (from what the actor said) or actual ballot (what it does). */
export function ballotOf(m, a, userBallot, actual) {
  const userTop = userBallot?.picks?.[0] ?? null;
  const base = actual && a.vote ? a.vote : a.lean;
  const picks = swayed(a, base, userTop);
  return { picks, veto: a.veto };
}

/** Score table { option_id: number } under the rule, with vetoed options removed. */
export function tally(m, ballots) {
  const score = Object.fromEntries(m.options.map((o) => [o.id, 0]));
  const vetoed = new Set();
  const support = Object.fromEntries(m.options.map((o) => [o.id, []]));
  for (const b of ballots) {
    if (!b.present) continue;
    if (m.ballot === 'veto' && b.veto) vetoed.add(b.veto);
    if (!b.picks.length) continue;
    if (m.ballot === 'ranked') {
      const n = m.rankDepth;
      b.picks.slice(0, n).forEach((id, r) => {
        score[id] += n - r;
        if (r === 0) support[id].push(b);
      });
    } else if (m.ballot === 'approval') {
      for (const id of b.picks) {
        score[id] += 1;
        support[id].push(b);
      }
    } else {
      const id = b.picks[0];
      score[id] += m.ballot === 'weighted' ? b.weight : 1;
      support[id].push(b);
    }
  }
  return { score, vetoed, support };
}

/** Total available for the "majority" line. */
export function poolOf(m, ballots) {
  const live = ballots.filter((b) => b.present);
  if (m.ballot === 'weighted') return live.reduce((s, b) => s + b.weight, 0);
  if (m.ballot === 'ranked') return live.length * m.rankDepth;
  return live.length;
}

/** Collective decision: winner, how it was reached, and the tie-break if one was used. */
export function decide(m, ballots, userBallot) {
  const present = ballots.filter((b) => b.present).length;
  const quorum_met = present >= m.quorum.need;
  const { score, vetoed, support } = tally(m, ballots);
  const pool = poolOf(m, ballots);
  const alive = m.options.filter((o) => !vetoed.has(o.id));
  if (!quorum_met) return { result: null, quorum_met, score, vetoed, support, pool, reason: 'quorum' };
  if (!alive.length) return { result: null, quorum_met, score, vetoed, support, pool, reason: 'all_vetoed' };
  const top = Math.max(...alive.map((o) => score[o.id]));
  const tied = alive.filter((o) => score[o.id] === top);
  const majority = m.ballot === 'single' || m.ballot === 'weighted' || m.ballot === 'veto' ? top > pool / 2 : null;
  if (tied.length === 1) return { result: tied[0].id, quorum_met, score, vetoed, support, pool, majority, tied: null };
  // tie-break
  const t = m.tie;
  let result = null;
  if (t.rule === 'chair') result = tied.find((o) => userBallot?.picks?.includes(o.id))?.id ?? null;
  else if (t.rule === 'status_quo') result = tied.find((o) => o.id === t.option_id || o.status_quo)?.id ?? null;
  else if (t.rule === 'weight') {
    const w = (id) => Math.max(0, ...support[id].map((b) => b.weight));
    result = [...tied].sort((a, b) => w(b.id) - w(a.id))[0]?.id ?? null;
  }
  if (t.rule !== 'revote' && !result) result = tied[0].id;
  return { result, quorum_met, score, vetoed, support, pool, majority, tied: tied.map((o) => o.id), reason: result ? 'tie_break' : 'revote' };
}

/** Every ballot on the table: the chair first, then the council. */
export function allBallots(m, userBallot, actual) {
  return [
    { actor_id: m.user.id, present: true, weight: m.user.weight, picks: userBallot.picks, veto: userBallot.veto ?? null, user: true },
    ...m.actors.map((a) => ({ actor_id: a.id, present: a.present, weight: a.weight, ...ballotOf(m, a, userBallot, actual) })),
  ];
}

export const userReady = (m, ub) => ub.picks.length > 0;

/** Confluence action_data. */
export function actionData(m, ballots, d, confirmed, challenged) {
  return {
    votes: ballots
      .filter((b) => b.present && b.picks.length)
      .map((b) => ({
        actor_id: b.actor_id,
        option_id: b.picks[0],
        ...(m.ballot === 'ranked' ? { ranking: b.picks.slice(0, m.rankDepth) } : {}),
        ...(m.ballot === 'approval' ? { approved: b.picks } : {}),
        ...(m.ballot === 'weighted' ? { weight: b.weight } : {}),
        ...(m.ballot === 'veto' && b.veto ? { veto: b.veto } : {}),
      })),
    result_option_id: d.result,
    rule: m.rule,
    quorum_met: d.quorum_met,
    confirmed,
    ...(challenged ? { challenged: true } : {}),
    ...(d.tied ? { tie_break: m.tie.rule } : {}),
  };
}

export const RULE_LABEL = {
  single: 'Satu orang satu suara. Suara terbanyak menang.',
  weighted: 'Bobot suara tiap orang berbeda. Jumlah terbesar menang.',
  approval: 'Setiap orang boleh menyetujui beberapa pilihan.',
  ranked: 'Tiap orang mengurutkan pilihannya. Urutan pertama bernilai paling besar.',
  veto: 'Satu orang satu suara, dan satu kesempatan menolak.',
};
export const TIE_LABEL = { chair: 'ketua memutus', status_quo: 'keadaan sekarang bertahan', weight: 'suara terbesar menang', revote: 'harus diulang', first: 'pilihan pertama menang' };

export const fmtN = (x) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: 1 });
