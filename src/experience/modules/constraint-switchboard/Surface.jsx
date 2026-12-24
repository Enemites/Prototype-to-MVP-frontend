// PLATFORM · Constraint Switchboard — "Panel Sekring".
//
// A breaker cabinet of constraints. One verb, repeated until it feels right:
//   flip   tap a breaker (or drag its lever up / down, keys 1–9, ↑ ↓ on a
//          focused breaker) — the LED, the meters, the lamp board of options
//          and the conflict list all change at once
//   look   hover / focus a breaker: dashed ghosts show what flipping it would
//          do (needle, lamps that would go dark or light, new conflicts)
//   lock   hold to lock the configuration — stamp, lamps freeze, output.
// toggle_state is respected: forced (red clamp, always ON), locked (padlock
// tag, stays OFF), unavailable (blank cover plate). A declared conflict trips
// the panel under conflict_policy 'block' (or is recorded under 'record');
// an empty feasible space always trips. Content never draws: it fills
// metrics, constraints, options, effects, conflicts and feasibility.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Lock, RotateCcw, X, Zap } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { useVoiceRun } from '../../voice/useVoiceRun';
import { normalize, evaluate, initialOn, ordered, toggled, byId, names, canCommit, actionData, fmt, fmtDelta, isGood, inDanger, pct, targetText, STATE_WORD } from './model';
import './constraint-switchboard.css';

const fine = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches;

function useCompact() {
  const q = '(max-width: 760px)';
  const [c, setC] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const f = () => setC(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, []);
  return c;
}

const conflictTitle = (m, k) => (k.kind === 'empty_space' ? 'Tidak ada rencana yang bisa jalan' : names(m, k.constraints).join(' × '));

export default function SwitchboardSurface({ pack, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const dock = mode === 'dock';
  const reduce = useReducedMotion();
  const compact = useCompact() || dock;
  const canHover = useMemo(fine, []);
  const start = useMemo(() => initialOn(m), [m]);
  const [on, setOn] = useState(start);
  const [flips, setFlips] = useState(0);
  const [hover, setHover] = useState(null);
  const [last, setLast] = useState(null);
  const [shake, setShake] = useState(null);
  const [locked, setLocked] = useState(false);
  const [say, setSay] = useState('');
  const onRef = useRef(on);
  onRef.current = on;
  const lockedRef = useRef(false);
  const talk = useVoiceRun();

  const ev = useMemo(() => evaluate(m, on), [m, on]);
  const hoverC = hover ? byId(m, hover) : null;
  const ghost = useMemo(() => (hoverC && !hoverC.fixed && !locked ? evaluate(m, toggled(m, on, hoverC.id)) : null), [m, on, hoverC, locked]);
  const ready = canCommit(m, ev);
  const dirty = on.join('|') !== start.join('|');

  /* ── grammar ───────────────────────────────────────────────────── */
  const reject = useCallback((key, text, c) => {
    sfx.thud?.();
    haptic([10, 30, 10]);
    setShake(key);
    setSay(text);
    if (c) setLast({ id: c.id, rejected: true, n: Date.now() });
    setTimeout(() => setShake((s) => (s === key ? null : s)), 450);
  }, []);

  const flip = useCallback(
    (id, want) => {
      if (lockedRef.current) return;
      const c = byId(m, id);
      if (!c) return;
      const cur = onRef.current;
      const isOn = cur.includes(id);
      if (c.fixed) return reject(id, `${c.label}: ${STATE_WORD[c.state].toLowerCase()}. ${c.reason ?? ''}`, c);
      const next = want ?? !isOn;
      if (next === isOn) return;
      if (next && m.maxOn != null && cur.length >= m.maxOn) return reject('load', `Panel penuh: paling banyak ${m.maxOn} batasan aktif. Matikan satu dulu.`);
      const nextOn = next ? ordered(m, [...cur, id]) : cur.filter((x) => x !== id);
      onRef.current = nextOn;
      setOn(nextOn);
      setHover(null);
      setFlips((f) => f + 1);
      setLast({ id, on: next, n: Date.now() });
      // the sound says which way the goals went before the eye gets there
      const push = Object.entries(m.effects[id] ?? {}).reduce((t, [k, d]) => {
        const v = m.metrics.find((x) => x.id === k);
        return t + (v && targetOf(m, v) && d ? (isGood(v, next ? d : -d) ? 1 : -1) * Math.abs(d) : 0);
      }, 0);
      if (push) setTimeout(() => (push > 0 ? sfx.gain(nextOn.length) : sfx.loss()), 90);
      if (next) {
        sfx.lift();
        haptic(10);
      } else {
        sfx.drop();
        haptic(6);
      }
    },
    [m, reject]
  );

  const reset = useCallback(() => {
    if (lockedRef.current) return;
    onRef.current = start;
    setOn(start);
    setFlips((f) => f + 1);
    setLast(null);
    sfx.whoosh();
    setSay('Panel kembali ke posisi awal.');
  }, [start]);

  /* ── what changed: sounds + announcement ──────────────────────── */
  const prev = useRef(ev);
  useEffect(() => {
    const p = prev.current;
    prev.current = ev;
    if (p === ev) return;
    const fresh = ev.conflicts.filter((k) => !p.conflicts.some((q) => q.id === k.id));
    if (fresh.length) {
      setTimeout(() => sfx.spark(), 70);
      haptic([8, 24, 8]);
    }
    if (ev.objectiveMet != null && ev.objectiveMet !== p.objectiveMet) setTimeout(() => (ev.objectiveMet ? sfx.up() : sfx.down()), 150);
    if (ev.empty && !p.empty) setTimeout(() => sfx.alarm(), 220);
    if (last && !last.rejected) {
      const c = byId(m, last.id);
      const vals = m.metrics.map((v) => `${v.label} ${fmt(v, ev.values[v.id])}`).join(', ');
      const conf = ev.conflicts.length ? ` Konflik: ${ev.conflicts.map((k) => conflictTitle(m, k)).join('; ')}.` : '';
      const obj = ev.objectiveMet == null ? '' : ev.objectiveMet ? ' Target tercapai.' : ' Target belum tercapai.';
      setSay(`${c?.label} ${last.on ? 'dinyalakan' : 'dimatikan'}. ${vals}. ${ev.lit.length} dari ${m.options.length} rencana masih bisa jalan.${conf}${obj}`);
      // voice: one line per flip — a trip (no feasible option left, or a fresh
      // conflict: announcer) outranks what the breaker itself did (system), all
      // P1; a new flip cuts what is left of the last one (the panel moved on)
      const tripped = ev.declared.find((k) => k.reason && !p.declared.some((q) => q.id === k.id));
      const own = last.on ? c?.on_text : c?.off_text;
      const line = ev.empty && !p.empty && pack?.empty_space_reason ? [pack.empty_space_reason, { by: 'announcer', pri: 1, delay: 260 }] : tripped ? [tripped.reason, { by: 'announcer', pri: 1, delay: 200 }] : own ? [own, { by: 'system', pri: 1, delay: 160 }] : null;
      talk.stop();
      if (line) talk.say([line]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev]);

  /* ── keyboard: 1–9 flip, Esc back to start ────────────────────── */
  useEffect(() => {
    if (dock) return undefined;
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || lockedRef.current || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= Math.min(9, m.constraints.length)) {
        e.preventDefault();
        flip(m.constraints[n - 1].id);
      } else if (e.key === 'Escape') reset();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [dock, m, flip, reset]);

  /* ── outputs ──────────────────────────────────────────────────── */
  useEffect(() => {
    onChange?.({ ...actionData(m, ev, flips), ...(ready ? {} : { partial: true }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ev, flips]);
  useEffect(() => {
    onPreview?.(ghost ? actionData(m, ghost, flips) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghost]);

  const commit = () => {
    if (lockedRef.current || !ready) return;
    lockedRef.current = true;
    setLocked(true);
    setHover(null);
    setTimeout(() => sfx.stamp?.(), 160);
    haptic([14, 50, 24]);
    setSay(`Konfigurasi dikunci: ${ev.on.length} batasan aktif, ${ev.lit.length} opsi tetap layak.${ev.conflicts.length ? ` ${ev.conflicts.length} konflik dicatat.` : ''}`);
    const out = {
      module_type: 'constraint_switchboard',
      feature_type: 'experimental_candidate',
      action_data: actionData(m, ev, flips),
      captured_at: new Date().toISOString(),
    };
    setTimeout(() => onComplete?.(out), 260);
  };

  /* ── pieces ───────────────────────────────────────────────────── */
  const conflictNo = {};
  ev.declared.forEach((k, i) => k.constraints.forEach((id) => (conflictNo[id] ??= i + 1)));
  const ghostConf = new Set((ghost?.declared ?? []).filter((k) => !ev.declared.some((q) => q.id === k.id)).flatMap((k) => k.constraints));

  const n = m.constraints.length;
  const cols = compact ? (n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4) : n <= 7 ? n : Math.ceil(n / 2);
  const cabinet = (
    <div className={`cs-cabinet ${shake === 'load' ? 'cs-shake' : ''}`} data-trip={!ready && !locked ? 'true' : 'false'} data-testid="cabinet">
      {['left-2.5 top-2.5', 'right-2.5 top-2.5', 'left-2.5 bottom-2.5', 'right-2.5 bottom-2.5'].map((p) => (
        <span key={p} className={`cs-screw ${p}`} aria-hidden />
      ))}
      <div className="flex items-center gap-2 flex-wrap px-1 min-h-[28px]">
        {!ready && !locked && <span className="cs-trip wm-blink">Trip · {ev.empty ? 'ruang kosong' : 'konflik'}</span>}
        <span className="ml-auto flex items-center gap-2">
          {m.maxOn != null && (
            <span className="cs-load flex items-center gap-1" data-full={ev.on.length >= m.maxOn ? 'true' : 'false'} aria-label={`Beban panel ${ev.on.length} dari ${m.maxOn}`}>
              <span className="cs-zone mr-1">Beban</span>
              {Array.from({ length: m.maxOn }, (_, i) => (
                <span key={i} className="cs-pip" data-on={i < ev.on.length ? 'true' : 'false'} />
              ))}
            </span>
          )}
          {dirty && !locked && !dock && (
            <button type="button" className="xp-btn h-7 px-2.5 text-[12px]" onClick={reset} title="Esc">
              <RotateCcw className="h-3 w-3" aria-hidden /> Posisi awal
            </button>
          )}
        </span>
      </div>
      <div
        className="mt-3 grid gap-x-2.5 gap-y-4 sm:gap-x-3.5 justify-center"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, ${compact ? '1fr' : '124px'}))` }}
        role="group"
        aria-label="Sakelar batasan"
      >
        {m.constraints.map((c, i) => (
          <Breaker
            key={c.id}
            c={c}
            i={i}
            m={m}
            isOn={on.includes(c.id)}
            conflict={conflictNo[c.id]}
            ghostConf={ghostConf.has(c.id)}
            hovered={hover === c.id}
            shake={shake === c.id}
            locked={locked}
            compact={compact}
            reduce={reduce}
            canHover={canHover}
            onFlip={flip}
            onHover={setHover}
          />
        ))}
      </div>
      <AnimatePresence>
        {locked && (
          <motion.div className="cs-stamp" initial={reduce ? false : { opacity: 0, scale: 1.8, x: '-50%', y: '-50%', rotate: -14 }} animate={{ opacity: 1, scale: 1, x: '-50%', y: '-50%', rotate: -8 }} transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.12 }}>
            Dikunci
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const board = <Board m={m} ev={ev} ghost={ghost} compact={compact} />;
  const slip = <Slip m={m} ev={ev} hoverC={hoverC} on={on} last={last} locked={locked} />;
  const conflicts = <Conflicts m={m} ev={ev} ghost={ghost} hoverC={hoverC} compact={compact} />;

  if (dock) {
    return (
      <div className="w-full grid gap-3">
        <Strip m={m} ev={ev} ghost={ghost} />
        {cabinet}
        <span className="sr-only" aria-live="polite">
          {say}
        </span>
      </div>
    );
  }

  const blocker = ev.empty ? ev.conflicts.find((k) => k.kind === 'empty_space') : ev.declared[0];
  const footer = locked ? (
    <Landed m={m} ev={ev} onReplay={onReplay} />
  ) : (
    <CommitBar
      ready={ready && (flips > 0 || ev.objectiveMet !== false)}
      hint={ready && flips === 0 ? 'Nyalakan satu batasan' : ev.empty ? 'Tidak ada yang bisa dilakukan. Matikan satu batasan' : blocker ? `Konflik: ${conflictTitle(m, blocker)}. Matikan salah satu` : 'Nyalakan satu batasan'}
      label={`Pakai ${ev.on.length} batasan ini`}
      onCommit={commit}
      note={ready && flips > 0 ? (ev.declared.length ? 'Ada dua batasan yang bentrok' : ev.objectiveMet === false ? 'Sasarannya belum tercapai' : null) : null}
    />
  );

  return (
    <ModuleStage
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      wide
      footer={footer}
    >
      {compact ? (
        <div className="grid gap-3 grid-cols-[minmax(0,1fr)]">
          <div className="sticky top-0 z-20 -mx-4 px-4 py-2.5 cs-sticky">
            <Goals m={m} ev={ev} last={last} />
          </div>
          <SwitchRows m={m} ev={ev} on={on} last={last} shake={shake} locked={locked} reduce={reduce} onFlip={flip} />
          {board}
        </div>
      ) : (
        <div className="grid gap-6 items-start" style={{ gridTemplateColumns: 'minmax(0,1fr) 330px' }}>
          <div className="grid gap-4 min-w-0">
            {cabinet}
            {board}
          </div>
          <div className="grid gap-3 min-w-0">
            <div className="cs-panel grid gap-4">
              {[...m.metrics].sort((a, b) => !!targetOf(m, b) - !!targetOf(m, a)).map((v) => (
                <Meter key={v.id} v={v} ev={ev} ghost={ghost} m={m} />
              ))}
            </div>
            {slip}
            {(ev.conflicts.length > 0 || (ghost?.conflicts.length ?? 0) > 0) && conflicts}
          </div>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

const targetOf = (m, v) => m.objective?.targets.find((t) => t.metric === v.id) ?? null;
/** "butuh 55", or how far it still is once something moved. */
const needText = (v, t) => (t.min != null ? `butuh ${fmt(v, t.min)}` : `paling banyak ${fmt(v, t.max)}`);

/** Phones: the goals as bars with their mark, everything else as one quiet line. */
function Goals({ m, ev, last }) {
  const moved = (v) => (last && !last.rejected ? (m.effects[last.id]?.[v.id] ?? 0) * (last.on ? 1 : -1) : 0);
  const goals = m.metrics.filter((v) => targetOf(m, v));
  const rest = m.metrics.filter((v) => !targetOf(m, v));
  return (
    <div data-testid="readout-strip">
      <div className="grid gap-x-4 gap-y-2" style={{ gridTemplateColumns: `repeat(${Math.min(3, goals.length || 1)}, minmax(0,1fr))` }}>
        {goals.map((v) => {
          const val = ev.values[v.id];
          const t = targetOf(m, v);
          const met = ev.targets.find((x) => x.metric === v.id)?.met;
          return (
            <div key={v.id} className="min-w-0">
              <div className="text-[13px] leading-tight truncate">{goals.length > 2 ? v.short : v.label}</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <motion.b key={val} initial={{ scale: 1.25 }} animate={{ scale: 1 }} className="text-[20px] leading-none origin-left" style={{ color: met ? 'var(--xp-stable)' : 'var(--xp-ink)' }}>
                  {fmt(v, val)}
                </motion.b>
                {moved(v) !== 0 && (
                  <em key={last.n} className="cs-throw" style={{ color: isGood(v, moved(v)) ? 'var(--xp-stable)' : 'var(--xp-signal)' }} aria-hidden>
                    {fmtDelta(v, moved(v))}
                  </em>
                )}
                <span className="text-[13px] whitespace-nowrap" style={{ color: met ? 'var(--xp-stable)' : 'var(--xp-ink-2)' }}>
                  {met ? '✓ cukup' : goals.length > 2 ? `${t.min != null ? 'min' : 'maks'} ${fmt(v, t.min ?? t.max)}` : needText(v, t)}
                </span>
              </div>
              <Scale v={v} val={val} target={t} mini />
            </div>
          );
        })}
      </div>
      {rest.length > 0 && (
        <p className="text-[13px] mt-2" style={{ color: 'var(--xp-ink-2)' }}>
          {rest.map((v) => `${v.label} ${fmt(v, ev.values[v.id])}`).join(' · ')}
        </p>
      )}
    </div>
  );
}

/**
 * Phones: one row per limit. The row is the switch, its effect is written on
 * it, and what the last flip opened or closed appears right under the finger.
 */
function SwitchRows({ m, ev, on, last, shake, locked, reduce, onFlip }) {
  const rows = [...m.constraints].filter((c) => c.state !== 'unavailable').sort((a, b) => !!a.fixed - !!b.fixed);
  const clash = (id) => ev.declared.find((k) => k.constraints.includes(id));
  const change = useMemo(() => {
    if (!last || last.rejected) return null;
    const before = evaluate(m, on.includes(last.id) ? on.filter((x) => x !== last.id) : ordered(m, [...on, last.id]));
    const label = (id) => m.options.find((o) => o.id === id)?.label;
    return { opens: ev.lit.filter((x) => !before.lit.includes(x)).map(label), shuts: before.lit.filter((x) => !ev.lit.includes(x)).map(label) };
  }, [m, on, last, ev]);
  return (
    <div className="cs-rows" role="group" aria-label="Batasan" data-testid="cabinet">
      {rows.map((c) => {
        const isOn = on.includes(c.id);
        const k = clash(c.id);
        const locked_ = c.fixed && !isOn;
        const fx = locked_ ? [] : Object.entries(m.effects[c.id] ?? {}).map(([id, d]) => [m.metrics.find((v) => v.id === id), d]).filter(([v, d]) => v && d && (isOn || targetOf(m, v)));
        const just = last?.id === c.id;
        return (
          <div key={c.id} className={`cs-row ${shake === c.id ? 'cs-shake' : ''}`} data-on={isOn || undefined} data-fixed={c.fixed || undefined} data-conflict={k ? 'true' : undefined} data-testid={`breaker-${c.id}`}>
            <button type="button" role="switch" aria-checked={isOn} aria-disabled={c.fixed || locked} disabled={locked} data-testid={`switch-${c.id}`} onClick={() => onFlip(c.id)}>
              <span className="min-w-0">
                <b>{c.label}</b>
                <span className="cs-row-fx">
                  {fx.map(([v, d]) => (
                    <span key={v.id} style={{ color: isGood(v, d) ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
                      {v.label} {fmtDelta(v, d)}
                    </span>
                  ))}
                </span>
              </span>
              {c.fixed ? (
                <span className="cs-row-lock">
                  <Lock className="h-3.5 w-3.5" aria-hidden /> {isOn ? 'Wajib' : 'Belum bisa'}
                </span>
              ) : (
                <span className="cs-row-sw" aria-hidden>
                  <motion.i initial={false} animate={{ x: isOn ? 24 : 0 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 700, damping: 32 }} />
                </span>
              )}
            </button>
            {(just || k) && !locked && (
              <motion.div className="cs-row-say" initial={reduce ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                {k ? (
                  <p style={{ color: 'var(--xp-signal)' }}>
                    Bentrok dengan {names(m, k.constraints.filter((x) => x !== c.id)).join(' dan ')}. {just && k.reason}
                  </p>
                ) : last.rejected ? (
                  <p>{c.reason}</p>
                ) : (
                  <>
                    {(isOn ? c.on_text : c.off_text) && <p>{isOn ? c.on_text : c.off_text}</p>}
                    {change?.opens.length > 0 && <p style={{ color: 'var(--xp-stable)' }}>Sekarang bisa: {change.opens.join(', ')}</p>}
                    {change?.shuts.length > 0 && <p style={{ color: 'var(--xp-caution)' }}>Tidak bisa lagi: {change.shuts.join(', ')}</p>}
                  </>
                )}
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── one breaker ─────────────────────────────────────────────────── */
function Breaker({ c, i, m, isOn, conflict, ghostConf, hovered, shake, locked, compact, reduce, canHover, onFlip, onHover }) {
  const drag = useRef(null);
  const suppress = useRef(false);
  const slotH = compact ? 62 : 84;
  const leverH = compact ? 28 : 38;
  const travel = slotH - 8 - leverH;
  const fx = Object.entries(m.effects[c.id] ?? {})
    .map(([k, d]) => [m.metrics.find((v) => v.id === k), d])
    .filter(([v, d]) => v && d)
    .slice(0, compact ? 2 : 3);
  const st = c.state;
  const fxText = fx.map(([v, d]) => `${v.label} ${fmtDelta(v, d)}`).join(', ');
  const aria = `${c.kicker}: ${c.label}. ${isOn ? 'Aktif' : 'Mati'}.${c.fixed ? ` ${STATE_WORD[st]}: ${c.reason ?? ''}` : ''}${fxText ? ` Saat aktif: ${fxText}.` : ''}${conflict ? ' Dalam konflik.' : ''}`;

  const down = (e) => {
    if (locked || c.fixed) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { y0: e.clientY, pid: e.pointerId, done: false };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* best-effort */
    }
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.pid !== e.pointerId || d.done) return;
    const dy = e.clientY - d.y0;
    if (Math.abs(dy) < 10) return;
    d.done = true;
    suppress.current = true;
    onFlip(c.id, dy < 0);
  };
  const up = () => {
    drag.current = null;
    setTimeout(() => (suppress.current = false), 0);
  };

  return (
    <div
      className={`cs-breaker ${shake ? 'cs-shake' : ''}`}
      data-on={isOn ? 'true' : 'false'}
      data-state={st}
      data-fixed={c.fixed ? 'true' : 'false'}
      data-conflict={conflict ? 'true' : 'false'}
      data-ghostconf={ghostConf ? 'true' : 'false'}
      data-hover={hovered && !c.fixed ? 'true' : 'false'}
      data-testid={`breaker-${c.id}`}
    >
      <div className="cs-tape xp-paper" aria-hidden>
        <div className="cs-tape-k">{c.kicker}</div>
        <div className="cs-tape-l">{c.label}</div>
      </div>
      <div className="relative">
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          aria-disabled={c.fixed || locked}
          aria-label={aria}
          className="cs-body"
          disabled={locked}
          data-testid={`switch-${c.id}`}
          onClick={() => {
            if (suppress.current) return;
            onFlip(c.id);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              onFlip(c.id, e.key === 'ArrowUp');
            }
          }}
          onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(c.id)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && onHover((h) => (h === c.id ? null : h))}
          onFocus={(e) => {
            if (canHover || e.currentTarget.matches?.(':focus-visible')) onHover(c.id);
          }}
          onBlur={() => onHover((h) => (h === c.id ? null : h))}
        >
          {!compact && i < 9 && <span className="cs-key">{i + 1}</span>}
          <span className="cs-ledrow">
            <span className="cs-led" /> Nyala
          </span>
          <span className="cs-slot" style={{ height: slotH }}>
            <motion.span
              className="cs-lever"
              style={{ height: leverH }}
              initial={false}
              animate={{ y: isOn ? 0 : travel }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 760, damping: 28, mass: 0.7 }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            />
            {st === 'forced' && (
              <span className="cs-clamp">
                <Lock className="h-2.5 w-2.5" aria-hidden /> Wajib
              </span>
            )}
            {st === 'locked' && (
              <span className="cs-tag">
                <Lock className="h-2.5 w-2.5" aria-hidden /> Kunci
              </span>
            )}
          </span>
          <span className="cs-off">Mati</span>
          {conflict && (
            <span className="cs-zap" aria-hidden>
              <Zap className="h-3 w-3" /> {conflict}
            </span>
          )}
        </button>
        {st === 'unavailable' && (
          <span className="cs-cover" aria-hidden>
            Tidak
            <br />
            tersedia
          </span>
        )}
      </div>
      {fx.length > 0 && st !== 'unavailable' && (
        <div className="cs-fx" aria-hidden>
          {fx.map(([v, d]) => (
            <span key={v.id} style={{ color: isGood(v, d) ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
              {fmtDelta(v, d)} <span style={{ color: 'var(--xp-ink-3)' }}>{v.label.split(' ')[0]}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── the annunciator board: options lit = still feasible ─────────── */
function Board({ m, ev, ghost, compact }) {
  if (!m.options.length) return null;
  const darkWhy = (d) => {
    if (d.by.length) return `Tidak bisa selama ada ${names(m, d.by).join(', ')}`;
    return `Butuh ${d.missing.map((id) => `${byId(m, id)?.label}${byId(m, id)?.fixed ? ' (belum bisa)' : ''}`).join(', ')}`;
  };
  return (
    <div className="cs-board" data-empty={ev.empty ? 'true' : 'false'} data-testid="feasible-board">
      <div className="flex items-center justify-between gap-2">
        <span className="cs-zone">Yang masih bisa dilakukan</span>
        <span className="xp-mono text-[12px] flex items-center gap-1.5" style={{ color: ev.empty ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
          <motion.span key={ev.lit.length} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="inline-block text-[14px]" style={{ color: ev.empty ? 'var(--xp-signal)' : '#f1d8a0' }}>
            {ev.lit.length}
          </motion.span>
          dari {m.options.length}
          {ghost && ghost.lit.length !== ev.lit.length && <span style={{ color: 'var(--xp-info)' }}>→ {ghost.lit.length}</span>}
        </span>
      </div>
      <div className="grid gap-2 mt-2.5" style={{ gridTemplateColumns: compact ? 'repeat(2, minmax(0,1fr))' : 'repeat(auto-fill, minmax(168px, 1fr))' }}>
        {m.options.map((o) => {
          const lit = ev.lit.includes(o.id);
          const g = ghost ? ghost.lit.includes(o.id) : lit;
          const change = g !== lit ? (g ? 'on' : 'off') : '';
          const d = ev.dark[o.id];
          return (
            <div key={o.id} className="cs-tile" data-lit={lit ? 'true' : 'false'} data-ghost={change} data-testid={`option-${o.id}`} role="status" aria-label={`${o.label}: ${lit ? 'layak' : darkWhy(d)}`}>
              <span key={lit ? 'on' : 'off'} className={lit ? 'cs-flash-on' : 'cs-flash-off'} aria-hidden />
              <div className="cs-tile-l">{o.label}</div>
              <div className="cs-tile-s" style={change ? { color: change === 'on' ? 'var(--xp-stable)' : '#b03a10', fontWeight: 600 } : undefined}>{change ? (change === 'on' ? 'Akan bisa' : 'Tidak akan bisa lagi') : lit ? o.detail : darkWhy(d)}</div>
            </div>
          );
        })}
      </div>
      {ev.empty && (
        <div className="mt-2.5 xp-mono text-[12px] " style={{ color: 'var(--xp-signal)' }}>
          Dengan batasan ini tidak ada rencana yang bisa jalan. Matikan salah satu.
        </div>
      )}
    </div>
  );
}

/* ── readout ─────────────────────────────────────────────────────── */
function Meter({ v, ev, ghost, m }) {
  const val = ev.values[v.id];
  const d = ev.delta[v.id];
  const g = ghost ? ghost.values[v.id] : null;
  const t = m.objective?.targets.find((x) => x.metric === v.id);
  const ok = ev.targets.find((x) => x.metric === v.id)?.met;
  const danger = inDanger(v, val);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13.5px]">
          {v.label}
          {t && <span style={{ color: ok ? 'var(--xp-stable)' : 'var(--xp-ink-3)' }}> · {ok ? '✓ cukup' : needText(v, t)}</span>}
        </span>
        <span className="flex items-baseline gap-1.5">
          {g != null && g !== val && (
            <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-info)' }}>
              → {fmt(v, g)}
            </span>
          )}
          <span className="xp-mono text-[18px] leading-none" style={{ color: danger ? 'var(--xp-signal)' : 'var(--xp-ink)' }}>
            {fmt(v, val)}
          </span>
          <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
            {v.unit}
          </span>
          <motion.span key={d} initial={{ y: -4, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="xp-mono text-[12px] w-[38px] text-right" style={{ color: Math.abs(d) < 1e-9 ? 'var(--xp-ink-4)' : isGood(v, d) ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
            {fmtDelta(v, d)}
          </motion.span>
        </span>
      </div>
      <Scale v={v} val={val} ghost={g} target={t} />
    </div>
  );
}

function Scale({ v, val, ghost, target, mini }) {
  const band = target ? [pct(v, target.min ?? v.min), pct(v, target.max ?? v.max)] : null;
  const dz = [];
  if (v.danger?.below != null) dz.push([0, pct(v, v.danger.below)]);
  if (v.danger?.above != null) dz.push([pct(v, v.danger.above), 100]);
  return (
    <div className="cs-scale mt-1.5" data-mini={mini ? 'true' : 'false'} aria-hidden>
      {!mini && (
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 26" preserveAspectRatio="none">
          {Array.from({ length: 21 }, (_, i) => (
            <line key={i} x1={i * 5} x2={i * 5} y1={i % 2 ? 19 : 14} y2="26" stroke="rgba(26,25,21,0.35)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
      )}
      {dz.map(([a, b], i) => (
        <span key={i} className="cs-danger" style={{ left: `${a}%`, width: `${b - a}%` }} />
      ))}
      {band && <span className="cs-band" style={{ left: `${band[0]}%`, width: `${Math.max(0, band[1] - band[0])}%` }} />}
      {!mini && <span className="cs-basemark" style={{ left: `${pct(v, v.base)}%` }} title="tanpa batasan" />}
      {ghost != null && ghost !== val && <span className="cs-ghost" style={{ left: `${pct(v, ghost)}%` }} />}
      <motion.span className="cs-needle" data-danger={inDanger(v, val) ? 'true' : 'false'} initial={false} animate={{ left: `${pct(v, val)}%` }} transition={{ type: 'spring', stiffness: 220, damping: 16 }} />
    </div>
  );
}

/** Phones (and the dock): a sticky strip — mission lamp, mini meters, lamps and conflicts at a glance. */
function Strip({ m, ev, ghost }) {
  return (
    <div className="grid gap-2" data-testid="readout-strip">
      <div className="flex items-center gap-2 min-w-0">
        {m.objective && <span className="cs-lamp" style={{ width: 14, height: 14 }} data-met={ev.objectiveMet ? 'true' : 'false'} aria-hidden />}
        {m.objective && (
          <span className="text-[12px] truncate min-w-0" style={{ color: 'var(--xp-ink-2)' }}>
            {m.objective.label}
          </span>
        )}
        <span className="ml-auto flex-none text-[12px] flex items-center gap-2">
          <span style={{ color: ev.empty ? 'var(--xp-signal)' : '#f1d8a0' }}>
            {ev.lit.length} dari {m.options.length} rencana
          </span>
          {ev.conflicts.length > 0 && (
            <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--xp-signal)' }}>
              <Zap className="h-3 w-3" aria-hidden /> {ev.conflicts.length}
            </span>
          )}
        </span>
      </div>
      <div className="grid gap-x-3 gap-y-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(2, m.metrics.length)}, minmax(0,1fr))` }}>
        {m.metrics.map((v) => {
          const val = ev.values[v.id];
          const d = ev.delta[v.id];
          const t = m.objective?.targets.find((x) => x.metric === v.id);
          const met = t ? ev.targets.find((x) => x.metric === v.id)?.met : null;
          return (
            <div key={v.id} className="min-w-0">
              <div className="flex items-baseline gap-1 min-w-0">
                <span className="text-[12px] truncate" style={{ color: 'var(--xp-ink-3)' }}>
                  {v.short}
                </span>
                <span className="text-[13px] ml-auto" style={{ color: inDanger(v, val) ? 'var(--xp-signal)' : met === false ? 'var(--xp-caution)' : 'var(--xp-ink)' }}>
                  {fmt(v, val)}
                </span>
              </div>
              <Scale v={v} val={val} ghost={ghost ? ghost.values[v.id] : null} target={t} mini />
              <div className="text-[12px] mt-0.5" style={{ color: Math.abs(d) < 1e-9 ? 'var(--xp-ink-4)' : isGood(v, d) ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
                {fmtDelta(v, d)}
                {met != null && <span style={{ color: met ? 'var(--xp-stable)' : 'var(--xp-ink-4)' }}> · {met ? '✓' : targetText(v, t).replace(`${v.short} `, '')}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Conflicts({ m, ev, ghost, hoverC, compact }) {
  const fresh = (ghost?.conflicts ?? []).filter((k) => !ev.conflicts.some((q) => q.id === k.id));
  return (
    <div className="cs-panel" data-testid="conflicts" style={ev.conflicts.length ? { boxShadow: 'inset 0 0 0 1px rgba(255,91,31,0.4)' } : undefined}>
      <div className="flex items-center justify-between gap-2">
        <span className="cs-zone">Konflik</span>
        <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
          {m.policy === 'block' ? 'harus diselesaikan dulu' : 'dicatat sebagai risiko'}
        </span>
      </div>
      {ev.conflicts.length === 0 && !compact && (
        <div className="mt-1.5 flex items-center gap-2 text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--xp-stable)' }} /> Semua batasan aktif bisa dipenuhi bersama.
        </div>
      )}
      <ul className="grid gap-2 mt-1.5">
        {ev.conflicts.map((k) => (
          <motion.li key={k.id} className="flex gap-2" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
            <Zap className="h-3.5 w-3.5 flex-none mt-0.5 wm-flicker" style={{ color: 'var(--xp-signal)' }} aria-hidden />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold leading-snug" style={{ color: 'var(--xp-ink)' }}>
                {conflictTitle(m, k)}
                {k.kind === 'declared' && ev.declared.length > 1 && <span className="xp-mono text-[12px] ml-1.5" style={{ color: 'var(--xp-signal)' }}>#{ev.declared.indexOf(k) + 1}</span>}
              </div>
              <p className="text-[12px] leading-snug mt-0.5" style={{ color: 'var(--xp-ink-3)' }}>
                {k.reason}
              </p>
            </div>
          </motion.li>
        ))}
        {hoverC &&
          fresh.map((k) => (
            <li key={`g-${k.id}`} className="xp-mono text-[12px] leading-snug rounded-md px-2 py-1.5" style={{ color: 'var(--xp-info)', border: '1px dashed rgba(143,179,255,0.45)' }}>
              Jika {hoverC.label} {ev.on.includes(hoverC.id) ? 'dimatikan' : 'dinyalakan'}: {conflictTitle(m, k)}
            </li>
          ))}
      </ul>
    </div>
  );
}

/** The paper slip: what this breaker does (look), what it just did (flip), why it is fixed. */
function Slip({ m, ev, hoverC, on, last, locked }) {
  let kicker;
  let text;
  let key;
  if (locked) {
    kicker = 'Sudah dipasang';
    text = `${ev.on.length ? names(m, ev.on).join(', ') : 'Tanpa batasan aktif'}.`;
    key = 'locked';
  } else if (hoverC) {
    const isOn = on.includes(hoverC.id);
    if (hoverC.fixed) {
      kicker = `${STATE_WORD[hoverC.state]} · ${hoverC.label}`;
      text = hoverC.reason ?? 'Status batasan ini ditetapkan konten.';
    } else {
      kicker = `Jika ${isOn ? 'dimatikan' : 'dinyalakan'} · ${hoverC.label}`;
      text = (isOn ? hoverC.off_text : hoverC.on_text) ?? (isOn ? 'Batasan dilepas: efeknya hilang dari pembacaan.' : 'Efeknya masuk ke pembacaan.');
    }
    key = `h-${hoverC.id}-${isOn}`;
  } else if (last) {
    const c = byId(m, last.id);
    if (last.rejected) {
      kicker = `${STATE_WORD[c.state]} · ${c.label}`;
      text = c.reason ?? 'Status batasan ini ditetapkan konten.';
    } else {
      kicker = `${last.on ? 'Dinyalakan' : 'Dimatikan'} · ${c.label}`;
      text = (last.on ? c.on_text : c.off_text) ?? (last.on ? 'Akibatnya terlihat di samping.' : 'Akibatnya hilang.');
    }
    key = `l-${last.n}`;
  } else {
    kicker = 'Tujuanmu';
    text = m.objective?.description ?? 'Nyalakan satu batasan untuk melihat akibatnya.';
    key = 'intro';
  }
  return (
    <div className="min-h-[64px]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={key} className="cs-slip xp-paper" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.16 }} data-testid="slip">
          <div className="text-[12px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {kicker}
          </div>
          <p className="xp-serif text-[14px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink)' }}>
            {text}
          </p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ── after the lock ──────────────────────────────────────────────── */
function Landed({ m, ev, onReplay }) {
  const moved = m.metrics.filter((v) => Math.abs(ev.delta[v.id]) > 1e-9);
  return (
    <motion.div className="mx-auto w-full max-w-[820px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">
          {ev.on.length} batasan dipasang, {ev.lit.length} dari {m.options.length} rencana masih bisa jalan
        </div>
        <div className="mt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
          {ev.objectiveMet != null && (
            <span className="xp-chip wm-pop" style={{ color: ev.objectiveMet ? 'var(--xp-stable)' : 'var(--xp-caution)' }}>
              {ev.objectiveMet ? 'Target tercapai' : 'Target meleset'}
            </span>
          )}
          {moved.map((v) => {
            const d = ev.delta[v.id];
            return (
              <span key={v.id} className="xp-chip wm-pop" style={{ color: isGood(v, d) ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
                {v.label} {fmtDelta(v, d)}
              </span>
            );
          })}
          {ev.conflicts.length > 0 && (
            <span className="xp-chip wm-pop" style={{ color: 'var(--xp-signal)' }}>
              <Zap className="h-3 w-3" aria-hidden /> {ev.conflicts.length} konflik dicatat
            </span>
          )}
        </div>
      </div>
      {onReplay && (
        <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
          <RotateCcw className="h-3.5 w-3.5" /> Main lagi
        </button>
      )}
    </motion.div>
  );
}
