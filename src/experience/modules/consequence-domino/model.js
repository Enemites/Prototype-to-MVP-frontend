// PLATFORM · Consequence Domino, pure rules (no React, no drawing).
//
// The pack gives a source action, domino cards (true consequences + ones that
// do not follow) and a hidden rule: the chain the world actually plays.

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

/**
 * The answers offered for domino `i`: the true one, one that comes later in the
 * chain, and one that never happens because of this decision. Same every time.
 */
export function choicesAt(m, i) {
  const right = m.expected[i];
  const never = m.cards.map((c) => c.id).filter((id) => !m.expected.includes(id));
  const later = m.expected.slice(i + 1);
  const pool = [later[later.length > 1 ? 1 : 0], never.length ? never[i % never.length] : null, later.length ? null : never[(i + 1) % Math.max(1, never.length)]].filter(Boolean);
  const list = [...new Set([right, ...pool])].slice(0, 3);
  const turn = (i * 2 + 1) % list.length; // the right one is not always on top
  return [...list.slice(turn), ...list.slice(0, turn)];
}

/** `misses` = [{ at, id }]: every refused answer. A domino got right at once is a link the player knew. */
export function actionData(m, chain, misses) {
  const slow = new Set(misses.map((x) => x.at));
  const first = chain.filter((_, i) => !slow.has(i)).length;
  return {
    source_action_id: m.source.id,
    ordered_consequences: chain,
    links: chain.slice(1).flatMap((id, i) => (slow.has(i + 1) ? [] : [{ from: chain[i], to: id }])),
    misses,
    chain_confidence: Math.round((100 * first) / m.n),
    summary: { first, missed: misses.length },
  };
}
