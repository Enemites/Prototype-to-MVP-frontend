// PLATFORM · Visual Mission Board — the board engine.
//
// The board is a pure function of (pack, moves): every frame, every ghost and
// every undo is just `replay(pack, moves)`. Content only fills the schema;
// the rules below are the platform's and are the same for every domain.
//
//   zone      an area / lane / subsystem / team area            (content.zones)
//   actor     someone or something standing in a zone           (content.actors)
//   signal    warning · blocker · opportunity · clue · pending · dependency
//             attached to a zone or an actor; may be hidden, may have an ETA
//   token     an object in the tray you place on the board       (content.tokens)
//   pressure  1–3 tracks (risk, focus, supply…) with a limit      (content.pressure)
//   action    an allowed move on ONE board object                (content.actions)
//
// Platform rules:
//   · a turn has `max_moves` beats; each move advances time by one beat, and
//     the remaining beats elapse when the turn is committed;
//   · an open pending signal LANDS when beat ≥ eta: its on_land delta applies
//     (halved when its target is protected) and it may take an actor down;
//   · a hidden signal only accepts `reveal`; a resolved/landed one accepts nothing;
//   · each action can be used once; a token action spends one token;
//   · pressures are clamped to [0, max].

export const MODULE_TYPE = 'visual_mission_board';

/** Platform verbs. Content picks a verb and writes its own label. */
export const VERBS = {
  assign_token: { arch: 'place', word: 'Tempatkan' },
  reinforce: { arch: 'place', word: 'Perkuat' },
  validate: { arch: 'place', word: 'Validasi' },
  scale: { arch: 'place', word: 'Perbesar' },
  protect: { arch: 'shield', word: 'Lindungi' },
  block: { arch: 'shield', word: 'Blokir' },
  escalate: { arch: 'raise', word: 'Naikkan' },
  cut: { arch: 'cut', word: 'Potong' },
  move: { arch: 'move', word: 'Pindahkan' },
  reroute: { arch: 'move', word: 'Alihkan' },
  route: { arch: 'move', word: 'Arahkan' },
  hold: { arch: 'hold', word: 'Tahan' },
  reveal: { arch: 'scan', word: 'Baca' },
  inspect: { arch: 'scan', word: 'Periksa' },
};
export const archOf = (verb) => VERBS[verb]?.arch ?? 'place';

const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
const clampV = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Accept a Lab pack, an arena payload ({data}|{payload}|{pack}) or a flat
 * object, and return { …meta, parameters, content, rules } with defaults.
 */
export function normalize(raw) {
  let p = raw ?? {};
  for (let i = 0; i < 3; i++) {
    const inner = p.pack && typeof p.pack === 'object' ? p.pack : p.payload && typeof p.payload === 'object' ? p.payload : p.data && typeof p.data === 'object' && !p.content ? p.data : null;
    if (!inner) break;
    p = { ...p, ...inner };
  }
  const content = p.content ?? {};
  const parameters = { max_moves: 2, min_moves: 1, ground: 'terrain', ...(p.parameters ?? {}) };
  const rules = { objectives: [], ...(p.rules ?? {}) };
  const pressure = (content.pressure ?? []).map((x) => ({ max: 100, better: 'low', ...x }));
  return {
    ...p,
    parameters,
    rules,
    content: {
      mission: content.mission ?? p.title ?? '',
      ask: content.ask ?? null,
      zones: content.zones ?? [],
      actors: content.actors ?? [],
      signals: content.signals ?? [],
      tokens: content.tokens ?? [],
      links: content.links ?? [],
      actions: content.actions ?? [],
      pressure: pressure.length ? pressure : [{ id: 'risk', label: 'Risiko', value: 50, max: 100, better: 'low', limit: 40 }],
    },
  };
}

/** The board before any move. */
export function initBoard(pack) {
  const c = pack.content;
  const s = {
    beat: 0,
    maxMoves: Math.max(1, pack.parameters.max_moves ?? 2),
    pressure: Object.fromEntries(c.pressure.map((x) => [x.id, x.value ?? 0])),
    signals: {},
    actors: {},
    tokens: {},
    links: {},
    placed: [], // {token, on, verb, beat}
    shields: {}, // object id → true
    holds: {}, // signal id → beats added
    raised: {}, // object id → true (escalated)
    cuts: {}, // object id → true
    moves: [],
    events: [],
    used: {},
  };
  for (const g of c.signals) s.signals[g.id] = { id: g.id, status: 'open', hidden: !!g.hidden, eta: g.eta ?? null };
  for (const a of c.actors) s.actors[a.id] = { id: a.id, zone: a.zone_id, down: false };
  for (const t of c.tokens) s.tokens[t.id] = t.count ?? 1;
  for (const l of c.links) s.links[l.id ?? `${l.from}>${l.to}`] = { hidden: !!l.hidden, cut: false };
  return s;
}

/** What kind of object an id names. */
export function typeOf(pack, id) {
  const c = pack.content;
  if (c.signals.some((x) => x.id === id)) return 'signal';
  if (c.actors.some((x) => x.id === id)) return 'actor';
  if (c.zones.some((x) => x.id === id)) return 'zone';
  if (c.tokens.some((x) => x.id === id)) return 'token';
  if (c.links.some((x) => (x.id ?? `${x.from}>${x.to}`) === id)) return 'link';
  return null;
}

export const defOf = (pack, id) => {
  const c = pack.content;
  return c.signals.find((x) => x.id === id) ?? c.actors.find((x) => x.id === id) ?? c.zones.find((x) => x.id === id) ?? c.tokens.find((x) => x.id === id) ?? c.links.find((x) => (x.id ?? `${x.from}>${x.to}`) === id) ?? null;
};

/** The zone an object lives in now (actors can move). */
export function zoneOf(pack, s, id) {
  const t = typeOf(pack, id);
  if (t === 'zone') return id;
  if (t === 'actor') return s.actors[id]?.zone ?? null;
  if (t === 'signal') {
    const g = pack.content.signals.find((x) => x.id === id);
    if (g.actor_id) return s.actors[g.actor_id]?.zone ?? null;
    return g.zone_id ?? null;
  }
  if (t === 'link') {
    const l = defOf(pack, id);
    return zoneOf(pack, s, l.from);
  }
  return null;
}

/** Can this action be played now? */
export function legal(pack, s, a) {
  if (!a) return { ok: false, why: 'Tidak ada aksi' };
  if (s.used[a.id]) return { ok: false, why: 'Sudah dimainkan' };
  if (s.moves.length >= s.maxMoves) return { ok: false, why: 'Langkah giliran ini habis' };
  const t = typeOf(pack, a.on);
  if (t === 'signal') {
    const g = s.signals[a.on];
    if (g.hidden && archOf(a.verb) !== 'scan') return { ok: false, why: 'Belum terbaca — baca dulu' };
    if (!g.hidden && archOf(a.verb) === 'scan' && !(a.resolves ?? []).length) return { ok: false, why: 'Sudah terbaca' };
    if (g.status === 'resolved') return { ok: false, why: 'Sudah tertangani' };
    if (g.status === 'landed') return { ok: false, why: 'Sudah mendarat' };
    if (g.status === 'missed') return { ok: false, why: 'Kesempatan lewat' };
  }
  if (t === 'actor' && s.actors[a.on]?.down) return { ok: false, why: 'Sedang lumpuh' };
  if (t === 'link' && s.links[a.on]?.hidden) return { ok: false, why: 'Belum terlihat' };
  if (a.token && (s.tokens[a.token] ?? 0) <= 0) return { ok: false, why: 'Token habis' };
  if (a.move_to && t === 'actor' && s.actors[a.on]?.zone === a.move_to) return { ok: false, why: 'Sudah di sana' };
  return { ok: true };
}

/** Actions offered on one object (the contextual menu), in content order. */
export const actionsOn = (pack, id) => pack.content.actions.filter((a) => a.on === id);
/** Actions a token can do (valid drop targets while dragging it). */
export const actionsForToken = (pack, tokenId) => pack.content.actions.filter((a) => a.token === tokenId);

function addPressure(pack, s, delta, k = 1) {
  const out = {};
  for (const [id, raw] of Object.entries(delta ?? {})) {
    const def = pack.content.pressure.find((x) => x.id === id);
    if (!def) continue;
    const before = s.pressure[id] ?? 0;
    const after = clampV(before + Math.round(raw * k), 0, def.max ?? 100);
    s.pressure[id] = after;
    out[id] = after - before;
  }
  return out;
}

/** Pending signals land when their time has come. */
function landDue(pack, s) {
  for (const g of pack.content.signals) {
    const st = s.signals[g.id];
    if (st.status !== 'open' || st.eta == null) continue;
    if (s.beat < st.eta) continue;
    const target = g.actor_id ?? g.zone_id;
    const prot = s.shields[target] || s.shields[g.id] || (g.actor_id && s.shields[s.actors[g.actor_id]?.zone]);
    if (g.kind === 'opportunity' && !g.on_land) {
      st.status = 'missed';
      s.events.push({ kind: 'missed', id: g.id, beat: s.beat, text: `${g.label} lewat.` });
      continue;
    }
    st.status = g.kind === 'opportunity' ? 'missed' : 'landed';
    st.hidden = false;
    const delta = addPressure(pack, s, g.on_land?.delta, prot ? 0.5 : 1);
    const down = g.on_land?.down;
    if (down && s.actors[down] && !prot && !s.shields[down]) s.actors[down].down = true;
    s.events.push({ kind: 'land', id: g.id, beat: s.beat, delta, protected: !!prot, text: g.on_land?.text ?? `${g.label} mendarat.` });
  }
}

/** Play one action. Pure: returns a new board. */
export function apply(pack, s0, a) {
  const ok = legal(pack, s0, a);
  if (!ok.ok) return s0;
  const s = clone(s0);
  s.used[a.id] = true;
  const t = typeOf(pack, a.on);
  const arch = archOf(a.verb);
  const delta = addPressure(pack, s, a.delta);
  for (const id of a.resolves ?? []) if (s.signals[id] && s.signals[id].status === 'open') s.signals[id].status = 'resolved';
  for (const id of a.reveals ?? []) {
    if (s.signals[id]) s.signals[id].hidden = false;
    if (s.links[id]) s.links[id].hidden = false;
  }
  if (arch === 'scan' && s.signals[a.on]) s.signals[a.on].hidden = false;
  if (a.move_to && t === 'actor') s.actors[a.on].zone = a.move_to;
  if (a.delay && s.signals[a.on] && s.signals[a.on].eta != null) {
    s.signals[a.on].eta += a.delay;
    s.holds[a.on] = (s.holds[a.on] ?? 0) + a.delay;
  }
  if (arch === 'shield') s.shields[a.on] = true;
  if (arch === 'raise') s.raised[a.on] = true;
  if (arch === 'cut') {
    s.cuts[a.on] = true;
    if (s.links[a.on]) s.links[a.on].cut = true;
  }
  if (a.token) {
    s.tokens[a.token] -= 1;
    s.placed.push({ token: a.token, on: a.on, verb: a.verb, beat: s.beat + 1 });
  }
  s.beat += 1;
  const zone = a.move_to ?? zoneOf(pack, s0, a.on);
  s.moves.push({
    action_id: a.id,
    verb: a.verb,
    on: a.on,
    type: t,
    token: a.token ?? null,
    zone,
    delta,
    beat: s.beat,
    label: a.label,
  });
  s.events.push({ kind: 'move', id: a.on, beat: s.beat, delta, action: a.id, text: a.text ?? a.label });
  landDue(pack, s);
  return s;
}

/** Replay a list of action ids from the start. */
export function replay(pack, ids) {
  let s = initBoard(pack);
  for (const id of ids) {
    const a = pack.content.actions.find((x) => x.id === id);
    s = apply(pack, s, a);
  }
  return s;
}

/** The rest of the turn elapses (what commit means). */
export function endTurn(pack, s0) {
  const s = clone(s0);
  while (s.beat < s.maxMoves) {
    s.beat += 1;
    landDue(pack, s);
  }
  return s;
}

/** One beat of the rest of the turn elapses (the commit plays these one by one). */
export function tick(pack, s0) {
  const s = clone(s0);
  if (s.beat >= s.maxMoves) return s;
  s.beat += 1;
  landDue(pack, s);
  return s;
}

/** Pending signals that will land during the rest of this turn (or later). */
export function telegraph(pack, s) {
  const out = [];
  for (const g of pack.content.signals) {
    const st = s.signals[g.id];
    if (st.status !== 'open' || st.eta == null) continue;
    out.push({ id: g.id, label: st.hidden ? '?' : g.label, hidden: st.hidden, kind: g.kind, eta: st.eta, inTurn: st.eta <= s.maxMoves, left: Math.max(0, st.eta - s.beat) });
  }
  return out.sort((a, b) => a.eta - b.eta);
}

export function actorState(pack, s, id) {
  const a = s.actors[id];
  if (!a) return 'ok';
  if (a.down) return 'down';
  const open = pack.content.signals.some((g) => g.actor_id === id && s.signals[g.id].status === 'open' && !s.signals[g.id].hidden && (g.severity ?? 1) >= 2 && g.kind !== 'opportunity');
  return open ? 'strained' : 'ok';
}

/** 0..3 heat of a zone: open trouble standing in it. */
export function zoneHeat(pack, s, zoneId) {
  let h = 0;
  for (const g of pack.content.signals) {
    if (zoneOf(pack, s, g.id) !== zoneId) continue;
    const st = s.signals[g.id];
    if (g.kind === 'opportunity') continue;
    if (st.status === 'landed') h += 2;
    else if (st.status === 'open' && !st.hidden) h += (g.severity ?? 1) * 0.7;
  }
  return Math.min(3, h);
}

/** Objectives evaluated on the end-of-turn projection. */
export function objectivesOf(pack, s) {
  const fin = endTurn(pack, s);
  return (pack.rules.objectives ?? []).map((o) => {
    let ok = false;
    let failed = false;
    let value = null;
    if (o.kind === 'act_on') {
      ok = s.moves.some((m) => m.on === o.target) || pack.content.actions.some((a) => s.used[a.id] && (a.resolves ?? []).includes(o.target));
    } else if (o.kind === 'resolve') {
      ok = fin.signals[o.target]?.status === 'resolved';
      failed = fin.signals[o.target]?.status === 'landed';
    } else if (o.kind === 'reveal') {
      ok = s.signals[o.target] ? !s.signals[o.target].hidden : !s.links[o.target]?.hidden;
    } else if (o.kind === 'keep') {
      ok = !fin.actors[o.target]?.down;
      failed = !ok;
    } else if (o.kind === 'pressure') {
      const v = fin.pressure[o.pressure] ?? 0;
      value = v;
      ok = (o.max == null || v <= o.max) && (o.min == null || v >= o.min);
      failed = false;
    } else if (o.kind === 'moves') {
      ok = s.moves.length >= (o.value ?? 1);
    }
    return { id: o.id, label: o.label, ok, failed: failed && !ok, value, required: !!o.required, kind: o.kind };
  });
}

/** Is the turn ready to commit, and if not, why. */
export function readiness(pack, s) {
  const obj = objectivesOf(pack, s);
  const min = pack.parameters.min_moves ?? 1;
  if (s.moves.length < min) {
    const ask = pack.content.ask?.focus_id ? defOf(pack, pack.content.ask.focus_id) : null;
    return { ready: false, hint: ask ? `Jawab yang diminta: ${ask.label}` : 'Buat minimal satu langkah', obj };
  }
  const need = obj.find((o) => o.required && !o.ok);
  if (need) return { ready: false, hint: need.label, obj };
  const miss = obj.filter((o) => !o.required && !o.ok);
  return { ready: true, obj, note: miss.length ? `${miss.length} sasaran belum tercapai — tetap bisa diputuskan` : null };
}

const moveOut = (m) => ({
  selected_object_id: m.on,
  selected_object_type: m.type,
  action: m.verb,
  token_id: m.token,
  target_zone_id: m.zone,
  board_state_delta: m.delta,
});

/** The Confluence output: one primary action_data + the whole turn. */
export function outputOf(pack, s) {
  const fin = endTurn(pack, s);
  const focus = pack.content.ask?.focus_id;
  const primary = s.moves.find((m) => m.on === focus) ?? s.moves.find((m) => pack.content.actions.find((a) => a.id === m.action_id)?.resolves?.includes(focus)) ?? s.moves.at(-1) ?? null;
  const before = Object.fromEntries(pack.content.pressure.map((x) => [x.id, x.value ?? 0]));
  const sig = (st) => Object.entries(fin.signals).filter(([, g]) => g.status === st).map(([id]) => id);
  const init = initBoard(pack);
  return {
    module_type: MODULE_TYPE,
    feature_type: 'experimental_candidate',
    action_data: primary ? moveOut(primary) : null,
    moves: s.moves.map((m, i) => ({ order: i + 1, action_id: m.action_id, ...moveOut(m) })),
    board_result: {
      pressure_before: before,
      pressure_after: { ...fin.pressure },
      resolved_signal_ids: sig('resolved'),
      landed_signal_ids: sig('landed'),
      missed_signal_ids: sig('missed'),
      revealed_ids: [
        ...Object.entries(init.signals).filter(([id, g]) => g.hidden && !fin.signals[id].hidden).map(([id]) => id),
        ...Object.entries(init.links).filter(([id, l]) => l.hidden && !fin.links[id].hidden).map(([id]) => id),
      ],
      actors_down: Object.entries(fin.actors).filter(([, a]) => a.down).map(([id]) => id),
      objectives: objectivesOf(pack, s).map((o) => ({ id: o.id, met: o.ok, required: o.required })),
    },
    confirmed: true,
    captured_at: new Date().toISOString(),
  };
}

/** "−8 risiko · +6 fokus" pieces, toned by whether each moves the right way. */
export function deltaChips(pack, delta) {
  return Object.entries(delta ?? {})
    .filter(([, v]) => v)
    .map(([id, v]) => {
      const def = pack.content.pressure.find((x) => x.id === id);
      const good = def?.better === 'high' ? v > 0 : v < 0;
      return { id, v, text: `${v > 0 ? '+' : '−'}${Math.abs(v)} ${(def?.short ?? def?.label ?? id).toLowerCase()}`, good };
    });
}
