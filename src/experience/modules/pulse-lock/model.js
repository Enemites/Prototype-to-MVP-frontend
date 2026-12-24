// PLATFORM · Pulse Lock — the clock, the judge and the output schema.
// Pure functions: no React, no DOM. Content only fills lanes, windows and rules.
//
// Time is counted in beats (tempo_bpm → beats per second). Every lane owns a
// phase accumulator in cycles; its pulse swings like a pendulum:
//   x = 0.5 − 0.5·cos(2π·phase)   (0 = left end, 1 = right end)
// so tempo changes (couplings, assist modes) never make the pulse jump.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Assist modes: the accessibility fallback is part of the platform, not the content. */
export const ASSIST = {
  // first, and the default: choosing the moment is the lesson, quick fingers are not
  step: { id: 'step', label: 'Bertahap', tempo: 0, window: 1, note: 'Waktu maju hanya saat kamu memajukannya' },
  calm: { id: 'calm', label: 'Pelan', tempo: 0.5, window: 1.25, note: 'Waktu berjalan separuh kecepatan' },
  none: { id: 'none', label: 'Langsung', tempo: 1, window: 1, note: 'Waktu berjalan terus' },
};

/** One step of the step mode, in beats (small enough never to jump over a window). */
export const STEP_BEATS = 1 / 24;

/** Fair window: a lock is judged at the best moment within this many seconds around the press. */
export const GRACE = [-0.06, -0.045, -0.03, -0.015, 0, 0.015, 0.03];

export const QUALITY = {
  perfect: { label: 'Tepat', tone: 'good' },
  clean: { label: 'Bersih', tone: 'good' },
  near: { label: 'Nyaris', tone: 'warn' },
  miss: { label: 'Meleset', tone: 'bad' },
  missed: { label: 'Terlewat', tone: 'off' },
};

export const TIMING = { early: 'terlalu awal', late: 'terlambat', centre: 'di tengah' };

export const LABELS = {
  clean: { code: 'clean lock', label: 'Semua di saat yang tepat', tone: 'good', failure: null },
  rough: { code: 'rough lock', label: 'Nyaris tepat', tone: 'warn', failure: null },
  early: { code: 'early lock', label: 'Terlalu awal', tone: 'bad', failure: 'early_lock' },
  late: { code: 'late lock', label: 'Terlambat', tone: 'bad', failure: 'late_lock' },
  unstable: { code: 'unstable sync', label: 'Waktunya tidak bertemu', tone: 'bad', failure: 'unstable_sync' },
  missed: { code: 'missed lane', label: 'Ada yang terlewat', tone: 'bad', failure: 'missed_lane' },
  conflict: { code: 'conflicting lane', label: 'Dua hal bertabrakan', tone: 'bad', failure: 'conflicting_lane' },
};

export const FAILURE_TEXT = {
  early_lock: 'Dikunci sebelum masuk daerah aman.',
  late_lock: 'Dikunci setelah lewat dari daerah aman.',
  unstable_sync: 'Ada yang terlalu awal dan ada yang terlambat.',
  missed_lane: 'Waktunya habis sebelum semuanya terkunci.',
  conflicting_lane: 'Dua hal yang butuh jeda dikunci terlalu berdekatan.',
};

export function normalize(pack) {
  const p = pack ?? {};
  const lanes = (p.lanes ?? []).slice(0, 6).map((l, i) => {
    const width = clamp(l.window?.width ?? 0.18, 0.08, 0.45);
    return {
      id: l.id ?? `lane_${i + 1}`,
      index: i,
      kicker: l.kicker ?? `Lajur ${i + 1}`,
      label: l.label ?? l.id ?? `Lajur ${i + 1}`,
      glyph: l.glyph,
      hint: l.hint,
      ends: Array.isArray(l.ends) && l.ends.length === 2 ? l.ends : null,
      period: clamp(Number(l.period) || 2.6, 1.2, 8),
      phase: (((Number(l.phase) || i * 0.27) % 1) + 1) % 1,
      at: clamp(l.window?.at ?? 0.5, 0.06, 0.94),
      width,
      drift: clamp(l.window?.drift ?? 0, 0, 0.3),
      driftPeriod: clamp(l.window?.drift_period ?? 8, 2, 40),
      weight: Math.max(0.1, Number(l.weight) || 1),
    };
  });
  const ids = new Set(lanes.map((l) => l.id));
  return {
    title: p.title,
    prompt: p.prompt,
    lanes,
    bps: clamp(Number(p.tempo_bpm) || 60, 20, 180) / 60,
    missionBeats: clamp(Number(p.mission_beats) || 14, 4, 64),
    maxAttempts: clamp(Number(p.max_attempts) || 3, 1, 9),
    lockAll: p.allow_lock_all !== false,
    couplings: (p.couplings ?? []).filter((c) => ids.has(c.when) && ids.has(c.lane) && c.when !== c.lane),
    conflicts: (p.conflicts ?? [])
      .filter((c) => Array.isArray(c.lanes) && c.lanes.length === 2 && c.lanes.every((id) => ids.has(id)))
      .map((c) => ({ ...c, gap: Math.max(0.25, Number(c.gap_beats) || 1), penalty: clamp(Number(c.penalty) || 25, 0, 100) })),
    clean: clamp(p.thresholds?.clean ?? 80, 50, 100),
    stake: p.stake ?? null,
    outcomes: p.outcomes ?? {},
  };
}

/* ── the clock ─────────────────────────────────────────────────────── */
export const posAt = (phase) => 0.5 - 0.5 * Math.cos(2 * Math.PI * phase);
export const dirAt = (phase) => (Math.sin(2 * Math.PI * phase) >= 0 ? 1 : -1);

/** Centre of a lane's target window at beat t (a drifting window stays on the track). */
export function centreAt(lane, t, w) {
  const c = lane.at + lane.drift * Math.sin((2 * Math.PI * t) / lane.driftPeriod);
  return clamp(c, w / 2 + 0.01, 1 - w / 2 - 0.01);
}

/** Fresh simulation state for one attempt. */
export function freshSim(m) {
  return {
    t: 0,
    t0: null,
    last: typeof performance !== 'undefined' ? performance.now() : 0,
    beat: 0,
    done: false,
    results: {},
    order: [],
    conflictHits: [],
    lanes: m.lanes.map((l) => ({ phase: l.phase, rate: 1 / l.period, wf: 1, locked: false, missed: false, x: null, c: null, w: null, beat: null, prevIn: false })),
  };
}

export const widthOf = (m, s, i, assist) => clamp(m.lanes[i].width * (ASSIST[assist]?.window ?? 1) * (s.lanes[i].wf ?? 1), 0.06, 0.6);

/* ── the judge ─────────────────────────────────────────────────────── */
export function judge(x, c, w, dir) {
  const offset = x - c;
  const d = Math.abs(offset) / (w / 2);
  const ahead = dir > 0 ? offset < 0 : offset > 0; // the pulse has not reached the window centre yet
  const timing = d <= 0.35 ? 'centre' : ahead ? 'early' : 'late';
  let quality;
  let score;
  if (d <= 0.35) {
    quality = 'perfect';
    score = 100;
  } else if (d <= 1) {
    quality = 'clean';
    score = Math.round(100 - ((d - 0.35) / 0.65) * 25);
  } else if (d <= 1.8) {
    quality = 'near';
    score = Math.round(74 - ((d - 1) / 0.8) * 39);
  } else {
    quality = 'miss';
    score = Math.max(0, Math.round(34 - (d - 1.8) * 12));
  }
  return { x, c, w, offset, d, timing, quality, score };
}

/**
 * Judge lane i of sim s, `extra` beats after the last frame. Outside step mode the
 * best moment within GRACE seconds counts (input latency is not the player's fault).
 */
export function judgeLane(m, s, i, assist, extra = 0) {
  const lane = m.lanes[i];
  const L = s.lanes[i];
  const w = widthOf(m, s, i, assist);
  const bps = m.bps * (ASSIST[assist]?.tempo || 1);
  const ks = assist === 'step' ? [0] : GRACE;
  let best = null;
  for (const k of ks) {
    const kb = extra + k * bps;
    const ph = L.phase + kb * L.rate;
    const t = s.t + kb;
    const r = judge(posAt(ph), centreAt(lane, t, w), w, dirAt(ph));
    if (!best || r.d < best.d) best = { ...r, beat: t };
  }
  return best;
}

/** Projected score if every unlocked lane were locked right now (the live sync meter). */
export function projected(m, s, assist) {
  let sum = 0;
  let wsum = 0;
  m.lanes.forEach((lane, i) => {
    const L = s.lanes[i];
    const r = s.results[lane.id];
    let sc;
    if (r) sc = r.missed ? 0 : r.score;
    else {
      const w = widthOf(m, s, i, assist);
      sc = judge(posAt(L.phase), centreAt(lane, s.t, w), w, dirAt(L.phase)).score;
    }
    sum += sc * lane.weight;
    wsum += lane.weight;
  });
  return wsum ? Math.round(sum / wsum) : 0;
}

/* ── the verdict ───────────────────────────────────────────────────── */
export function summarize(m, s) {
  const res = s.results;
  let sum = 0;
  let wsum = 0;
  for (const lane of m.lanes) {
    const r = res[lane.id];
    sum += (r && !r.missed ? r.score : 0) * lane.weight;
    wsum += lane.weight;
  }
  const score = wsum ? Math.round(sum / wsum) : 0;
  const missed = m.lanes.filter((l) => !res[l.id] || res[l.id].missed).map((l) => l.id);
  const offs = m.lanes.map((l) => res[l.id]).filter((r) => r && !r.missed && (r.quality === 'near' || r.quality === 'miss'));
  let key;
  if (missed.length) key = 'missed';
  else if (s.conflictHits.length) key = 'conflict';
  else if (!offs.length) key = score >= m.clean ? 'clean' : 'rough';
  else if (offs.every((r) => r.quality === 'near') && score >= 70) key = 'rough';
  else {
    const early = offs.filter((r) => r.timing === 'early').length;
    const late = offs.filter((r) => r.timing === 'late').length;
    key = early && late ? 'unstable' : early ? 'early' : 'late';
  }
  const L = LABELS[key];
  const out = m.outcomes[key] ?? null;
  return {
    key,
    score,
    label: L.label,
    code: L.code,
    tone: L.tone,
    failure: L.failure,
    missed,
    locked: s.order.filter((id) => !missed.includes(id)),
    outcome: out,
  };
}

const r3 = (v) => (v == null ? null : Math.round(v * 1000) / 1000);
const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);

/** The captured output (Confluence shape + the details a backend needs to audit the lock). */
export function actionData(m, s, sum, { attempts, assist, lockAllUsed }) {
  const stake = m.stake;
  const delta = sum.outcome?.delta ?? null;
  return {
    locked_lanes: sum.locked,
    sync_score: sum.score,
    sync_label: sum.code,
    missed_lanes: sum.missed,
    failure_reason: sum.failure,
    lane_results: m.lanes.map((l) => {
      const r = s.results[l.id];
      if (!r || r.missed) return { lane_id: l.id, locked: false, quality: 'missed', score: 0 };
      return {
        lane_id: l.id,
        locked: true,
        quality: r.quality,
        timing: r.timing,
        offset: r3(r.offset),
        score: r.score,
        locked_at_beat: r2(r.beat),
        ...(r.conflict ? { conflict_with: r.conflict } : {}),
      };
    }),
    lock_order: [...s.order],
    lock_all_used: !!lockAllUsed,
    attempts,
    assist_mode: assist,
    downstream: stake && delta != null ? { stake: stake.label, from: stake.value, delta, to: r2(stake.value + delta) } : null,
  };
}

/** "×0,75" in Indonesian decimals. */
export const fmtFactor = (f) => `×${String(Math.round(f * 100) / 100).replace('.', ',')}`;
export const fmtNum = (v, unit) => `${String(Math.round(v * 10) / 10).replace('.', ',')}${unit ? ` ${unit}` : ''}`;
