// PLATFORM (demo) · decision builders for the demo world model.
//
// One rule runs through all of them: no number moves without a sentence that
// says why. An effect is always a pair, { vital: [delta, 'why'] }, and every
// builder returns rows { vital, delta, source, why, kind } instead of a bare
// sum. The outcome screen, the "kenapa segini?" card behind each vital and the
// debrief all read the same rows, so the story can never disagree with the
// numbers.
//
// A decision is { module, resolve(output, world), shows(output, world),
// neighbours(output) }:
//   resolve    → { choice, choiceId, rows, feel, next, open, close, headline, note, items }
//   shows      → vitals the table promises before you commit (what it buys)
//   neighbours → the same decision with one thing changed (for "titik balik")

/** { vital: [delta, why] } → rows. */
export const rowsOf = (fx, source, kind = 'choice') =>
  Object.entries(fx ?? {})
    .filter(([, e]) => e && Math.abs(e[0]) > 1e-6)
    .map(([vital, [delta, why]]) => ({ vital, delta, why, source, kind }));

/** { person: [delta, why] } → feelings. */
export const feelOf = (moods, source) => Object.entries(moods ?? {}).map(([id, [delta, why]]) => ({ id, delta, why, source }));

export const listOf = (names) => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}`);

/* ── one card out of a few ─────────────────────────────────────────────── */

/**
 * options: [{ id, label, does, meta, fx, feel, dynamic?(world) → fx, next,
 *   open, close, headline, note }]
 * The card shows what it buys; what it costs is the player's guess.
 */
export function choice(id, options, { fallback } = {}) {
  const fxOf = (o, w) => ({ ...o.fx, ...(o.dynamic?.(w) ?? {}) });
  const find = (output) => options.find((o) => output?.selected_option_ids?.includes(o.id));
  const last = options.find((o) => o.id === fallback) ?? options.at(-1);
  return {
    kind: 'choice',
    module: (run) => ({
      module_instance_id: id,
      module_type: 'selection',
      payload: {
        selection_mode: 'single',
        options: options.map((o) => ({ id: o.id, label: o.label, description: o.does, meta: o.meta, buys: buysOf(o.fx, run?.scale) })),
      },
    }),
    fallbackLabel: last.label,
    shows: (output, w) => {
      const o = find(output);
      return o ? buysOf(o.fx, w.scale) : [];
    },
    resolve(output, w) {
      const o = find(output) ?? last;
      return {
        choice: o.label,
        choiceId: o.id,
        rows: rowsOf(fxOf(o, w), o.label),
        feel: feelOf(o.feel, o.label),
        next: o.next,
        open: o.open,
        close: o.close,
        headline: typeof o.headline === 'function' ? o.headline(w) : o.headline,
        note: typeof o.note === 'function' ? o.note(w) : o.note,
      };
    },
    neighbours: (output) => {
      const now = find(output) ?? last;
      return options.filter((o) => o !== now).map((o) => ({ label: `memilih “${o.label}”`, output: { selected_option_ids: [o.id] } }));
    },
  };
}

/** What a card visibly buys: its real gains, largest first, one or two steps strong. */
function buysOf(fx, scale) {
  return Object.entries(fx ?? {})
    .map(([vital, [delta]]) => ({ vital, w: (delta * (scale?.[vital]?.good ?? 1)) / (scale?.[vital]?.span ?? 1) }))
    .filter((x) => x.w > 0.004)
    .sort((a, b) => b.w - a.w)
    .slice(0, 2)
    .map((x) => ({ vital: x.vital, level: x.w > 0.1 ? 2 : 1 }));
}

/* ── triage: a few cards, fewer places ─────────────────────────────────── */

/**
 * actions: [{ id, label, dir, tone }]; slots: { action, max, label, full }.
 * items: [{ id, label, meta, description, fx: { action: { fx, feel } } }].
 * The scarce action really runs out: the module enforces it and so does this.
 */
export function triage(id, { actions, slots, items, base, fallback, headline, note, next, open, close }) {
  const doneAs = (output) => {
    const picked = Object.fromEntries((output?.processed_items ?? []).map((p) => [p.item_id, p.action]));
    let used = 0;
    return items.map((item) => {
      let action = picked[item.id] ?? fallback;
      if (slots && action === slots.action && ++used > slots.max) action = fallback;
      return { item, action, skipped: !picked[item.id] };
    });
  };
  const toOutput = (list) => ({ processed_items: list.map((x) => ({ item_id: x.item.id, action: x.action })), confirmed: true });
  const labelOf = (a) => actions.find((x) => x.id === a)?.label ?? a;
  return {
    kind: 'triage',
    fallbackLabel: labelOf(fallback),
    module: () => ({
      module_instance_id: id,
      module_type: 'swipe',
      payload: {
        actions,
        slots,
        fallback,
        items: items.map(({ id: iid, label, meta, description }) => ({ id: iid, label, meta, description })),
        reversibility: true,
      },
    }),
    shows: () => [],
    resolve(output, w) {
      const list = doneAs(output);
      const rows = rowsOf(base, 'Seluruh antrean');
      const feel = [];
      const results = list.map(({ item, action, skipped }) => {
        const f = item.fx[action] ?? {};
        const own = rowsOf(f.fx, item.label);
        rows.push(...own);
        feel.push(...feelOf(f.feel, item.label));
        return { id: item.id, label: item.label, action: labelOf(action), skipped, rows: own };
      });
      const by = Object.fromEntries(actions.map((a) => [a.id, list.filter((x) => x.action === a.id).map((x) => x.item.id)]));
      const nameOf = (iid) => items.find((i) => i.id === iid)?.short ?? items.find((i) => i.id === iid)?.label;
      const ctx = { by, names: (a) => listOf(by[a].map(nameOf)), rows, w };
      const r = (x) => (typeof x === 'function' ? x(ctx) : x);
      return {
        choice: slots ? `${slots.label}: ${ctx.names(slots.action) || 'tidak dipakai'}` : 'Antrean dipilah',
        choiceId: by[slots?.action ?? actions[0].id].join('+') || 'none',
        rows,
        feel,
        next: r(next),
        open: r(open),
        close: r(close),
        headline: r(headline),
        note: r(note),
        items: results,
      };
    },
    neighbours(output) {
      const list = doneAs(output);
      const out = [];
      for (const [i, x] of list.entries()) {
        for (const a of actions) {
          if (a.id === x.action) continue;
          const swap = list.map((y, j) => (j === i ? { ...y, action: a.id } : y));
          const over = slots && swap.filter((y) => y.action === slots.action).length > slots.max;
          if (!over) out.push({ label: `memilih “${a.label}” untuk ${x.item.label}`, output: toOutput(swap) });
          else
            // the place is taken: trade it with someone who holds it
            for (const [k, y] of list.entries())
              if (y.action === slots.action && k !== i)
                out.push({
                  label: `menukar ${y.item.label} dengan ${x.item.label}`,
                  output: toOutput(list.map((z, j) => (j === i ? { ...z, action: slots.action } : j === k ? { ...z, action: fallback } : z))),
                });
        }
      }
      return out;
    },
  };
}

/* ── split one amount ──────────────────────────────────────────────────── */

/**
 * bars: [{ id, label, hint, start, base, fx: { vital: [k, whyMore, whyLess] }, feel }]
 * A bar at `base` keeps things as they are; k is what one more `base` buys.
 */
export function split(id, { total, unit, step, bars, proposal, headline, note, next, open, close, fx: extra }) {
  const valuesOf = (output) => output?.values ?? Object.fromEntries(bars.map((b) => [b.id, b.start]));
  return {
    kind: 'split',
    fallbackLabel: proposal,
    module: () => ({
      module_instance_id: id,
      module_type: 'adjustable_bar',
      payload: { mode: 'linked', total, unit, proposal, require_touch: true, bars: bars.map((b) => ({ id: b.id, label: b.label, hint: b.hint, keep: b.base, min: 0, max: total, step, default: b.start })) },
    }),
    shows: () => [],
    resolve(output, w) {
      const v = valuesOf(output);
      const rows = [];
      const feel = [];
      for (const b of bars) {
        const x = ((v[b.id] ?? 0) - b.base) / b.base;
        const src = `${b.label} Rp ${Number(v[b.id] ?? 0).toLocaleString('id-ID')} ${unit}`;
        for (const [vital, [k, more, less]] of Object.entries(b.fx)) {
          const delta = Math.round(k * x * 100) / 100;
          if (Math.abs(delta) > 1e-6) rows.push({ vital, delta, why: x > 0 ? more : less, source: src, kind: 'choice' });
        }
        if (Math.abs(x) > 0.15) for (const [pid, [k, more, less]] of Object.entries(b.feel ?? {})) feel.push({ id: pid, delta: Math.max(-0.4, Math.min(0.4, k * x)), why: x > 0 ? more : less, source: b.label });
      }
      rows.push(...rowsOf(extra?.(v, w), 'Seluruh pembagian'));
      const order = [...bars].sort((a, b) => (v[b.id] ?? 0) / b.base - (v[a.id] ?? 0) / a.base);
      const ctx = { v, top: order[0], low: order.at(-1), rows, w };
      const r = (x) => (typeof x === 'function' ? x(ctx) : x);
      return {
        choice: `Terbesar untuk ${[...bars].sort((a, b) => (v[b.id] ?? 0) - (v[a.id] ?? 0))[0].label.toLowerCase()}`,
        choiceId: order[0].id,
        rows,
        feel,
        next,
        open: r(open),
        close: r(close),
        headline: r(headline),
        note: r(note),
      };
    },
    neighbours(output) {
      const v = valuesOf(output);
      const chunk = Math.round(total / 5 / step) * step;
      const out = [];
      for (const a of bars)
        for (const b of bars)
          if (a !== b && (v[a.id] ?? 0) >= chunk)
            out.push({ label: `memindahkan Rp ${chunk.toLocaleString('id-ID')} ${unit} dari ${a.label.toLowerCase()} ke ${b.label.toLowerCase()}`, output: { values: { ...v, [a.id]: v[a.id] - chunk, [b.id]: (v[b.id] ?? 0) + chunk } } });
      return out;
    },
  };
}

/* ── put people where they are needed ──────────────────────────────────── */

/**
 * people: [{ id, label, role, skill: { zone: n } }]
 * zones: [{ id, label, need, unit, capacity, full, short, none }] where each
 * tier is { fx, feel, line }. `rest` zone: { id, label, rest: true }.
 * toll: { work: [vital, perHead, why], rest: [vital, perHead, why] }.
 */
export function crew(id, { people, zones, toll, next, open, close, headline, note, noun = 'orang' }) {
  const whereOf = (output) => Object.fromEntries((output?.assignments ?? []).map((a) => [a.item_id, a.zone_id]));
  const jobs = zones.filter((z) => !z.rest);
  const restZone = zones.find((z) => z.rest);
  const read = (output) => {
    const where = whereOf(output);
    const at = Object.fromEntries(zones.map((z) => [z.id, people.filter((p) => where[p.id] === z.id)]));
    const sum = Object.fromEntries(jobs.map((z) => [z.id, at[z.id].reduce((n, p) => n + (p.skill?.[z.id] ?? 0), 0)]));
    const tier = Object.fromEntries(jobs.map((z) => [z.id, sum[z.id] >= z.need ? 'full' : sum[z.id] >= Math.ceil(z.need * 0.6) ? 'short' : 'none']));
    return { where, at, sum, tier };
  };
  return {
    kind: 'crew',
    fallbackLabel: 'yang belum ditempatkan pulang',
    module: () => ({
      module_instance_id: id,
      module_type: 'drag_and_drop',
      payload: {
        items: people.map((p) => ({ id: p.id, label: p.label, role: p.role, skill: p.skill, quantity: 1 })),
        zones: zones.map((z) => ({ id: z.id, label: z.label, hint: z.hint, need: z.need, unit: z.unit, rest: !!z.rest, capacity: z.capacity })),
        default_assignments: [],
      },
    }),
    shows: () => [],
    resolve(output, w) {
      const s = read(output);
      const rows = [];
      const feel = [];
      const items = [];
      for (const z of jobs) {
        const t = z[s.tier[z.id]] ?? {};
        const who = listOf(s.at[z.id].map((p) => p.label)) || 'tidak ada orang';
        const src = `${z.label}: ${who}`;
        const own = rowsOf(t.fx, src);
        rows.push(...own);
        feel.push(...feelOf(t.feel, z.label));
        items.push({ id: z.id, label: z.label, action: `${s.sum[z.id]} dari ${z.need} ${z.unit}`, ok: s.tier[z.id] === 'full', rows: own, line: t.line, who });
      }
      const working = jobs.reduce((n, z) => n + s.at[z.id].length, 0);
      const resting = restZone ? s.at[restZone.id].length : people.length - working;
      if (toll?.work && working) rows.push({ vital: toll.work[0], delta: toll.work[1] * working, why: toll.work[2], source: `${working} ${noun} bekerja semalaman`, kind: 'choice' });
      if (toll?.rest && resting) rows.push({ vital: toll.rest[0], delta: toll.rest[1] * resting, why: toll.rest[2], source: `${resting} ${noun} beristirahat`, kind: 'choice' });
      const ctx = { ...s, working, resting, rows, w };
      const r = (x) => (typeof x === 'function' ? x(ctx) : x);
      const full = jobs.filter((z) => s.tier[z.id] === 'full');
      return {
        choice: full.length ? `Terpenuhi: ${listOf(full.map((z) => z.label.toLowerCase()))}` : 'Tidak ada pos yang terpenuhi',
        choiceId: jobs.map((z) => s.tier[z.id]).join('-'),
        rows,
        feel,
        next: r(next),
        open: r(open),
        close: r(close),
        headline: r(headline),
        note: r(note),
        items,
      };
    },
    neighbours(output) {
      const where = whereOf(output);
      const out = [];
      for (const p of people)
        for (const z of zones) {
          if (where[p.id] === z.id) continue;
          const then = { ...where, [p.id]: z.id };
          if (z.capacity && Object.values(then).filter((x) => x === z.id).length > z.capacity) continue;
          out.push({
            label: z.rest ? `mengistirahatkan ${p.label}` : `menempatkan ${p.label} di “${z.label}”`,
            output: { assignments: Object.entries(then).map(([item_id, zone_id]) => ({ item_id, zone_id, quantity: 1 })) },
          });
        }
      return out;
    },
  };
}

/* ── answer for it ─────────────────────────────────────────────────────── */

/**
 * The last beat of a realm. Instead of a blank page graded by keywords, the
 * player reconstructs their own run from memory: what fell furthest, which
 * decision did it, what must be guarded next. The room holds the same record
 * (the ledger), so the answer can be checked honestly.
 * stakes: { hit: fx, miss: fx } per right / wrong part.
 */
export function reckon(id, { asker, stakes, headline, note, feelWho, close }) {
  return {
    kind: 'reckon',
    module: (run) => ({ module_instance_id: id, module_type: 'account_statement', payload: { asker, parts: partsOf(run) } }),
    shows: () => [],
    resolve(output, w) {
      const parts = partsOf(w.run);
      const mask = output?.assume; // a replay keeps how well you knew your run
      const items = parts.map((p, i) => {
        const said = output?.answers?.[p.id];
        const ok = mask ? !!mask[i] : p.truth.includes(said);
        return {
          id: p.id,
          label: p.short,
          ok,
          said: p.options.find((o) => o.id === said)?.label ?? 'tidak dijawab',
          truth: p.options.find((o) => o.id === p.truth[0])?.label ?? '',
          evidence: p.evidence,
        };
      });
      const hits = items.filter((x) => x.ok).length;
      const rows = items.flatMap((x) => rowsOf(x.ok ? stakes.hit : stakes.miss, x.ok ? `Benar soal ${x.label}` : `Keliru soal ${x.label}`));
      return {
        choice: `${hits} dari ${items.length} jawaban sesuai catatan`,
        choiceId: `h${hits}`,
        rows,
        feel: feelWho.map((pid) => ({ id: pid, delta: (hits - 1.4) * 0.22, why: hits >= 2 ? 'Jawabanmu cocok dengan catatan mereka' : 'Catatan mereka berkata lain', source: 'Pertanggungjawaban' })),
        next: null,
        close,
        headline: headline(hits),
        note: note?.(items),
        items,
        mask: items.map((x) => x.ok),
      };
    },
    neighbours: () => [],
  };
}

function partsOf(run) {
  const { scenario, log, vitals } = run;
  const span = (id) => run.scale[id].span;
  const good = (id) => run.scale[id].good;
  const label = (id) => scenario.vitals.find((v) => v.id === id).label;
  const rows = log.flatMap((e) => e.outcome.rows.map((r) => ({ ...r, step: e.step })));

  // 1 · which vital was hit hardest, over the whole run
  const lost = scenario.vitals
    .map((v) => ({ id: v.id, w: rows.filter((r) => r.vital === v.id).reduce((n, r) => n + Math.min(0, (r.delta * good(v.id)) / span(v.id)), 0) }))
    .sort((a, b) => a.w - b.w);
  const near = (list, tie = 0.12) => list.filter((x) => x.w <= list[0].w * (1 - tie)).map((x) => x.id);

  // 2 · which decision took the most away
  const cost = log
    .map((e) => ({ id: `s${e.step}`, e, w: e.outcome.rows.filter((r) => r.kind === 'choice').reduce((n, r) => n + Math.min(0, (r.delta * good(r.vital)) / span(r.vital)), 0) }))
    .sort((a, b) => a.w - b.w);

  // 3 · which goal is furthest away now
  const gap = scenario.goals
    .map((g) => {
      const v = vitals.find((x) => x.id === g.vital);
      return { id: g.vital, w: (-(g.atLeast != null ? g.atLeast - v.value : v.value - g.atMost)) / span(g.vital) };
    })
    .sort((a, b) => a.w - b.w);

  const worst = lost[0];
  const worstRow = rows.filter((r) => r.vital === worst.id).sort((a, b) => a.delta * good(a.vital) - b.delta * good(b.vital))[0];
  const vitalOptions = scenario.vitals.map((v) => ({ id: v.id, label: v.label }));
  return [
    {
      id: 'price',
      lead: 'Yang paling banyak terkuras selama ini adalah',
      short: 'yang paling terkuras',
      options: vitalOptions,
      truth: near(lost),
      evidence: worstRow ? `${label(worst.id)}: ${worstRow.why}.` : '',
    },
    {
      id: 'cause',
      lead: 'Keputusan yang paling mahal adalah',
      short: 'keputusan termahal',
      options: log.map((e) => ({ id: `s${e.step}`, label: e.choice, meta: e.clock })),
      truth: near(cost),
      evidence: cost[0] ? `${cost[0].e.clock}: ${cost[0].e.outcome.priceText ?? cost[0].e.outcome.headline}` : '',
    },
    {
      id: 'next',
      lead: 'Karena itu, yang saya jaga lebih dulu adalah',
      short: 'yang harus dijaga',
      options: vitalOptions,
      truth: near(gap.map((x) => ({ ...x, w: x.w - 1 })), 0.02),
      evidence: `${label(gap[0].id)} paling dekat dengan batasnya, atau paling jauh dari sasarannya.`,
    },
  ];
}
