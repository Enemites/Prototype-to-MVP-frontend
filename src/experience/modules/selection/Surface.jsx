// PLATFORM · Selection — "Meja Kartu".
//
// option set → compare → select → confirm, as a card table:
//   look   (hover / focus / centre the card on a phone) → its forecast ghosts on the dials
//   play   (tap, or drag the card up onto the felt)      → the card lies in a slot, the
//          dials draw what it will push (arc + dashed needle); look at another card to compare
//   take back (tap the card on the table, or drag it off) → deliberation is recorded
//   decide (hold)                                        → stamp, needles swing, consequence stays
// Modes: single (one slot), multi (min..max slots), ranked (numbered slots,
// later ranks weigh less). Content never draws: it fills options, effects,
// constraints and disabled reasons.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeftRight, Lock, RotateCcw, X } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, effectsFor, withOption, actionData, ready as isReady, fmtDelta, isGood } from './model';
import { Dial } from './Dial';
import { CardFace, SlotFace, glyphOf, personOf } from './Card';
import { Person as Figure } from '../../people/Person';
import './selection.css';

const fine = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

function useWide() {
  const [wide, setWide] = useState(() =>
    typeof window === 'undefined' || !window.matchMedia ? true : window.matchMedia('(min-width: 1024px)').matches
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setWide(mq.matches);
    sync();
    if (mq.addEventListener) {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener?.(sync);
    return () => mq.removeListener?.(sync);
  }, []);
  return wide;
}

function modeChip(m) {
  if (m.mode === 'single') return 'Satu kartu';
  if (m.mode === 'ranked') return `Urutkan ${m.max}`;
  return m.min === m.max ? `Pilih ${m.max}` : `Pilih ${m.min}–${m.max}`;
}

function hintOf(m, ids) {
  if (m.mode === 'single') return 'Pilih satu';
  if (ids.length < m.min) {
    const left = m.min - ids.length;
    return m.mode === 'ranked' ? `Urutkan ${left} lagi` : `Pilih ${left} lagi`;
  }
  return `Paling banyak ${m.max}`;
}

function slotLabel(m, i) {
  if (m.mode === 'single') return 'Mainkan di sini';
  if (m.mode === 'ranked') return `Prioritas ${i + 1}`;
  return i < m.min ? `Pilihan ${i + 1}` : `Pilihan ${i + 1}, boleh kosong`;
}

export default function SelectionSurface({ pack, mode = 'lab', vitals: vitalsProp, onComplete, onReplay, onChange, onPreview }) {
  const m = useMemo(() => normalize(pack, vitalsProp), [pack, vitalsProp]);
  const reduce = useReducedMotion();
  const dock = mode === 'dock';
  const [ids, setIds] = useState(() => (pack?.user_output?.selected_option_ids ?? []).filter((id) => m.options.some((o) => o.id === id)));
  const [changes, setChanges] = useState(0);
  const [focus, setFocus] = useState(null);
  const [story, setStory] = useState(null);
  const [drag, setDrag] = useState(null);
  const [shake, setShake] = useState(null);
  const [pending, setPending] = useState(null);
  const [replaceHover, setReplaceHover] = useState(null);
  const [landed, setLanded] = useState(false);
  const [say, setSay] = useState('');
  const canHover = useMemo(fine, []);
  const wide = useWide();
  const desktop = canHover && wide;
  const slotRefs = useRef([]);
  const tableRef = useRef(null);
  const handRef = useRef(null);
  const press = useRef(null);
  const suppress = useRef(false);
  const viaDrag = useRef(null);
  const state = useRef({ ids, landed, pending });
  state.current = { ids, landed, pending };

  useEffect(() => {
    setPending(null);
    setReplaceHover(null);
  }, [m, landed]);

  const opt = useCallback((id) => m.options.find((o) => o.id === id), [m]);
  const nSlots = m.mode === 'single' ? 1 : m.max;

  /* ── selection grammar ─────────────────────────────────────────── */
  const apply = useCallback(
    (next, verb, id) => {
      const prev = state.current.ids;
      if (next.join('|') === prev.join('|')) return;
      if (prev.length > 0) setChanges((c) => c + 1);
      setIds(next);
      const o = opt(id);
      if (verb === 'play') {
        sfx.lift();
        haptic(8);
        setStory(id);
        setSay(`${o?.label} di meja${m.mode === 'ranked' ? `, prioritas ${next.indexOf(id) + 1}` : ''}.`);
      } else {
        sfx.drop();
        setSay(`${o?.label} kembali ke tangan.`);
        if (story === id) setStory(next.at(-1) ?? null);
      }
    },
    [opt, m.mode, story]
  );

  const reject = useCallback((key, text) => {
    sfx.thud?.();
    haptic([10, 30, 10]);
    setShake(key);
    if (text) setSay(text);
    setTimeout(() => setShake((s) => (s === key ? null : s)), 450);
  }, []);

  const play = useCallback(
    (id, at) => {
      if (state.current.landed) return;
      const o = opt(id);
      if (!o) return;
      if (o.disabled) return reject(id, `${o.label} terkunci: ${o.disabled}`);
      const cur = state.current.ids;
      let next;
      if (m.mode === 'single') next = [id];
      else if (cur.length >= m.max && !cur.includes(id)) {
        if (at != null && cur[at]) {
          // replace in-place so existing slot order stays intact (both multi & ranked)
          next = cur.map((x, i) => (i === at ? id : x));
          setPending(null);
          setReplaceHover(null);
        } else if (state.current.pending === id) {
          setPending(null);
          setReplaceHover(null);
          sfx.drop();
          setSay(`${o.label} batal ditukar.`);
          return;
        } else {
          setPending(id);
          setReplaceHover(null);
          setFocus(id);
          setStory(id);
          sfx.lift();
          haptic(6);
          setSay(`Pilih slot untuk ditukar dengan ${o.label}.`);
          return;
        }
      } else if (m.mode === 'ranked') {
        const rest = cur.filter((x) => x !== id);
        const k = at == null ? (cur.includes(id) ? cur.indexOf(id) : rest.length) : Math.min(at, rest.length);
        next = [...rest.slice(0, k), id, ...rest.slice(k)].slice(0, m.max);
      } else {
        if (cur.includes(id)) return;
        if (cur.length < m.max) next = [...cur, id];
        else if (at != null && cur[at]) next = cur.map((x, i) => (i === at ? id : x));
        else return;
      }
      apply(next, 'play', id);
    },
    [opt, m.mode, m.max, apply, reject]
  );

  const remove = useCallback(
    (id) => {
      if (state.current.landed) return;
      setPending(null);
      setReplaceHover(null);
      apply(
        state.current.ids.filter((x) => x !== id),
        'remove',
        id
      );
    },
    [apply]
  );

  const toggle = useCallback((id) => (state.current.ids.includes(id) ? remove(id) : play(id)), [play, remove]);

  /* ── drag: lift a card and lay it on a slot ───────────────────── */
  const slotAt = (x, y) => {
    for (let i = 0; i < slotRefs.current.length; i++) {
      const el = slotRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left - 14 && x <= r.right + 14 && y >= r.top - 14 && y <= r.bottom + 14) return i;
    }
    const t = tableRef.current?.getBoundingClientRect();
    if (t && x >= t.left && x <= t.right && y >= t.top && y <= t.bottom) return 'table';
    return null;
  };

  const onDown = (e, id, from) => {
    if (state.current.landed || dock) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { id, from, x0: e.clientX, y0: e.clientY, r, pid: e.pointerId, el: e.currentTarget, dragging: false };
  };

  useEffect(() => {
    const move = (e) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pid) return;
      const dx = e.clientX - p.x0;
      const dy = e.clientY - p.y0;
      if (!p.dragging) {
        if (Math.hypot(dx, dy) < 9) return;
        if (p.from === 'hand' && e.pointerType !== 'mouse' && Math.abs(dx) > Math.abs(dy)) {
          press.current = null; // a horizontal swipe scrolls the hand
          return;
        }
        const o = opt(p.id);
        if (o?.disabled) {
          press.current = null;
          reject(p.id, `${o.label} terkunci: ${o.disabled}`);
          return;
        }
        p.dragging = true;
        try {
          p.el.setPointerCapture?.(p.pid);
        } catch {
          /* capture is best-effort */
        }
        sfx.tick();
      }
      e.preventDefault?.();
      setDrag({ id: p.id, from: p.from, x: e.clientX - (p.x0 - p.r.left), y: e.clientY - (p.y0 - p.r.top), w: p.r.width, h: p.r.height, dy, over: slotAt(e.clientX, e.clientY) });
    };
    const end = (e, cancelled) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pid) return;
      press.current = null;
      if (!p.dragging) return;
      suppress.current = true;
      setTimeout(() => (suppress.current = false), 0);
      setDrag(null);
      if (cancelled) return;
      const over = slotAt(e.clientX, e.clientY);
      const dy = e.clientY - p.y0;
      viaDrag.current = p.id;
      setTimeout(() => (viaDrag.current = null), 400);
      if (p.from === 'hand') {
        if (typeof over === 'number') play(p.id, over);
        else if (over === 'table' || dy < -90) play(p.id);
      } else if (typeof over === 'number') {
        if (m.mode === 'ranked') play(p.id, over);
      } else if (over !== 'table') remove(p.id);
    };
    const up = (e) => end(e, false);
    const cancel = (e) => end(e, true);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  });

  /* ── keyboard: 1–9 play/take back, Esc clears ─────────────────── */
  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || state.current.landed) return;
      const n = Number(e.key);
      if (n >= 1 && n <= Math.min(9, m.options.length)) {
        e.preventDefault();
        toggle(m.options[n - 1].id);
      }
      if (e.key === 'Escape') {
        if (state.current.pending) {
          setPending(null);
          setReplaceHover(null);
          sfx.drop();
          setSay('Pertukaran dibatalkan.');
          return;
        }
        if (state.current.ids.length) {
          setIds([]);
          setChanges((c) => c + 1);
          sfx.drop();
          setSay('Meja dikosongkan.');
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [m.options, toggle]);

  /* ── phones: the card centred in the hand is the one you are looking at ── */
  const onHandScroll = () => {
    if (desktop || !handRef.current) return;
    const box = handRef.current.getBoundingClientRect();
    const mid = box.left + box.width / 2;
    let best = null;
    let bd = Infinity;
    for (const el of handRef.current.querySelectorAll('[data-card]')) {
      const r = el.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bd) {
        bd = d;
        best = el.dataset.card;
      }
    }
    if (best && best !== focus) setFocus(best);
  };

  /* ── outputs ──────────────────────────────────────────────────── */
  const ok = isReady(m, ids);
  useEffect(() => {
    if (!dock && !onChange) return;
    if (!ids.length && m.required) onChange?.(null);
    else onChange?.({ ...actionData(m, ids, changes, true), ...(ok ? {} : { partial: true }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, changes]);
  useEffect(() => {
    if (!onPreview) return;
    const look = focus && !ids.includes(focus) && !opt(focus)?.disabled ? withOption(m, ids, focus) : ids;
    onPreview(look.length ? actionData(m, look, changes, false) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, ids]);

  const commit = () => {
    if (landed || !ok) return;
    setLanded(true);
    setFocus(null);
    setPending(null);
    setReplaceHover(null);
    setTimeout(() => sfx.stamp?.(), 140);
    haptic([14, 50, 24]);
    setSay(ids.length ? `Diputuskan: ${ids.map((id) => opt(id)?.label).join(', ')}.` : 'Diputuskan tanpa kartu.');
    const out = {
      module_type: 'selection',
      feature_type: 'selection',
      action_data: actionData(m, ids, changes, true),
      captured_at: new Date().toISOString(),
    };
    setTimeout(() => onComplete?.(out), reduce ? 300 : 1500);
  };

  /* ── forecast for the dials ───────────────────────────────────── */
  const plan = useMemo(() => effectsFor(m, ids), [m, ids]);
  const looking = !landed && (pending ?? (focus && !ids.includes(focus) && !opt(focus)?.disabled ? focus : null));
  const cmp = useMemo(() => {
    if (!looking) return null;
    if (pending && replaceHover != null && ids[replaceHover]) {
      return effectsFor(m, ids.map((x, i) => (i === replaceHover ? pending : x)));
    }
    return effectsFor(m, withOption(m, ids, looking));
  }, [m, ids, looking, pending, replaceHover]);
  const storyOpt = opt(looking ?? story ?? ids.at(-1));

  /* ── render ───────────────────────────────────────────────────── */
  const hand = (
    <Hand
      m={m}
      ids={ids}
      focus={focus}
      pending={pending}
      setFocus={setFocus}
      landed={landed}
      dragId={drag?.id}
      shake={shake}
      canHover={canHover}
      desktop={desktop}
      handRef={handRef}
      onScroll={onHandScroll}
      onDown={onDown}
      onTap={(id) => {
        if (suppress.current) return;
        toggle(id);
      }}
      reduce={reduce}
      dock={dock}
    />
  );

  if (dock) {
    return (
      <div className="w-full">
        {m.prompt && (
          <div className="flex items-center justify-center gap-3 mb-2">
            <span className="xp-kicker">{m.prompt}</span>
            {m.mode !== 'single' && <span className="xp-chip">{modeChip(m)}</span>}
          </div>
        )}
        {m.mode !== 'single' && ids.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5 mb-1" aria-label="Di meja">
            {ids.map((id, i) => (
              <button key={id} type="button" className="xp-chip" onClick={() => remove(id)} style={{ color: 'var(--xp-ink)' }}>
                {m.mode === 'ranked' ? `#${i + 1} ` : ''}
                {opt(id)?.label} ×
              </button>
            ))}
          </div>
        )}
        {hand}
        <span className="sr-only" aria-live="polite">
          {say}
        </span>
      </div>
    );
  }

  const ghostTotal = Object.keys(plan).length > 0;
  const commitBar = landed ? (
    <Landed m={m} ids={ids} plan={plan} onReplay={onReplay} />
  ) : (
    <CommitBar
      ready={ok}
      hint={hintOf(m, ids)}
      label={ids.length ? (m.mode === 'single' ? 'Pakai ini' : m.mode === 'ranked' ? 'Pakai urutan ini' : `Pakai ${ids.length} langkah ini`) : 'Lewati'}
      onCommit={commit}
    />
  );
  if (!desktop) {
    // phones: every option in view at once, the dials above them answer each tap
    return (
      <ModuleStage title={pack?.title ?? m.title} prompt={pack?.prompt ?? m.prompt} footer={commitBar}>
        <div className="sel-top">
          <div className="grid gap-x-1 justify-items-center" style={{ gridTemplateColumns: `repeat(${Math.min(4, m.vitals.length)}, minmax(0, 1fr))` }}>
            {m.vitals.map((v) => (
              <Dial key={v.id} v={v} base={v.value} plan={v.value + (plan[v.id] ?? 0)} compare={null} landed={landed} compact />
            ))}
          </div>
        </div>
        <Choices
          m={m}
          ids={ids}
          landed={landed}
          shake={shake}
          reduce={reduce}
          onTap={(id) => (ids.includes(id) ? remove(id) : play(id, ids.length >= m.max ? ids.length - 1 : undefined))}
        />
        <span className="sr-only" aria-live="polite">
          {say}
        </span>
      </ModuleStage>
    );
  }
  const row = !desktop && nSlots !== 2;
  const short = typeof window !== 'undefined' && window.innerHeight < 860;
  const dials = (
    <div className="min-w-0">
      <div className="sel-zone text-center">{landed ? 'Yang terjadi' : ghostTotal ? 'Dugaan akibatnya' : 'Keadaan sekarang'}</div>
      <div
        className="mt-3 grid gap-x-1 gap-y-2 sm:gap-x-4 sm:gap-y-3 justify-items-center mx-auto"
        style={{ gridTemplateColumns: `repeat(${desktop ? Math.min(2, m.vitals.length) : Math.min(4, m.vitals.length > 4 ? 3 : m.vitals.length)}, minmax(0, 1fr))`, maxWidth: desktop ? 300 : undefined }}
      >
        {m.vitals.map((v) => (
          <Dial key={v.id} v={v} base={v.value} plan={v.value + (plan[v.id] ?? 0)} compare={cmp ? v.value + (cmp[v.id] ?? 0) : null} landed={landed} compact={!desktop || short} />
        ))}
      </div>
    </div>
  );
  const slots = (
    <div className="min-w-0">
      <div className="sel-zone text-center flex flex-wrap items-center justify-center gap-2 min-h-[22px]">
        <span>{m.mode === 'ranked' ? 'Urutanmu' : 'Pilihanmu'}</span>
        <AnimatePresence>
          {pending && opt(pending) && (
            <motion.span
              key={pending}
              initial={{ opacity: 0, scale: 0.9, y: -2 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              data-testid="selection-pending-chip"
              className="inline-flex items-center gap-1.5 rounded-full pl-2 pr-1 py-0.5 border normal-case tracking-normal text-[12px] font-semibold"
              style={{ borderColor: '#ffc24b', background: 'rgba(255,194,75,0.16)', color: '#ffd27d' }}
            >
              <ArrowLeftRight className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate max-w-[140px]">{opt(pending).label}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPending(null);
                  setReplaceHover(null);
                  sfx.drop();
                }}
                aria-label={`Batal menukar ${opt(pending).label}`}
                className="h-5 w-5 rounded-full grid place-items-center hover:bg-white/15"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div
        className={`mt-3 mx-auto grid gap-3 ${nSlots > 1 ? 'max-w-[820px]' : 'max-w-[340px]'} ${shake === 'slots' ? 'sel-shake' : ''}`}
        style={{ gridTemplateColumns: desktop ? `repeat(${Math.min(nSlots, 4)}, minmax(0, 1fr))` : nSlots === 2 ? 'repeat(2, minmax(0,1fr))' : '1fr' }}
      >
        {Array.from({ length: nSlots }, (_, i) => {
          const id = ids[i];
          const o = id ? opt(id) : null;
          const replaceable = Boolean(pending && o && !landed);
          return (
            <div
              key={i}
              ref={(el) => (slotRefs.current[i] = el)}
              className={`sel-slot ${row ? 'min-h-[58px]' : 'min-h-[92px]'}`}
              data-hot={drag && drag.over === i ? 'true' : 'false'}
              data-filled={o ? 'true' : 'false'}
              data-replace={replaceable ? 'true' : 'false'}
              data-optional={i >= m.min && m.mode !== 'single' ? 'true' : 'false'}
              data-testid={`slot-${i}`}
            >
              {!o && (
                <div className={`absolute inset-0 flex ${row ? 'items-center px-4 gap-3' : 'flex-col items-center justify-center gap-1'} pointer-events-none`}>
                  {m.mode === 'ranked' && (
                    <span className="xp-mono text-[22px] leading-none" style={{ color: 'rgba(237,232,221,0.18)' }}>
                      {i + 1}
                    </span>
                  )}
                  <span className="sel-zone">
                    {slotLabel(m, i)}
                  </span>
                </div>
              )}
              {o && (
                <motion.button
                  key={o.id}
                  type="button"
                  layoutId={reduce || viaDrag.current === o.id ? undefined : `sel-${o.id}`}
                  className="xp-paper sel-card absolute"
                  style={{ touchAction: 'none', borderRadius: 12, left: 4, top: 4, width: 'calc(100% - 8px)', height: 'calc(100% - 8px)' }}
                  initial={reduce ? false : viaDrag.current === o.id ? { scale: 1.08, opacity: 0.6 } : false}
                  animate={{ scale: landed ? [1.06, 1] : replaceable && replaceHover === i ? 0.97 : 1, opacity: drag?.id === o.id ? 0.25 : 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  onPointerDown={(e) => onDown(e, o.id, 'slot')}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (suppress.current || landed) return;
                    if (pending) play(pending, i);
                    else remove(o.id);
                  }}
                  onMouseEnter={() => {
                    if (canHover) setStory(o.id);
                    if (pending) setReplaceHover(i);
                  }}
                  onMouseLeave={() => {
                    if (pending) setReplaceHover((h) => (h === i ? null : h));
                  }}
                  onFocus={() => pending && setReplaceHover(i)}
                  onBlur={() => pending && setReplaceHover((h) => (h === i ? null : h))}
                  aria-label={
                    replaceable
                      ? `Tukar ${o.label} dengan ${opt(pending)?.label ?? 'kartu terpilih'}${m.mode === 'ranked' ? ` pada prioritas ${i + 1}` : ''}`
                      : `${o.label} di meja${m.mode === 'ranked' ? `, prioritas ${i + 1}` : ''}. Ketuk untuk mengembalikan.`
                  }
                  disabled={landed}
                >
                  <SlotFace o={o} vitals={m.vitals} rank={m.mode === 'ranked' ? i + 1 : null} played={landed} row={row} />
                </motion.button>
              )}
              {replaceable && (
                <span className="sel-swap-badge" aria-hidden>
                  <ArrowLeftRight className="h-3 w-3" />
                </span>
              )}
            </div>
          );
        })}
      </div>
      {/* the story of the card you are looking at */}
      <div className="mt-4 mx-auto max-w-[680px] min-h-[58px]">
        <AnimatePresence mode="wait">
          {storyOpt && (storyOpt.hint || storyOpt.disabled) && (
            <motion.div key={`${storyOpt.id}-${looking ? 'l' : 't'}-${landed}`} className="sel-bubble px-4 py-2.5" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }} aria-live="polite">
              <div className="text-[12px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                {storyOpt.label}
              </div>
              <p className="xp-serif text-[14px] sm:text-[15px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink)' }}>
                {storyOpt.disabled ? (
                  <span className="inline-flex gap-1.5">
                    <Lock className="h-3.5 w-3.5 mt-1 flex-none" aria-hidden /> {storyOpt.disabled}
                  </span>
                ) : (
                  storyOpt.hint
                )}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
  return (
    <ModuleStage
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      wide
      footer={
        desktop ? (
          commitBar
        ) : (
          <div className="-mx-3 -mt-3">
            {!landed && hand}
            <div className={landed ? 'pt-3 px-3' : 'px-3'}>{commitBar}</div>
          </div>
        )
      }
    >
      <div
        className={`sel-felt px-3 pt-5 sm:px-8 sm:pt-7 ${desktop ? 'pb-5' : 'pb-5'}`}
        ref={tableRef}
        onClick={(e) => {
          if (pending && e.target === e.currentTarget) {
            setPending(null);
            setReplaceHover(null);
            sfx.drop();
          }
        }}
      >
        {desktop ? (
          <div className="grid gap-8 items-start" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
            {slots}
            <div className="pl-8 border-l" style={{ borderColor: 'rgba(237,232,221,0.06)' }}>
              {dials}
            </div>
          </div>
        ) : (
          <div className="grid gap-5">
            {dials}
            {slots}
          </div>
        )}
      </div>

      {/* the hand, held over the near edge of the table (on phones it lives in the thumb zone) */}
      {desktop && (
        <motion.div className="mt-3" animate={landed ? { y: 40, opacity: 0.35 } : { y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
          {hand}
        </motion.div>
      )}

      {drag && opt(drag.id) && (
        <div className="sel-float" style={{ left: 0, top: 0, width: drag.w, height: drag.h, transform: `translate(${drag.x}px, ${drag.y}px) rotate(${Math.max(-6, Math.min(6, drag.dy / -40))}deg) scale(1.04)` }} aria-hidden>
          <div className="xp-paper h-full" style={{ boxShadow: '0 30px 60px -10px rgba(0,0,0,0.8)', borderRadius: 14 }}>
            {drag.from === 'slot' ? <SlotFace o={opt(drag.id)} vitals={m.vitals} /> : <CardFace o={opt(drag.id)} vitals={m.vitals} />}
          </div>
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/* ── phones: the options as one list ───────────────────────────────── */
function Choices({ m, ids, landed, shake, reduce, onTap }) {
  const single = m.mode === 'single';
  return (
    <ul className="sel-list" role="listbox" aria-multiselectable={!single} aria-label={m.prompt ?? 'Pilihan'}>
      {[...m.options].sort((a, b) => !!a.disabled - !!b.disabled).map((o) => {
        const at = ids.indexOf(o.id);
        const on = at >= 0;
        const G = glyphOf(o);
        const face = personOf(o);
        return (
          <li key={o.id} className={shake === o.id ? 'sel-shake' : ''} data-on={on || undefined} data-off={o.disabled ? true : undefined} data-dim={(landed && !on) || undefined}>
            <button type="button" role="option" aria-selected={on} aria-disabled={!!o.disabled || landed} disabled={landed} data-testid={`card-${o.id}`} onClick={() => onTap(o.id)}>
              <span className="sel-list-ic">
                {face ? <Figure who={{ id: o.id, name: o.label, role: o.kicker }} mood={face === 'patient' ? -0.4 : 0.1} size={40} round /> : <G className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />}
              </span>
              <span className="min-w-0 flex-1">
                <b>
                  {o.label}
                  {face && <span className="font-normal"> · {o.kicker}</span>}
                </b>
                <small>{o.disabled ?? o.description}</small>
                {!o.disabled && <Pushes o={o} vitals={m.vitals} />}
              </span>
              {o.disabled ? <Lock className="h-4 w-4 flex-none" aria-hidden /> : <span className="sel-list-tick" aria-hidden>{on ? (m.mode === 'ranked' ? at + 1 : '✓') : ''}</span>}
            </button>
            {on && o.hint && !landed && (
              <motion.p initial={reduce ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
                {o.hint}
              </motion.p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Which dials an option pushes, in one line. */
function Pushes({ o, vitals }) {
  // the biggest thing it gives and the biggest thing it costs: that is the choice
  const all = vitals
    .map((v) => ({ v, d: o.effects[v.id], w: Math.abs(o.effects[v.id] ?? 0) / (v.max - v.min || 1) }))
    .filter((x) => x.d)
    .sort((a, b) => b.w - a.w);
  const items = [all.find((x) => isGood(x.v, x.d)), all.find((x) => !isGood(x.v, x.d))].filter(Boolean);
  if (!items.length) return null;
  return (
    <span className="sel-list-fx">
      {items.map(({ v, d }) => (
        <i key={v.id} style={{ color: isGood(v, d) ? '#0a6b42' : '#b8380c' }}>
          {v.label} {d > 0 ? '▲' : '▼'}
        </i>
      ))}
    </span>
  );
}

/* ── the hand ──────────────────────────────────────────────────────── */
function Hand({ m, ids, focus, pending, setFocus, landed, dragId, shake, canHover, desktop, handRef, onScroll, onDown, onTap, reduce, dock }) {
  const n = m.options.length;
  const W = n >= 6 ? 190 : 212;
  // side by side, every word readable; they only overlap when six or more must share the row
  const overlap = desktop ? Math.max(-12, (n * W - 1100) / Math.max(1, n - 1)) : 0;
  return (
    <div
      ref={handRef}
      onScroll={onScroll}
      className={`sel-hand flex ${desktop ? 'justify-center overflow-visible px-2 pt-4 pb-2' : 'gap-2.5 overflow-x-auto xp-noscroll px-[22vw] pt-5 pb-1'}`}
      role="listbox"
      aria-multiselectable={m.mode !== 'single'}
      aria-label={m.prompt ?? 'Kartu di tangan'}
    >
      {m.options.map((o, i) => {
        const on = ids.includes(o.id);
        const isPending = pending === o.id;
        const rot = 0;
        const arcY = 0;
        const looked = focus === o.id || isPending;
        const dim = (pending && !isPending && !on) || (ids.length > 0 && !on && !looked);
        const size = { width: desktop ? W : undefined, marginLeft: desktop && i > 0 ? -overlap : undefined, minHeight: desktop ? (dock ? 200 : 206) : 138 };
        if (on)
          return (
            <motion.button
              key={`${o.id}-ph`}
              type="button"
              data-card={o.id}
              data-testid={`card-${o.id}`}
              role="option"
              aria-selected
              aria-label={`${o.label} sedang di meja. Ketuk untuk mengambil kembali.`}
              className="sel-card sel-handcard rounded-[14px] grid place-items-center"
              style={{ ...size, zIndex: 1, border: '1.5px dashed rgba(143,179,255,0.45)', background: 'rgba(143,179,255,0.04)' }}
              animate={{ y: arcY + 10, rotate: rot, opacity: landed ? 0 : 1 }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 24 }}
              onClick={() => !landed && onTap(o.id)}
              onFocus={() => setFocus(o.id)}
              disabled={landed}
            >
              <span className="text-[12px] text-center px-3" style={{ color: 'rgba(143,179,255,0.8)' }}>
                {o.label}
                <br />
                <span style={{ color: 'var(--xp-ink-2)' }}>dipilih</span>
              </span>
            </motion.button>
          );
        return (
          <motion.button
            key={o.id}
            type="button"
            layoutId={reduce ? undefined : `sel-${o.id}`}
            data-card={o.id}
            data-testid={`card-${o.id}`}
            data-pending={isPending ? 'true' : undefined}
            role="option"
            aria-selected={isPending}
            aria-disabled={!!o.disabled}
            aria-label={`${o.kicker}: ${o.label}. ${o.description}${o.disabled ? ` Terkunci: ${o.disabled}` : ''}`}
            className={`xp-paper sel-card sel-handcard ${shake === o.id ? 'sel-shake' : ''}`}
            style={{ ...size, zIndex: isPending ? 35 : looked ? 30 : 10 + i }}
            initial={reduce ? false : { y: 80, opacity: 0, rotate: rot * 2 }}
            animate={{
              y: isPending ? (desktop ? -28 : -8) : looked ? (desktop ? -6 : -6) : arcY,
              rotate: isPending || looked ? 0 : rot,
              scale: isPending ? (desktop ? 1.06 : 1.03) : 1,
              opacity: dragId === o.id ? 0.3 : o.disabled ? 0.82 : pending && !isPending ? 0.45 : dim ? 0.86 : 1,
            }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22 }}
            onPointerDown={(e) => onDown(e, o.id, 'hand')}
            onClick={() => !landed && onTap(o.id)}
            onMouseEnter={() => canHover && setFocus(o.id)}
            onMouseLeave={() => canHover && setFocus((f) => (f === o.id ? null : f))}
            onFocus={() => setFocus(o.id)}
            onBlur={() => canHover && setFocus((f) => (f === o.id ? null : f))}
            disabled={landed}
          >
            <CardFace o={o} vitals={m.vitals} badge={desktop && i < 9 ? i + 1 : null} compact={!desktop} />
            {isPending && (
              <span
                aria-hidden
                className="absolute -top-2.5 right-2.5 z-[5] h-6 w-6 rounded-full grid place-items-center shadow-lg"
                style={{ background: '#ffc24b', color: '#1a1204', border: '1.5px solid #1a1915' }}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>
            )}
            {o.disabled && (
              <>
                <span className="sel-hatch" />
              </>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

/* ── after the decision lands ──────────────────────────────────────── */
function Landed({ m, ids, plan, onReplay }) {
  const moved = m.vitals.filter((v) => Math.abs(plan[v.id] ?? 0) > 1e-9);
  return (
    <motion.div className="mx-auto w-full max-w-[760px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">{ids.length ? 'Akibat langsung' : 'Tidak memilih apa pun'}</div>
        <div className="mt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
          {moved.map((v) => {
            const d = plan[v.id];
            const good = isGood(v, d);
            return (
              <span key={v.id} className="xp-chip wm-pop" style={{ color: good ? 'var(--xp-stable)' : 'var(--xp-signal)', borderColor: good ? 'rgba(98,255,182,0.35)' : 'rgba(255,91,31,0.4)' }}>
                {v.label} {fmtDelta(v, d)}
              </span>
            );
          })}
        </div>
      </div>
      {onReplay && (
        <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
          <RotateCcw className="h-3.5 w-3.5" /> Ulangi
        </button>
      )}
    </motion.div>
  );
}
