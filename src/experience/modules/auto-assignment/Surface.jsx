// PLATFORM · Auto Assignment — "Mesin Bagi".
//
// actors + assignables + constraints -> generated assignment -> review/accept/override
//   watch   the machine deals each ticket into an actor's seat; load bars fill,
//           the fairness beam tilts, risk bubbles pop, the screen prints why
//   inspect tap a ticket (or a seat): reason, signals, confidence, runner-up
//   contest "Pertanyakan" lifts the ticket out (red ?, optional reason); the
//           bars and meters ghost what a contest would change
//   accept  hold: accepted tickets stay, contested ones go to Manual Assignment
// The user never re-deals here: a direct change belongs to Manual Assignment
// (Confluence boundary), so a contest is captured, not applied.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, FastForward, HelpCircle, RotateCcw, Undo2 } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { glyph } from '../kit/glyphs';
import { sfx, haptic } from '../../sound';
import { normalize, deal, measure, output, levelOf, reasonLabel, reasonTone, fmt, UNCOVERED } from './model';
import './auto-assignment.css';
import { Person as Figure } from '../../people/Person';

const fine = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
function useMedia(q) {
  const [v, setV] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const f = () => setV(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, [q]);
  return v;
}

const LEVEL = {
  idle: { c: 'rgba(237,232,221,0.3)', t: 'Kosong' },
  ok: { c: 'var(--xp-stable)', t: 'Aman' },
  risk: { c: 'var(--xp-caution)', t: 'Berisiko' },
  over: { c: 'var(--xp-signal)', t: 'Lewat batas' },
};
const TONE = { good: '#1f7a4d', info: '#3b5bcc', warn: '#a8670a' };
const PRIO = { 3: 'var(--xp-signal)', 2: 'var(--xp-caution)', 1: 'transparent' };
const pct = (x) => `${Math.round(x * 100)}%`;
// the deal runs by itself: only buzz once the viewer has touched the page
const buzz = (p) => typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive && haptic(p);

function Glyph({ k, size = 14 }) {
  const G = glyph(k);
  return <G style={{ width: size, height: size }} strokeWidth={1.8} aria-hidden />;
}

function defaultWhy(m, s, a, t) {
  const tpl = m.explanation.reasons[s.reason]?.text;
  if (tpl) return tpl.replace('{actor}', a.name).replace('{item}', t.label);
  const hit = [...t.needs, ...t.tags].filter((x) => a.skills.includes(x));
  switch (s.reason) {
    case 'skill_match':
      return `${a.name} punya ${hit.join(', ') || 'kecocokan terbaik'}, paling cocok untuk ${t.label}.`;
    case 'load_balance':
      return `Diberikan ke ${a.name} supaya beban tim tetap rata.`;
    case 'preference':
      return `${a.name} memilih pekerjaan seperti ini, dan kapasitasnya cukup.`;
    case 'history':
      return `Rekam jejak ${a.name} paling kuat untuk tugas berprioritas.`;
    case 'only_option':
      return `Hanya ${a.name} yang memenuhi semua syarat dan aturan.`;
    case 'priority':
      return `Prioritas tinggi: dibagi lebih dulu ke kandidat terkuat.`;
    default:
      return `${a.name} masih punya ruang ${fmt(Math.max(0, a.capacity - s.after))} ${m.cap.unit} setelah ${t.label}.`;
  }
}

export default function AutoAssignmentSurface({ pack, mode = 'lab', onComplete, onReplay, onChange }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const steps = useMemo(() => deal(m), [m]);
  const reduce = useReducedMotion();
  const wide = useMedia('(min-width: 1280px)');
  const canHover = useMemo(fine, []);
  const [dealt, setDealt] = useState(() => (reduce ? steps.length : 0));
  const [review, setReview] = useState({});
  const [sel, setSel] = useState(null);
  const [landed, setLanded] = useState(false);
  const [say, setSay] = useState('');
  const seen = useRef(new Set());
  const prev = useRef(dealt);
  const done = dealt >= steps.length;

  const actor = useCallback((id) => m.actors.find((a) => a.id === id), [m]);
  const item = useCallback((id) => m.items.find((t) => t.id === id), [m]);
  const stepOf = useCallback((id) => steps.find((s) => s.item === id), [steps]);

  /* ── the deal ─────────────────────────────────────────────────── */
  useEffect(() => {
    if (done) return undefined;
    const t = setTimeout(() => setDealt((d) => Math.min(steps.length, d + 1)), dealt === 0 ? 700 : 460);
    return () => clearTimeout(t);
  }, [dealt, done, steps.length]);

  useEffect(() => {
    const from = prev.current;
    prev.current = dealt;
    if (dealt <= from) return;
    if (dealt - from > 1) {
      sfx.whoosh();
      setTimeout(() => sfx.up(), 200);
      setSay(`Pembagian selesai: ${steps.filter((s) => s.actor).length} dari ${steps.length} item terbagi.`);
      return;
    }
    const s = steps[dealt - 1];
    if (!s.actor) {
      sfx.thud?.();
      buzz([8, 24, 8]);
      setSay(`${item(s.item)?.label} belum ter-cover.`);
    } else {
      const a = actor(s.actor);
      const crossed = s.after / a.capacity >= m.cap.risk_at && s.before / a.capacity < m.cap.risk_at;
      if (crossed) {
        sfx.down();
        buzz([10, 30, 10]);
      } else {
        sfx.drop();
        buzz(6);
      }
      setSay(`${item(s.item)?.label} ke ${a.name}: ${reasonLabel(m, s.reason)}.`);
    }
    if (dealt === steps.length) setTimeout(() => sfx.up(), 280);
  }, [dealt, steps, m, actor, item]);

  const skip = useCallback(() => {
    if (!done) setDealt(steps.length);
  }, [done, steps.length]);
  const rewatch = () => {
    if (landed) return;
    setSel(null);
    prev.current = 0;
    setDealt(reduce ? steps.length : 0);
  };

  /* ── review grammar ───────────────────────────────────────────── */
  const pick = useCallback(
    (t, id) => {
      if (landed) return;
      setSel((cur) => (cur?.t === t && cur.id === id ? null : { t, id }));
      if (t === 'item') seen.current.add(id);
      sfx.tick();
      haptic(4);
    },
    [landed]
  );

  const contest = useCallback(
    (id) => {
      if (landed) return;
      const s = stepOf(id);
      if (!s?.actor) return;
      if (review[id]) {
        const next = { ...review };
        delete next[id];
        setReview(next);
        sfx.up();
        setSay(`${item(id)?.label} kembali diterima.`);
        return;
      }
      const a = actor(s.actor);
      const why = s.after / a.capacity >= m.cap.risk_at ? 'overload' : s.signals.some((x) => x.ok === false) ? 'skill' : 'other';
      setReview({ ...review, [id]: m.contest.some((c) => c.id === why) ? why : m.contest[0]?.id ?? 'other' });
      seen.current.add(id);
      sfx.swipe();
      haptic([10, 30, 10]);
      setSay(`${item(id)?.label} dipertanyakan. Akan dikirim ke Penugasan Manual.`);
    },
    [landed, review, stepOf, actor, item, m]
  );

  const agree = useCallback(
    (id) => {
      if (review[id]) return contest(id);
      seen.current.add(id);
      sfx.tick();
      const next = steps.slice(0, dealt).find((s) => s.actor && !seen.current.has(s.item));
      setSel(next ? { t: 'item', id: next.item } : null);
      setSay(next ? `Disetujui. Berikutnya: ${item(next.item)?.label}.` : 'Semua tiket sudah dilihat.');
      return undefined;
    },
    [review, contest, steps, dealt, item]
  );

  const setWhy = (id, code) => {
    setReview((r) => ({ ...r, [id]: code }));
    sfx.tick();
  };

  /* ── keyboard: S skip · P contest · ←/→ walk the tickets · Esc ── */
  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || landed) return;
      const k = e.key.toLowerCase();
      if (k === 's' && !done) skip();
      else if ((k === 'p' || k === '?') && sel?.t === 'item') contest(sel.id);
      else if (k === 'escape') setSel(null);
      else if (k === 'arrowright' || k === 'arrowleft') {
        const list = steps.slice(0, dealt);
        if (!list.length) return;
        const i = sel?.t === 'item' ? list.findIndex((s) => s.item === sel.id) : -1;
        const j = (i + (k === 'arrowright' ? 1 : -1) + list.length) % list.length;
        e.preventDefault();
        setSel({ t: 'item', id: list[j].item });
        seen.current.add(list[j].item);
        sfx.tick();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [landed, done, skip, sel, contest, steps, dealt]);

  /* ── measures (live, final, and the ghost of the contests) ───── */
  const live = useMemo(() => measure(m, steps, dealt), [m, steps, dealt]);
  const final = useMemo(() => measure(m, steps), [m, steps]);
  const nContest = Object.keys(review).length;
  const ghost = useMemo(() => (nContest ? measure(m, steps, dealt, review) : null), [m, steps, dealt, review, nContest]);

  useEffect(() => {
    if (!onChange) return;
    onChange(done ? output(m, steps, review, seen.current).action_data : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, review]);

  const commit = () => {
    if (landed || !done) return;
    setLanded(true);
    setSel(null);
    setTimeout(() => sfx.stamp?.(), 120);
    haptic([14, 50, 24]);
    setSay(nContest ? `Diterima sebagian: ${nContest} penugasan dipertanyakan.` : 'Pembagian diterima.');
    const out = output(m, steps, review, seen.current);
    setTimeout(() => onComplete?.(out), reduce ? 300 : 1300);
  };

  /* ── render ───────────────────────────────────────────────────── */
  const shown = steps.slice(0, dealt);
  const open = shown.filter((s) => !s.actor);
  const cols = wide ? Math.min(m.actors.length, 5) : canHover ? Math.min(m.actors.length, 4) : 2;
  const selStep = sel?.t === 'item' ? stepOf(sel.id) : null;

  const machine = (
    <Machine m={m} steps={steps} dealt={dealt} done={done} live={live} ghost={ghost} landed={landed} nContest={nContest} onSkip={skip} onRewatch={rewatch} reduce={reduce} compact={!canHover} />
  );
  const board = (
    <div className="mt-4 grid gap-3 sm:gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {m.actors.map((a) => {
        const mine = shown.filter((s) => s.actor === a.id);
        const load = live.load[a.id];
        const drop = mine.filter((s) => review[s.item]).reduce((x, s) => x + item(s.item).load, 0);
        const lvl = levelOf(m, load / a.capacity);
        return (
          <div key={a.id} className="aa-seat" data-level={lvl} data-sel={sel?.t === 'actor' && sel.id === a.id ? 'true' : 'false'} data-testid={`seat-${a.id}`}>
            {mine.length > 0 && !reduce && <span key={mine.length} className="aa-flash" aria-hidden />}
            <AnimatePresence>
              {(lvl === 'risk' || lvl === 'over') && (
                <motion.span className="aa-bubble wm-bob" style={{ background: LEVEL[lvl].c }} initial={reduce ? false : { scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>
                  <AlertTriangle className="h-3 w-3" aria-hidden /> {LEVEL[lvl].t} {pct(load / a.capacity)}
                </motion.span>
              )}
            </AnimatePresence>
            <button type="button" className="aa-plate" onClick={() => pick('actor', a.id)} aria-label={`${a.name}, ${a.role}. Beban ${fmt(load)} dari ${fmt(a.capacity)} ${m.cap.unit}, ${LEVEL[lvl].t}.`} aria-pressed={sel?.t === 'actor' && sel.id === a.id}>
              <span className="aa-medal h-10 w-10 overflow-hidden relative">
                {/* the person behind the seat (a driver, a coordinator): their face follows their load */}
                <Figure who={{ id: a.id, name: a.name, role: a.role }} mood={lvl === 'over' ? -0.6 : lvl === 'risk' ? -0.3 : mine.length ? 0.35 : 0.05} size={40} round />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block xp-serif text-[15px] leading-tight truncate">{a.name}</span>
                <span className="block xp-mono text-[9px] tracking-[0.08em] uppercase truncate" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {a.role}
                </span>
              </span>
              <span className={`aa-lamp ${lvl === 'over' ? 'wm-flicker' : ''}`} style={{ '--c': LEVEL[lvl].c }} aria-hidden />
            </button>
            <LoadBar m={m} a={a} load={load} drop={drop} scale={Math.max(a.capacity * 1.15, final.load[a.id])} lvl={lvl} />
            <div className="aa-tray">
              {mine.length === 0 && <div className="aa-empty">{done ? 'tidak dapat' : 'menunggu'}</div>}
              {mine.map((s) => (
                <Token key={s.item} t={item(s.item)} s={s} contested={!!review[s.item]} selected={sel?.t === 'item' && sel.id === s.item} landed={landed} reduce={reduce} onClick={() => pick('item', s.item)} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
  const bin = (
    <div className="aa-bin mt-4 px-3 py-2.5" data-empty={done && open.length === 0 ? 'true' : 'false'} data-testid="bin">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="aa-zone" style={{ color: open.length ? 'rgba(255,91,31,0.75)' : undefined }}>
          Belum ter-cover {open.length ? `· ${open.length}` : ''}
        </span>
        {done && open.length === 0 && (
          <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-stable)' }}>
            semua item terbagi
          </span>
        )}
      </div>
      {open.length > 0 && (
        <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${canHover ? Math.min(3, open.length) : 1}, minmax(0, 1fr))` }}>
          {open.map((s) => (
            <div key={s.item} className="flex items-center gap-2 min-w-0">
              <div className="w-[52%] flex-none sm:w-[220px]">
                <Token t={item(s.item)} s={s} open selected={sel?.t === 'item' && sel.id === s.item} landed={landed} reduce={reduce} onClick={() => pick('item', s.item)} />
              </div>
              <span className="xp-mono text-[10px] leading-snug min-w-0" style={{ color: 'rgba(255,140,100,0.85)' }}>
                {reasonLabel(m, s.reason)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
  const rules = (
    <div className="aa-chips mt-3 flex gap-1.5 overflow-x-auto -mx-1 px-1 pb-0.5" aria-label="Tujuan dan aturan">
      <span className="xp-chip flex-none" style={{ color: 'var(--xp-ink)', borderColor: 'var(--xp-line-3)' }}>
        Tujuan · {m.objective.label}
      </span>
      {m.signal?.label && <span className="xp-chip flex-none">Sinyal · {m.signal.label}</span>}
      {m.rules.map((r, i) => (
        <span key={i} className="xp-chip flex-none" style={{ textTransform: 'none', letterSpacing: '0.02em' }}>
          {r.label}
        </span>
      ))}
    </div>
  );

  const inspector = (
    <Inspector
      m={m}
      sel={sel}
      step={selStep}
      actor={actor}
      item={item}
      shown={shown}
      live={live}
      review={review}
      done={done}
      landed={landed}
      compact={!wide}
      onAgree={agree}
      onContest={contest}
      onWhy={setWhy}
      onClose={() => setSel(null)}
    />
  );
  const commitBar = landed ? (
    <Landed m={m} steps={steps} review={review} final={final} actor={actor} onReplay={onReplay} />
  ) : mode === 'dock' ? null : (
    <CommitBar
      ready={done}
      hint="Sistem sedang membagi…"
      label={nContest ? `Tahan: terima ${steps.filter((s) => s.actor).length - nContest}, pertanyakan ${nContest}` : 'Tahan untuk menerima pembagian'}
      onCommit={commit}
      note={done && nContest && wide ? `${nContest} penugasan → Penugasan Manual` : null}
    />
  );

  return (
    <ModuleStage
      chip="Keluaran sistem"
      chipTone="info"
      kicker={pack?.kicker}
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      meta={<span className="xp-chip">{m.actors.length} aktor · {m.items.length} item</span>}
      wide
      aside={wide ? <div className="sticky top-2">{inspector}</div> : null}
      footer={
        wide ? (
          commitBar
        ) : (
          <div className="grid gap-2.5" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {!landed && inspector}
            {commitBar}
          </div>
        )
      }
    >
      <div className="aa-felt px-3 pt-4 pb-4 sm:px-6 sm:pt-6 sm:pb-6" data-testid="felt">
        {machine}
        {rules}
        {board}
        {bin}
      </div>
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/* ── the dealing machine: screen, rail of undealt tickets, meters ── */
function Machine({ m, steps, dealt, done, live, ghost, landed, nContest, onSkip, onRewatch, reduce, compact }) {
  const lines = steps.slice(Math.max(0, dealt - (compact ? 2 : 3)), dealt);
  const left = steps.slice(dealt);
  const name = (id) => m.actors.find((a) => a.id === id)?.name ?? id;
  const lab = (id) => m.items.find((t) => t.id === id)?.label ?? id;
  const stamp = landed ? (nContest ? { t: 'DITERIMA SEBAGIAN', c: '#ffc24b' } : { t: 'DITERIMA', c: '#62ffb6' }) : null;
  return (
    <div className="aa-machine p-3 sm:p-4" data-testid="machine">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${done ? '' : 'wm-blink'}`} style={{ background: done ? 'var(--xp-stable)' : 'var(--xp-caution)', boxShadow: `0 0 8px ${done ? 'var(--xp-stable)' : 'var(--xp-caution)'}` }} aria-hidden />
        <span className="aa-zone" style={{ color: 'rgba(237,232,221,0.55)' }}>
          Mesin bagi · {done ? 'selesai' : `membagi ${dealt}/${steps.length}`}
        </span>
        <span className="ml-auto flex gap-1.5">
          {!done && (
            <button type="button" className="xp-btn h-8 px-3 text-[11.5px]" onClick={onSkip} data-testid="skip" aria-keyshortcuts="S">
              <FastForward className="h-3.5 w-3.5" aria-hidden /> Lewati
            </button>
          )}
          {done && !landed && !reduce && (
            <button type="button" className="xp-btn h-8 px-3 text-[11.5px]" onClick={onRewatch} aria-label="Putar ulang pembagian">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {compact ? '' : 'Putar ulang'}
            </button>
          )}
        </span>
      </div>
      <div className={`mt-2.5 grid gap-3 ${compact ? '' : 'grid-cols-[minmax(0,1fr)_minmax(0,300px)]'}`}>
        <div className="aa-screen px-3 py-2" style={{ minHeight: compact ? 54 : 72 }} aria-hidden>
          {dealt === 0 && (
            <div>
              &gt; membaca {m.actors.length} aktor · {m.items.length} item · {m.rules.length} aturan<span className="aa-cursor wm-blink" />
            </div>
          )}
          {lines.map((s, i) => (
            <div key={s.item} className="truncate" style={{ opacity: i === lines.length - 1 ? 1 : 0.45, color: s.actor ? undefined : '#ff8a5c' }}>
              &gt; {s.actor ? `${lab(s.item)} → ${name(s.actor)} · ${reasonLabel(m, s.reason).toLowerCase()}` : `${lab(s.item)} → belum ter-cover`}
              {i === lines.length - 1 && !done && <span className="aa-cursor wm-blink" />}
            </div>
          ))}
          {done && dealt > 0 && (
            <div style={{ color: '#62ffb6' }}>
              &gt; selesai · {live.assigned}/{live.total} terbagi · yakin {pct(live.confidence)}
            </div>
          )}
          {stamp && (
            <motion.span className="aa-stamp" style={{ '--c': stamp.c }} initial={reduce ? false : { scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
              {stamp.t}
            </motion.span>
          )}
        </div>
        <div className="aa-rail px-2 py-2 flex items-center gap-1.5 overflow-hidden min-w-0" aria-label={`${left.length} item menunggu dibagi`}>
          {left.length === 0 && <span className="aa-zone mx-auto">rel kosong</span>}
          {left.slice(0, compact ? 8 : 9).map((s, i) => {
            const t = m.items.find((x) => x.id === s.item);
            return (
              <motion.span key={s.item} layoutId={reduce ? undefined : `aa-${s.item}`} layout="position" className="aa-mini" style={{ opacity: i === 0 ? 1 : 0.75 - i * 0.05 }} title={t.label}>
                <Glyph k={t.glyph} size={14} />
              </motion.span>
            );
          })}
          {left.length > (compact ? 8 : 9) && <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>+{left.length - (compact ? 8 : 9)}</span>}
        </div>
      </div>
      <Meters m={m} live={live} ghost={ghost} compact={compact} />
    </div>
  );
}

function Meters({ m, live, ghost, compact }) {
  const risky = live.risks.length;
  const ghostTxt = (a, b, f = (x) => x) => (ghost && f(a) !== f(b) ? <span style={{ color: 'var(--xp-info)' }}> → {f(b)}</span> : null);
  const cell = (label, value, extra, tone) => (
    <div className="min-w-0">
      <div className="xp-kicker truncate" style={{ fontSize: compact ? 8.5 : undefined }}>
        {label}
      </div>
      <div className={`xp-mono ${compact ? 'text-[14px]' : 'text-[18px]'} mt-0.5 leading-none`} style={{ color: tone ?? 'var(--xp-ink)' }}>
        {value}
        {extra && <span className="text-[10px]">{extra}</span>}
      </div>
    </div>
  );
  return (
    <div className={`mt-3 grid gap-2 items-end ${compact ? 'grid-cols-4' : 'grid-cols-[repeat(3,minmax(0,1fr))_auto] gap-4'}`}>
      {cell('Cakupan', `${live.assigned}/${live.total}`, ghostTxt(live.assigned, ghost?.assigned, (x) => `${x}/${live.total}`), live.assigned < live.total ? 'var(--xp-caution)' : 'var(--xp-stable)')}
      {cell('Berisiko', String(risky), ghost && ghost.risks.length !== risky ? <span style={{ color: 'var(--xp-info)' }}> → {ghost.risks.length}</span> : null, risky ? 'var(--xp-signal)' : 'var(--xp-stable)')}
      {cell('Keyakinan', pct(live.confidence), null, live.confidence < 0.65 ? 'var(--xp-caution)' : 'var(--xp-ink)')}
      <div className={`flex items-end gap-2 min-w-0 ${compact ? 'col-span-4 justify-between border-t pt-2' : ''}`} style={{ borderColor: 'rgba(237,232,221,0.07)' }}>
        <div className="min-w-0">
          <div className="xp-kicker" style={{ fontSize: compact ? 8.5 : undefined }}>
            Keadilan · selisih beban
          </div>
          <div className={`xp-mono ${compact ? 'text-[14px]' : 'text-[18px]'} mt-0.5 leading-none`} style={{ color: live.spread > 0.45 ? 'var(--xp-signal)' : live.spread > 0.3 ? 'var(--xp-caution)' : 'var(--xp-stable)' }}>
            {pct(live.spread)}
            {ghost && Math.round(ghost.spread * 100) !== Math.round(live.spread * 100) && <span className="text-[10px]" style={{ color: 'var(--xp-info)' }}> → {pct(ghost.spread)}</span>}
            <span className="text-[10px] ml-1.5" style={{ color: 'var(--xp-ink-4)' }}>
              indeks {live.fairness.toFixed(2).replace('.', ',')}
            </span>
          </div>
        </div>
        <Beam spread={live.spread} ghost={ghost?.spread} />
      </div>
    </div>
  );
}

/** A brass balance: the beam tilts with the spread between the heaviest and the lightest seat. */
function Beam({ spread, ghost }) {
  const ang = (s) => Math.min(20, s * 40);
  const beam = (a, dashed) => (
    <motion.div className="absolute inset-0" style={{ transformOrigin: '44px 12px' }} animate={{ rotate: -a }} transition={{ type: 'spring', stiffness: 90, damping: 9 }}>
      <svg width="88" height="40" viewBox="0 0 88 40" aria-hidden>
        <line x1="6" y1="12" x2="82" y2="12" stroke={dashed ? '#8fb3ff' : '#d8c7a0'} strokeWidth={dashed ? 1.5 : 2.5} strokeDasharray={dashed ? '3 3' : undefined} strokeLinecap="round" />
        {!dashed && (
          <>
            <path d="M6 12 L1 24 M6 12 L11 24 M82 12 L77 24 M82 12 L87 24" stroke="rgba(216,199,160,0.55)" strokeWidth="1" />
            <path d="M0 24 Q6 30 12 24 Z M76 24 Q82 30 88 24 Z" fill="#b08d57" />
          </>
        )}
      </svg>
    </motion.div>
  );
  return (
    <div className="relative flex-none" style={{ width: 88, height: 40 }} role="img" aria-label={`Selisih beban ${pct(spread)}`}>
      <svg className="absolute inset-0" width="88" height="40" viewBox="0 0 88 40" aria-hidden>
        <path d="M44 12 L37 38 L51 38 Z" fill="#6b5536" />
        <circle cx="44" cy="12" r="3" fill="#d8c7a0" />
      </svg>
      {ghost != null && Math.abs(ghost - spread) > 0.01 && beam(ang(ghost), true)}
      {beam(ang(spread), false)}
    </div>
  );
}

/* ── seat parts ─────────────────────────────────────────────────── */
function LoadBar({ m, a, load, drop, scale, lvl }) {
  const w = (x) => `${(Math.max(0, x) / scale) * 100}%`;
  const ticks = a.capacity <= 16 ? Array.from({ length: Math.floor(a.capacity) - 1 }, (_, i) => i + 1) : [];
  return (
    <div role="img" aria-label={`Beban ${fmt(load)} dari ${fmt(a.capacity)} ${m.cap.unit}${drop ? `, turun ${fmt(drop)} bila dipertanyakan` : ''}`}>
      <div className="aa-track">
        <span className="aa-risk" style={{ left: w(a.capacity * m.cap.risk_at) }} />
        <span className="aa-base" style={{ width: w(a.base) }} />
        <motion.span className="aa-fill" style={{ left: w(a.base), background: LEVEL[lvl].c }} initial={false} animate={{ width: w(load - a.base) }} transition={{ type: 'spring', stiffness: 160, damping: 20 }} />
        {drop > 0 && <span className="aa-ghost" style={{ left: w(load - drop), width: w(drop) }} />}
        {ticks.map((i) => (
          <span key={i} className="aa-tick" style={{ left: w(i) }} />
        ))}
        <span className="aa-cap" style={{ left: w(a.capacity) }} />
      </div>
      <div className="mt-1 flex justify-between xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>
        <span>
          <span style={{ color: LEVEL[lvl].c }}>{fmt(load)}</span>
          {drop > 0 && <span style={{ color: 'var(--xp-info)' }}> → {fmt(load - drop)}</span>}/{fmt(a.capacity)} {m.cap.unit}
        </span>
        <span>{pct(load / a.capacity)}</span>
      </div>
    </div>
  );
}

function Token({ t, s, contested, selected, open, landed, reduce, onClick }) {
  const tilt = contested ? { rotate: -2.5, y: -3, x: 4 } : { rotate: 0, y: 0, x: 0 };
  return (
    <motion.button
      type="button"
      layoutId={reduce ? undefined : `aa-${t.id}`}
      layout="position"
      className="aa-token"
      data-sel={selected ? 'true' : 'false'}
      data-contested={contested ? 'true' : 'false'}
      data-open={open ? 'true' : 'false'}
      data-testid={`token-${t.id}`}
      style={{ '--prio': PRIO[t.priority] ?? 'transparent' }}
      animate={tilt}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      whileHover={landed ? undefined : { y: contested ? -5 : -2 }}
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`${t.label}, ${fmt(t.load)} beban.${contested ? ' Dipertanyakan.' : ''}${open ? ' Belum ter-cover.' : ''}${s?.actor ? ' Ketuk untuk melihat alasan.' : ''}`}
    >
      <span className="aa-medal h-[26px] w-[26px]">
        <Glyph k={t.glyph} size={12} />
      </span>
      <span className="aa-label">{t.label}</span>
      <span className="xp-mono text-[10px] flex-none" style={{ color: 'var(--xp-paper-ink-3)' }}>
        {fmt(t.load)}
      </span>
      {contested && (
        <span className="aa-q wm-pop" aria-hidden>
          ?
        </span>
      )}
      {landed && !contested && !open && (
        <span className="aa-q wm-pop" style={{ background: '#1f7a4d' }} aria-hidden>
          <Check className="h-3 w-3" />
        </span>
      )}
    </motion.button>
  );
}

/* ── the inspector: why, signals, confidence, accept / contest ───── */
function Inspector({ m, sel, step, actor, item, shown, live, review, done, landed, compact, onAgree, onContest, onWhy, onClose }) {
  const body = (() => {
    if (sel?.t === 'actor') {
      const a = actor(sel.id);
      const mine = shown.filter((s) => s.actor === a.id);
      const r = live.load[a.id] / a.capacity;
      const lvl = levelOf(m, r);
      return (
        <div key={`a-${a.id}`}>
          <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            Aktor · {a.role}
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="xp-serif text-[19px] leading-tight">{a.name}</span>
            <span className="xp-mono text-[11px]" style={{ color: lvl === 'over' ? '#c23a0c' : lvl === 'risk' ? TONE.warn : TONE.good }}>
              {fmt(live.load[a.id])}/{fmt(a.capacity)} {m.cap.unit} · {LEVEL[lvl].t.toLowerCase()}
            </span>
          </div>
          {a.note && (
            <p className="xp-serif text-[14px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
              {a.note}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            {a.skills.map((x) => (
              <span key={x} className="aa-pill" style={{ color: TONE.info }}>
                {x}
              </span>
            ))}
            {a.prefers.map((x) => (
              <span key={x} className="aa-pill" style={{ color: TONE.good }}>
                suka {x}
              </span>
            ))}
            {a.avoid.map((x) => (
              <span key={x} className="aa-pill" style={{ color: '#c23a0c' }}>
                hindari {x}
              </span>
            ))}
            {a.perf != null && <span className="aa-pill">performa {pct(a.perf)}</span>}
          </div>
          {!compact && (
            <div className="mt-2 xp-mono text-[10.5px]" style={{ color: 'var(--xp-paper-ink-2)' }}>
              Memegang: {mine.length ? mine.map((s) => item(s.item).label).join(' · ') : '—'}
            </div>
          )}
        </div>
      );
    }
    if (step) {
      const t = item(step.item);
      if (!step.actor)
        return (
          <div key={`u-${t.id}`}>
            <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: '#c23a0c' }}>
              Belum ter-cover · {fmt(t.load)} {m.cap.unit}
            </div>
            <div className="xp-serif text-[18px] leading-tight mt-0.5">{t.label}</div>
            <p className="xp-serif text-[14px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
              {UNCOVERED[step.reason] ?? reasonLabel(m, step.reason)}.{step.note ? ` ${step.note}` : ''}
            </p>
            <p className="xp-mono text-[10px] mt-1.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
              Dicatat di unassigned_items · tutup lewat Penugasan Manual
            </p>
          </div>
        );
      const a = actor(step.actor);
      const c = review[t.id];
      const tone = TONE[reasonTone(step.reason)] ?? TONE.warn;
      const worst = step.signals.find((x) => x.ok === false) ?? step.signals.find((x) => x.ok === 'warn') ?? step.signals[0];
      const mark = (x) => (
        <span className="xp-mono w-3 flex-none text-center" style={{ color: x.ok === true ? TONE.good : x.ok === 'warn' ? TONE.warn : x.ok === false ? '#c23a0c' : 'var(--xp-paper-ink-3)' }}>
          {x.ok === true ? '✓' : x.ok === 'warn' ? '!' : x.ok === false ? '✗' : '•'}
        </span>
      );
      const manual = c && (
        <p className="xp-mono text-[10px] truncate" style={{ color: TONE.info }}>
          → Penugasan Manual · beban {a.name} {fmt(live.load[a.id])} → {fmt(live.load[a.id] - t.load)} {m.cap.unit}
        </p>
      );
      const why = c && (
        <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto aa-chips min-w-0 flex-1' : 'flex-wrap'}`} role="group" aria-label="Alasan mempertanyakan">
          {m.contest.map((r) => (
            <button key={r.id} type="button" className="aa-why flex-none" aria-pressed={c === r.id} onClick={() => onWhy(t.id, r.id)} data-testid={`why-${r.id}`}>
              {r.label}
            </button>
          ))}
        </div>
      );
      return (
        <div key={`i-${t.id}`}>
          <div className="flex items-center gap-2">
            <span className="xp-mono text-[9.5px] tracking-[0.16em] uppercase truncate" style={{ color: 'var(--xp-paper-ink-3)' }}>
              Kenapa {a.name}?
            </span>
            <span className="aa-pill ml-auto" style={{ color: tone }}>
              {reasonLabel(m, step.reason)}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 min-w-0">
            <span className={`xp-serif ${compact ? 'text-[16px]' : 'text-[18px]'} leading-tight truncate`}>{t.label}</span>
            {!compact && (
              <span className="xp-mono text-[11px] flex-none" style={{ color: 'var(--xp-paper-ink-3)' }}>
                → {a.name}
              </span>
            )}
          </div>
          <p className={`xp-serif ${compact ? 'text-[13.5px] line-clamp-2' : 'text-[14px]'} leading-snug mt-0.5`} style={{ color: 'var(--xp-paper-ink-2)' }}>
            {step.note || defaultWhy(m, step, a, t)}
          </p>
          {step.violation && (
            <p className="mt-1 xp-mono text-[10.5px] flex items-center gap-1.5" style={{ color: '#c23a0c' }}>
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Platform: pembagian ini melanggar aturan
            </p>
          )}
          {compact ? (
            <div className="mt-1">
              {manual || (
                <div className="flex items-center gap-1.5 text-[11.5px] min-w-0" style={{ color: 'var(--xp-paper-ink-2)' }}>
                  {worst && mark(worst)}
                  <span className="truncate">{worst?.text}</span>
                  <span className="xp-mono text-[10.5px] ml-auto flex-none" style={{ color: (step.confidence ?? 0) < 0.65 ? TONE.warn : 'var(--xp-paper-ink-3)' }}>
                    yakin {pct(step.confidence ?? 0)}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <>
              <ul className="mt-2 grid gap-0.5">
                {step.signals.map((x, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[12px] leading-snug" style={{ color: 'var(--xp-paper-ink-2)' }}>
                    {mark(x)}
                    {x.text}
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center gap-2">
                <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  yakin
                </span>
                <span className="relative h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: 'rgba(26,25,21,0.12)', maxWidth: 120 }}>
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(step.confidence ?? 0), background: (step.confidence ?? 0) < 0.65 ? TONE.warn : '#1a1915' }} />
                </span>
                <span className="xp-mono text-[10.5px]">{pct(step.confidence ?? 0)}</span>
                {step.alt && (
                  <span className="xp-mono text-[10px] ml-auto truncate" style={{ color: 'var(--xp-paper-ink-3)' }}>
                    kandidat ke-2: {actor(step.alt)?.name}
                  </span>
                )}
              </div>
            </>
          )}
          {!landed && (
            <>
              <div className={`${compact ? 'mt-2' : 'mt-2.5'} flex gap-2 items-center`}>
                {compact && c ? (
                  <button type="button" className="aa-act flex-none w-10 px-0" data-tone="ok" onClick={() => onAgree(t.id)} aria-label="Batalkan, terima kembali" data-testid="agree">
                    <Undo2 className="h-4 w-4" aria-hidden />
                  </button>
                ) : (
                  <button type="button" className={`aa-act flex-1 ${compact ? 'h-[38px]' : ''}`} data-tone="ok" onClick={() => onAgree(t.id)} data-testid="agree">
                    {c ? <Undo2 className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />} {c ? 'Batalkan' : 'Setuju'}
                  </button>
                )}
                {compact && c ? (
                  why
                ) : (
                  <button type="button" className={`aa-act flex-1 ${compact ? 'h-[38px]' : ''}`} data-tone="bad" data-on={c ? 'true' : 'false'} onClick={() => onContest(t.id)} aria-pressed={!!c} aria-keyshortcuts="P" data-testid="contest">
                    <HelpCircle className="h-4 w-4" aria-hidden /> {c ? 'Dipertanyakan' : 'Pertanyakan'}
                  </button>
                )}
              </div>
              {!compact && c && (
                <div className="mt-2 grid gap-1.5">
                  {why}
                  {manual}
                </div>
              )}
            </>
          )}
        </div>
      );
    }
    // nothing selected: the system's own summary
    return (
      <div key="sum">
        <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
          {done ? 'Ringkasan sistem' : 'Sistem sedang membagi'}
        </div>
        <p className={`xp-serif ${compact ? 'text-[13.5px] line-clamp-2' : 'text-[15px]'} leading-snug mt-0.5`}>{m.explanation.summary || `Tujuan: ${m.objective.label}.`}</p>
        {!compact && m.objective.note && (
          <p className="xp-mono text-[10.5px] mt-1.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
            Tujuan · {m.objective.label}: {m.objective.note}
          </p>
        )}
        <p className={`xp-mono text-[10.5px] ${compact ? 'mt-1 truncate' : 'mt-1.5'}`} style={{ color: TONE.info }}>
          {done ? (compact ? 'Ketuk tiket untuk melihat alasannya' : 'Ketuk tiket untuk melihat alasannya · ketuk nama untuk beban aktor') : 'Tekan Lewati untuk melihat hasil langsung'}
        </p>
      </div>
    );
  })();
  return (
    <div className={`aa-card ${compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'}`} data-testid="inspector" aria-live="polite">
      {(sel || step) && !landed && (
        <button type="button" className="absolute right-2 top-1.5 xp-mono text-[14px] h-7 w-7 rounded-full" style={{ color: 'var(--xp-paper-ink-3)', display: compact ? 'block' : 'none' }} onClick={onClose} aria-label="Tutup">
          ×
        </button>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={body.key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }} className={compact && (sel || step) ? 'pr-6' : ''}>
          {body}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ── after the decision lands ──────────────────────────────────────── */
function Landed({ m, steps, review, final, actor, onReplay }) {
  const n = steps.filter((s) => s.actor).length;
  const c = Object.keys(review).length;
  const open = steps.filter((s) => !s.actor).length;
  return (
    <motion.div className="mx-auto w-full max-w-[820px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">{c ? 'Diterima sebagian · sisanya ke Penugasan Manual' : 'Pembagian diterima'}</div>
        <div className="mt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
          <span className="xp-chip wm-pop" style={{ color: 'var(--xp-stable)', borderColor: 'rgba(98,255,182,0.35)' }}>
            {n - c} diterima
          </span>
          {c > 0 && (
            <span className="xp-chip wm-pop" style={{ color: 'var(--xp-info)', borderColor: 'rgba(143,179,255,0.4)' }}>
              {c} dipertanyakan → manual
            </span>
          )}
          {open > 0 && (
            <span className="xp-chip wm-pop" style={{ color: 'var(--xp-signal)', borderColor: 'rgba(255,91,31,0.4)' }}>
              {open} belum ter-cover
            </span>
          )}
          {final.risks.map((r) => (
            <span key={r.actor_id} className="xp-chip wm-pop" style={{ color: 'var(--xp-caution)', borderColor: 'rgba(255,194,75,0.4)' }}>
              {actor(r.actor_id)?.name} {pct(r.ratio)}
            </span>
          ))}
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
