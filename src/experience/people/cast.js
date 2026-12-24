// PLATFORM · who stands in a scene. Content refers to people it already
// describes: 'you' (the player, in their role), 'mentor' (the realm's
// advisor), a stakeholder id, or an inline { name, role }. Their mood comes
// from the world when the scene does not set one.

/**
 * scene: { setting, cast: [{ who, pose, mood?, x?, s?, flip?, sign? }] }
 * ctx: { role, advisor, stakeholders } (stakeholders with live moods if any).
 * Returns { setting, cast } with resolved who objects and moods.
 */
export function resolveScene(scene, ctx = {}) {
  if (!scene) return null;
  const people = ctx.stakeholders ?? [];
  const cast = (scene.cast ?? []).map((c) => {
    let who = c.who;
    let mood = c.mood;
    if (who === 'you') who = { id: 'you', name: 'Kamu', role: ctx.role ?? '', look: ctx.youLook };
    else if (who === 'mentor') who = ctx.advisor ? { ...ctx.advisor, id: 'mentor' } : { id: 'mentor', name: 'Mentor' };
    else if (typeof who === 'string') {
      const p = people.find((x) => x.id === who);
      who = p ?? { id: who, name: who };
      if (mood == null && p) mood = p.mood;
    }
    return { ...c, who, mood: mood ?? 0 };
  });
  return { setting: scene.setting, cast };
}

/**
 * The person a decision landed on hardest, as a scene: they react big (cheer,
 * a shake of the head, hands on their head), you stand to the side.
 */
export function reactionScene({ setting, people = [], deltas = {}, role }) {
  let best = null;
  for (const p of people) {
    const d = deltas[p.id];
    if (d == null) continue;
    if (!best || Math.abs(d) > Math.abs(best.d)) best = { p, d };
  }
  if (!best) return null;
  const { p, d } = best;
  const pose = d > 0.18 ? 'cheer' : d > 0.04 ? 'talk' : d < -0.18 ? 'worry' : 'crossed';
  return {
    setting: setting ?? 'office',
    cast: [
      { who: { id: 'you', name: 'Kamu', role: role ?? '' }, pose: 'idle', mood: d > 0 ? 0.3 : -0.2, x: 170, s: 0.82 },
      { who: p, pose, mood: p.mood ?? d, react: d > 0 ? 'nod' : 'shake', x: 400, s: 1.12, flip: true },
    ],
    focus: p,
    delta: d,
  };
}

/** The debrief's group: every stakeholder, posed by how far their mood moved. */
export function groupScene({ setting, people = [], start = {} }) {
  const n = people.length;
  if (!n) return null;
  const span = Math.min(560, 150 * n);
  return {
    setting: setting ?? 'office',
    cast: people.map((p, i) => {
      const d = (p.mood ?? 0) - (start[p.id] ?? 0);
      const pose = d > 0.15 ? 'cheer' : d > 0.04 ? 'talk' : d < -0.15 ? 'worry' : d < -0.04 ? 'crossed' : 'idle';
      return { who: p, pose, mood: p.mood ?? 0, react: d > 0.05 ? 'nod' : d < -0.05 ? 'shake' : null, x: 320 - span / 2 + (span / Math.max(1, n - 1)) * i, s: i % 2 ? 0.9 : 1, flip: i >= n / 2 };
    }),
  };
}
