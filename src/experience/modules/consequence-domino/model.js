// PLATFORM · Consequence Domino — pure rules (no React, no drawing).
//
// The pack gives a source action, a shuffled set of domino cards (true
// consequences + decoys) and a hidden rule (the chain the world actually
// plays). The user builds `chain` (one id per slot, null = empty) and pins the
// joints they are sure of. Everything below is derived from those two.

export function normalize(pack) {
  const p = pack ?? {};
  const src = p.source_action ?? {};
  const source = {
    id: src.id ?? 'source',
    kicker: src.kicker ?? 'Keputusan',
    label: src.label ?? 'Keputusan',
    detail: src.detail ?? '',
  };
  const cards = (p.domino_cards ?? []).map((c, i) => ({
    id: c.id ?? `card_${i}`,
    kicker: c.kicker ?? 'Akibat',
    label: c.label ?? c.id ?? `Kartu ${i + 1}`,
    detail: c.detail ?? '',
    tag: c.tag ?? null,
  }));
  const rule = p.hidden_rule ?? {};
  const known = (rule.expected_order ?? []).filter((id) => cards.some((c) => c.id === id));
  const want = p.chain_length ?? (known.length || 4);
  const n = Math.max(2, Math.min(want, known.length || want, cards.length || want));
  return {
    source,
    cards,
    n,
    expected: known.slice(0, n),
    why: rule.why ?? {},
    partial: !!p.partial_feedback,
    impact: p.impact_summary ?? null,
  };
}

export const linkKey = (a, b) => `${a}>${b}`;

/** Pins that still sit on a real joint between two placed tiles, in chain order. */
export function validLinks(chain, pins) {
  const out = [];
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i];
    const b = chain[i + 1];
    if (a && b && pins.has(linkKey(a, b))) out.push({ from: a, to: b });
  }
  return out;
}

/** Confidence is read from the pins: none = a guess (30), every joint pinned = 95. */
export function confidence(m, links) {
  const joints = Math.max(1, m.n - 1);
  return Math.round(30 + (65 * Math.min(links.length, joints)) / joints);
}

export function actionData(m, chain, pins) {
  const links = validLinks(chain, pins);
  return {
    source_action_id: m.source.id,
    ordered_consequences: chain.filter(Boolean),
    links,
    chain_confidence: confidence(m, links),
  };
}

/**
 * Compare the built chain with the hidden rule.
 * Positions: hit (right card, right place) · shift (true card, wrong place) · false (decoy).
 * Joints (source→first, then each pair): strong (direct step) · reversed ·
 * missing (a step was skipped) · unsupported (a decoy is on either side).
 */
export function evaluate(m, chain, pins) {
  const E = [m.source.id, ...m.expected];
  const full = [m.source.id, ...chain];
  const positions = chain.map((id, i) => {
    const k = m.expected.indexOf(id);
    return { id, i, verdict: k === i ? 'hit' : k >= 0 ? 'shift' : 'false', should: k };
  });
  const joints = chain.map((b, i) => {
    const a = full[i];
    const ia = E.indexOf(a);
    const ib = E.indexOf(b);
    const verdict = ia < 0 || ib < 0 ? 'unsupported' : ib === ia + 1 ? 'strong' : ib < ia ? 'reversed' : 'missing';
    return { i, from: a, to: b, verdict, pinned: i > 0 && pins.has(linkKey(a, b)) };
  });
  const missed = m.expected.filter((id) => !chain.includes(id));
  const hits = positions.filter((p) => p.verdict === 'hit').length;
  const strong = joints.filter((j) => j.verdict === 'strong').length;
  const accuracy = Math.round((100 * (hits + strong)) / (2 * m.n));
  const conf = confidence(m, validLinks(chain, pins));
  const gap = conf - accuracy;
  const calibration = gap > 20 ? 'over' : gap < -20 ? 'under' : 'even';
  const pinned = joints.filter((j) => j.pinned);
  return { positions, joints, missed, hits, strong, accuracy, conf, calibration, pinnedRight: pinned.filter((j) => j.verdict === 'strong').length, pinnedTotal: pinned.length };
}

export const JOINT_WORD = { strong: 'kuat', reversed: 'terbalik', missing: 'ada yang terlewat', unsupported: 'tak didukung' };
export const POS_WORD = { hit: 'tepat', shift: 'posisi lain', false: 'tak didukung' };
export const CAL_WORD = {
  over: 'Terlalu yakin — pinmu lebih banyak dari yang terbukti.',
  under: 'Kurang yakin — ramalanmu lebih baik dari pin yang kamu pasang.',
  even: 'Terkalibrasi — keyakinanmu sebanding dengan ketepatanmu.',
};
