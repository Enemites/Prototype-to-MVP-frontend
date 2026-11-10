// PLATFORM · Stake Wager — "Meja Taruhan".
//
// The decision is already on the table; this module asks how hard you stand
// behind it. One physical gesture carries it all:
//   push   drag your chip stack forward across the printed bands (or tap a
//          band, or arrow keys) — distance = declared confidence, the band =
//          stake level (its multipliers), the stack height = risk budget
//   read   the payoff piles grow live: if right (+), if wrong (−), the expected
//          value at your own confidence, and a dashed break-even line — below
//          it the bet loses by your own estimate
//   reason optionally pin one reason chip (content-provided)
//   place  hold to place: the stack slams, the stamp lands, the calibration
//          record is captured (score is not changed here).
// Content never draws: it fills the decision, evidence, stake_options,
// risk_budget, confidence bounds and reasons.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Lock, RotateCcw } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, wager, actionData, fmt, fmtX } from './model';
import './stake.css';

const TIER_COLORS = ['#8fb3ff', '#62ffb6', '#ffc24b', '#ff8a4c', '#ff5b1f'];
const tierColor = (m, t) => TIER_COLORS[Math.round((t.index / Math.max(1, m.tiers.length - 1)) * (TIER_COLORS.length - 1))];
const STRENGTH = {
  strong: { marks: '▲▲▲', color: '#0a7a4b', word: 'kuat' },
  medium: { marks: '▲▲', color: '#6b5a2a', word: 'sedang' },
  weak: { marks: '▲', color: '#8a7a5a', word: 'lemah' },
  against: { marks: '▼', color: '#c23a0c', word: 'melawan' },
};

function useCompact() {
  const q = '(max-width: 640px)';
  const [c, setC] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const f = () => setC(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, []);
  return c;
}

export default function StakeSurface({ pack, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const dock = mode === 'dock';
  const reduce = useReducedMotion();
  const compact = useCompact() || dock;
  const [c, setC] = useState(m.conf.start);
  const [touched, setTouched] = useState(m.started);
  const [revisions, setRevisions] = useState(0);
  const [reason, setReason] = useState(null);
  const [locked, setLocked] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [say, setSay] = useState('');
  const w = useMemo(() => wager(m, c), [m, c]);
  const prevTier = useRef(w.tier.id);
  const just = m.justification.options.find((o) => o.id === reason)?.label ?? null;
  const wRef = useRef(w);
  wRef.current = w;
  const settled = useRef(m.started ? w.tier.id : null);
  // a revision = a settled stake (release, tap, key) that differs from the previous settled one
  const settle = useCallback(() => {
    setTimeout(() => {
      const id = wRef.current.tier.id;
      if (settled.current && settled.current !== id) setRevisions((r) => r + 1);
      settled.current = id;
    }, 0);
  }, []);

  // detent: crossing a band is felt and heard
  useEffect(() => {
    if (prevTier.current === w.tier.id) return;
    const up = w.tier.index > m.tiers.findIndex((t) => t.id === prevTier.current);
    prevTier.current = w.tier.id;
    sfx.tick();
    haptic(up ? 10 : 6);
    setSay(`${w.tier.label}: ${fmtX(w.tier.reward_multiplier)} jika benar, ${fmtX(w.tier.penalty_multiplier)} jika salah.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.tier.id]);

  const set = useCallback(
    (x) => {
      if (locked) return;
      const v = Math.max(m.conf.min, Math.min(m.conf.max, Math.round(x / m.conf.step) * m.conf.step));
      setC(v);
      if (!touched) {
        setTouched(true);
        sfx.lift();
      }
    },
    [locked, m, touched]
  );

  const ready = touched && (!m.justification.required || !!reason);
  useEffect(() => {
    if (!onChange && !onPreview) return;
    const out = { ...actionData(m, w, just), ...(ready ? {} : { partial: true }) };
    onChange?.(out);
    onPreview?.(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.confidence, w.risk, reason, touched]);

  const commit = () => {
    if (locked || !ready) return;
    setLocked(true);
    sfx.commit?.();
    setTimeout(() => sfx.stamp?.(), 160);
    haptic([14, 50, 24]);
    setSay(`Taruhan dipasang: ${w.tier.label}, keyakinan ${w.confidence} persen, ${fmt(m, w.risk)} ${m.budget.unit}.`);
    const out = { module_type: 'stake_wager', feature_type: 'experimental_candidate', action_data: actionData(m, w, just), captured_at: new Date().toISOString() };
    setTimeout(() => onComplete?.(out), reduce ? 300 : 1400);
  };

  const felt = <Felt m={m} c={c} w={w} set={set} settle={settle} locked={locked} compact={compact} reduce={reduce} dragging={dragging} setDragging={setDragging} touched={touched} dock={dock} />;
  const payoff = <Payoff m={m} w={w} locked={locked} compact={compact} touched={touched} />;
  const reasons = m.justification.options.length > 0 && (
    <div className="mt-4">
      <div className="xp-kicker text-center">Alasan {m.justification.required ? '(wajib)' : '(opsional)'}</div>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5" role="radiogroup" aria-label="Alasan keyakinan">
        {m.justification.options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={reason === o.id}
            className="xp-chip stk-reason h-auto min-h-[30px] py-1 text-left normal-case tracking-normal text-[11.5px]"
            data-on={reason === o.id ? 'true' : 'false'}
            data-testid={`reason-${o.id}`}
            disabled={locked}
            onClick={() => {
              setReason((r) => (r === o.id ? null : o.id));
              sfx.tick();
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (dock) {
    return (
      <div className="w-full grid gap-2">
        {felt}
        {payoff}
        <span className="sr-only" aria-live="polite">
          {say}
        </span>
      </div>
    );
  }

  const decision = m.decision && (
    <motion.div className="stk-card px-4 py-3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
        {m.decision.kicker}
      </div>
      <div className="text-[17px] sm:text-[19px] font-extrabold leading-tight mt-0.5" style={{ fontVariationSettings: "'wdth' 82" }}>
        {m.decision.label}
      </div>
      {m.decision.description && (
        <p className="xp-serif text-[13px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
          {m.decision.description}
        </p>
      )}
    </motion.div>
  );
  const evidence = m.evidence.length > 0 && (
    <div className="mt-3">
      <div className="xp-kicker">Bukti di meja</div>
      <ul className={`mt-2 ${compact ? 'flex gap-2 overflow-x-auto xp-noscroll -mx-3 px-3 pb-1' : 'grid gap-2'}`}>
        {m.evidence.map((e, i) => {
          const s = STRENGTH[e.strength];
          return (
            <motion.li
              key={e.id}
              className={`stk-card px-3 py-2 ${compact ? 'flex-none w-[220px]' : ''}`}
              initial={reduce ? false : { opacity: 0, x: -10, rotate: -2 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ delay: 0.1 + i * 0.07 }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[13px] font-semibold leading-snug">{e.label}</span>
                <span className="xp-mono text-[10px] flex-none mt-0.5" style={{ color: s.color }} aria-label={`bukti ${s.word}`}>
                  {s.marks}
                </span>
              </div>
              {e.detail && (
                <p className="xp-mono text-[10px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {e.detail}
                </p>
              )}
            </motion.li>
          );
        })}
      </ul>
    </div>
  );

  const footer = locked ? (
    <motion.div className="mx-auto w-full max-w-[640px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">Taruhan dipasang · data kalibrasi tercatat</div>
        <div className="xp-mono text-[11.5px] mt-1" style={{ color: 'var(--xp-ink-2)' }}>
          {w.tier.label} · {w.confidence}% · {fmt(m, w.risk)} {m.budget.unit} · <span style={{ color: 'var(--xp-stable)' }}>+{fmt(m, w.reward)}</span> / <span style={{ color: 'var(--xp-signal)' }}>−{fmt(m, w.penalty)}</span>
        </div>
      </div>
      {onReplay && (
        <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
          <RotateCcw className="h-3.5 w-3.5" /> Main lagi
        </button>
      )}
    </motion.div>
  ) : (
    <CommitBar
      ready={ready}
      hint={!touched ? 'Dorong tumpukan chip ke depan' : 'Pilih satu alasan dulu'}
      label={touched ? `Tahan untuk memasang · ${w.tier.label} ${w.confidence}%` : 'Tahan untuk memasang'}
      onCommit={commit}
      note={touched && m.revisable && revisions > 0 ? `direvisi ${revisions}× sebelum dipasang` : null}
    />
  );

  return (
    <ModuleStage chip="Taruhan" chipTone="warn" kicker={pack?.kicker} title={pack?.title ?? m.title} prompt={pack?.prompt ?? m.prompt} meta={<span className="xp-chip">{m.budget.label}</span>} wide footer={footer}>
      {compact ? (
        <div className="grid gap-3 grid-cols-[minmax(0,1fr)]">
          {decision}
          {evidence}
          {payoff}
          {felt}
          {reasons}
        </div>
      ) : (
        <div className="grid gap-6 items-start" style={{ gridTemplateColumns: '280px minmax(0,1fr) 250px' }}>
          <div>
            {decision}
            {evidence}
          </div>
          <div>
            {felt}
            {reasons}
          </div>
          {payoff}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/* ── the felt: bands, scale, break-even line, the stack ───────────── */
function Felt({ m, c, w, set, settle, locked, compact, reduce, dragging, setDragging, touched, dock }) {
  const ref = useRef(null);
  const grab = useRef(null);
  const H = dock ? 250 : compact ? 330 : 440;
  const pad = { top: compact ? 62 : 74, bottom: compact ? 40 : 46, left: compact ? 40 : 52, right: compact ? 12 : 18 };
  const off = compact ? 4 : 5;
  const range = m.conf.max - m.conf.min || 1;
  const pct = (x) => ((x - m.conf.min) / range) * 100;
  const valAt = (y) => {
    const r = ref.current.getBoundingClientRect();
    const k = 1 - (y - r.top) / r.height;
    return m.conf.min + k * range;
  };
  const chipW = compact ? 62 : 76;
  const chipH = compact ? 22 : 26;
  const n = 1 + Math.round((w.risk / (m.budget.max || 1)) * 11);
  const col = tierColor(m, w.tier);
  const losing = touched && w.ev < 0;

  const down = (e) => {
    if (locked) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const onStack = !!e.target.closest?.('[data-stack]');
    const v = valAt(e.clientY);
    grab.current = { pid: e.pointerId, off: onStack ? c - v : 0 };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* best effort */
    }
    setDragging(true);
    if (!onStack) set(v);
  };
  const move = (e) => {
    const g = grab.current;
    if (!g || g.pid !== e.pointerId) return;
    set(valAt(e.clientY) + g.off);
  };
  const up = (e) => {
    const g = grab.current;
    if (!g || g.pid !== e.pointerId) return;
    grab.current = null;
    setDragging(false);
    sfx.drop();
    settle();
  };
  const key = (e) => {
    if (locked) return;
    const st = m.conf.step * (e.shiftKey ? 5 : 1);
    const ti = w.tier.index;
    const mid = (t) => (t.conf[0] + t.conf[1]) / 2;
    let v = null;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') v = c + st;
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') v = c - st;
    if (e.key === 'PageUp') v = mid(m.tiers[Math.min(m.tiers.length - 1, ti + 1)]);
    if (e.key === 'PageDown') v = mid(m.tiers[Math.max(0, ti - 1)]);
    if (e.key === 'Home') v = m.conf.min;
    if (e.key === 'End') v = m.conf.max;
    if (v != null) {
      e.preventDefault();
      set(v);
      settle();
    }
  };
  const spring = dragging || reduce ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 26 };

  return (
    <div className="stk-felt" style={{ height: H }}>
      <div className="absolute inset-x-0 top-0 z-[1] flex justify-center pt-[18px] pointer-events-none">
        <span className="stk-gold text-[9px]">{m.timing === 'after' ? 'Seberapa yakin kamu pada keputusan itu?' : 'Seberapa yakin kamu sebelum memutuskan?'}</span>
      </div>
      <div
        ref={ref}
        className="stk-track"
        style={{ top: pad.top, bottom: pad.bottom, left: pad.left, right: pad.right, cursor: locked ? 'default' : 'ns-resize' }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        data-testid="felt"
      >
        {/* bands */}
        {m.tiers.map((t) => (
          <div key={t.id} className="stk-band" data-on={t.id === w.tier.id ? 'true' : 'false'} style={{ bottom: `${pct(t.conf[0])}%`, height: `${pct(t.conf[1]) - pct(t.conf[0])}%` }} data-testid={`band-${t.id}`}>
            <span className={`stk-gold absolute left-2 top-1.5 ${compact ? 'text-[9px]' : 'text-[10.5px]'}`}>{t.label}</span>
            <span className={`absolute xp-mono ${compact ? 'left-2 top-[18px] text-[9px]' : 'right-2 top-1.5 text-[10px]'}`} style={{ color: t.id === w.tier.id ? '#f0cf86' : 'rgba(217,181,106,0.5)' }}>
              <span style={{ color: t.id === w.tier.id ? '#62ffb6' : undefined }}>{fmtX(t.reward_multiplier)}</span> / <span style={{ color: t.id === w.tier.id ? '#ff8a4c' : undefined }}>{fmtX(t.penalty_multiplier)}</span>
            </span>
          </div>
        ))}
        {/* scale */}
        <div className="absolute top-0 bottom-0 pointer-events-none" style={{ left: -pad.left + 6, width: pad.left - 10 }} aria-hidden>
          {[0, 25, 50, 75, 100]
            .filter((x) => x >= m.conf.min && x <= m.conf.max)
            .map((x) => (
              <span key={x} className="absolute right-0 xp-mono text-[9.5px] translate-y-1/2" style={{ bottom: `${pct(x)}%`, color: 'rgba(237,232,221,0.4)' }}>
                {x}%
              </span>
            ))}
        </div>
        {/* break-even (forecast) */}
        {touched && w.breakEven >= m.conf.min && w.breakEven <= m.conf.max && (
          <motion.div className="stk-even" initial={false} animate={{ bottom: `${pct(w.breakEven)}%` }} transition={spring}>
            <span className="absolute right-1 -top-[15px] xp-mono text-[9px] tracking-[0.12em] uppercase" style={{ color: '#8fb3ff' }}>
              impas {Math.round(w.breakEven)}%
            </span>
          </motion.div>
        )}
        {/* the stack */}
        <motion.div
          className="stk-stack"
          data-stack
          role="slider"
          tabIndex={locked ? -1 : 0}
          aria-label="Tumpukan taruhan: dorong ke depan untuk menaikkan keyakinan"
          aria-valuemin={m.conf.min}
          aria-valuemax={m.conf.max}
          aria-valuenow={w.confidence}
          aria-valuetext={`${w.tier.label}, keyakinan ${w.confidence} persen, mempertaruhkan ${fmt(m, w.risk)} ${m.budget.unit}`}
          onKeyDown={key}
          style={{ width: chipW, height: chipH, x: '-50%', y: '50%', left: compact ? '36%' : '46%' }}
          initial={false}
          animate={{ bottom: `${pct(c)}%`, scaleY: locked ? [1, 0.82, 1] : 1 }}
          transition={spring}
          data-testid="stack"
        >
          {Array.from({ length: n }, (_, i) => (
            <motion.span
              key={i}
              className={`stk-chip ${i === n - 1 ? 'stk-top' : ''}`}
              style={{ width: chipW, height: chipH, x: '-50%', background: `radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.28) 0 26%, transparent 28%), ${col}`, zIndex: i }}
              initial={reduce ? false : { y: -30, opacity: 0 }}
              animate={{ y: -i * off, opacity: 1 }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 22 }}
            />
          ))}
          {!touched && !locked && (
            <span className="absolute left-1/2 -translate-x-1/2 xp-mono text-[9px] tracking-[0.16em] uppercase whitespace-nowrap xp-breathe" style={{ top: chipH + 8, color: 'rgba(240,207,134,0.85)' }}>
              ▲ dorong
            </span>
          )}
          <span className="stk-tab" style={{ left: chipW + 10, bottom: (n - 1) * off - 4 }}>
            <span className="block xp-mono text-[9px] tracking-[0.14em] uppercase" style={{ color: losing ? '#c23a0c' : 'var(--xp-paper-ink-3)' }}>
              {w.tier.label}
            </span>
            <span className="block xp-mono text-[15px] font-semibold leading-tight">
              {w.confidence}%<span className="text-[10.5px] font-normal" style={{ color: 'var(--xp-paper-ink-2)' }}> · {fmt(m, w.risk)} {m.budget.unit}</span>
            </span>
          </span>
        </motion.div>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-[1] flex justify-center pb-[16px] pointer-events-none">
        <span className="stk-gold text-[9px]">{compact ? '' : `Tepi pemain · ${m.budget.label} `}maks {fmt(m, m.budget.max)} {m.budget.unit}</span>
      </div>
      <AnimatePresence>
        {locked && (
          <motion.div className="absolute inset-0 z-[6] grid place-items-center pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div className="stk-stamp px-4 py-2 text-center" initial={reduce ? false : { scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.12 }}>
              <div className="text-[13px]">Dipasang</div>
              <div className="text-[10px] tracking-[0.1em] mt-0.5">
                {w.tier.label} · {w.confidence}%
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── the payoff piles: if right, if wrong, and what you expect ────── */
function Payoff({ m, w, locked, compact, touched }) {
  const pile = (x, color) => {
    const k = Math.max(1, Math.min(12, Math.round((x / Math.max(1, m.budget.max * 2)) * 12)));
    return (
      <div className="stk-pile h-[86px] justify-start pt-1" aria-hidden>
        {Array.from({ length: k }, (_, i) => (
          <motion.span key={i} style={{ width: compact ? 40 : 48, height: compact ? 14 : 16, background: color }} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 24 }} />
        ))}
      </div>
    );
  };
  const evGood = w.ev >= 0;
  const dim = touched ? 1 : 0.45;
  return (
    <div className={compact ? 'grid gap-2' : 'grid gap-3'} style={{ opacity: dim }} aria-live="polite">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl px-3 py-2.5 flex items-end justify-between gap-2" style={{ background: 'rgba(98,255,182,0.06)', border: '1px solid rgba(98,255,182,0.25)' }} data-testid="if-right">
          <div className="min-w-0">
            <div className="xp-kicker">Jika benar</div>
            <div className="xp-mono text-[19px] sm:text-[22px] leading-tight mt-1" style={{ color: 'var(--xp-stable)' }}>
              +{fmt(m, w.reward)}
            </div>
            <div className="xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
              {m.budget.unit} · {fmtX(w.tier.reward_multiplier)}
            </div>
          </div>
          {pile(w.reward, '#3fbf85')}
        </div>
        <div className="rounded-2xl px-3 py-2.5 flex items-end justify-between gap-2" style={{ background: 'rgba(255,91,31,0.06)', border: '1px solid rgba(255,91,31,0.28)' }} data-testid="if-wrong">
          <div className="min-w-0">
            <div className="xp-kicker">Jika salah</div>
            <div className="xp-mono text-[19px] sm:text-[22px] leading-tight mt-1" style={{ color: 'var(--xp-signal)' }}>
              −{fmt(m, w.penalty)}
            </div>
            <div className="xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
              {m.budget.unit} · {fmtX(w.tier.penalty_multiplier)}
            </div>
          </div>
          {pile(w.penalty, '#d4562a')}
        </div>
      </div>
      <div className="rounded-2xl px-3 py-2.5" style={{ background: 'rgba(143,179,255,0.05)', border: '1px dashed rgba(143,179,255,0.4)' }}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="xp-kicker">Nilai harapan @ {w.confidence}%</span>
          <span className="xp-mono text-[15px]" style={{ color: evGood ? '#8fb3ff' : 'var(--xp-signal)' }}>
            {evGood ? '+' : '−'}
            {fmt(m, Math.abs(w.ev))}
          </span>
        </div>
        <p className="xp-serif text-[12.5px] leading-snug mt-1" style={{ color: 'var(--xp-ink-2)' }}>
          {locked ? (
            <span className="inline-flex gap-1.5">
              <Lock className="h-3.5 w-3.5 mt-0.5 flex-none" aria-hidden /> Terkunci. Akibat nanti akan dibandingkan dengan keyakinan ini.
            </span>
          ) : evGood ? (
            `Level ${w.tier.label} impas di ${Math.round(w.breakEven)}%. Keyakinanmu di atasnya — taruhan masuk akal menurut perkiraanmu sendiri.`
          ) : (
            `Di bawah garis impas ${Math.round(w.breakEven)}%: menurut keyakinanmu sendiri, taruhan ini merugi.`
          )}
        </p>
      </div>
    </div>
  );
}
