// PLATFORM · Swipe — "Meja Sortir" (the sorting desk).
//
// Elimination/triage as a physical desk: one paper card on top of a queue,
// one 3/4 object per action at the edge it belongs to (right = keep, left =
// discard, up = replace, down = defer, unless content remaps). Lean a card
// toward an edge and that object's lamp lights, a dashed arc shows where it
// will land and the ledger shows the ghost of what it will do. Let go past
// the line and the card is thrown — it arcs into the object and stays there,
// stacked, while the next card is already under your thumb.
// Undo pulls the last card back out. Hold to lock the batch.
//
// Props: { pack, mode: 'lab'|'arena'|'dock', onComplete, onReplay, vitals, onChange, onPreview }

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate, useReducedMotion } from 'framer-motion';
import { Undo2, Lock, RotateCcw, Info } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import { useReadAloud } from '../../voice/useVoice';
import { normalize, VERB, signed, goodness } from './normalize';
import { Bin } from './Bins';
import { Ledger } from './Ledger';
import './swipe.css';
import { kOf } from '../kit/fit';

const AXIS = { left: 'x', right: 'x', up: 'y', down: 'y' };
const KEY = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const ARROW = { right: '→', left: '←', up: '↑', down: '↓' };

const horizDirOf = (dx, dy) => {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax < 28 || ax <= ay * 1.25) return null;
  return dx > 0 ? 'right' : 'left';
};

const along = (d, v) => (AXIS[d] === 'x' ? Math.abs(v.x) : Math.abs(v.y));

export default function SwipeSurface({ pack, mode = 'lab', onComplete, onReplay, vitals, onChange, onPreview }) {
  const model = useMemo(() => normalize(pack, vitals), [pack, vitals]);
  const { items, actions, meters, consequence, noteOf, reversible, requireAll, visible } = model;
  const reduce = useReducedMotion();
  const dock = mode === 'dock';

  const [processed, setProcessed] = useState(model.initial);
  const [undoCount, setUndoCount] = useState(0);
  const [inflight, setInflight] = useState([]);
  const [lean, setLean] = useState(null); // {action, armed, src}
  const [flipped, setFlipped] = useState(false);
  const thrownAt = useRef(0);
  const [locked, setLocked] = useState(false);
  const [reject, setReject] = useState(null); // {id, n}
  const [bumps, setBumps] = useState({}); // action id -> nonce
  const [floaters, setFloaters] = useState({}); // action id -> {key, chips}
  const [pulse, setPulse] = useState({});
  const [enter, setEnter] = useState('stack');
  const [arc, setArc] = useState(null);

  const procRef = useRef(processed);
  const undoRef = useRef(0);
  const leanRef = useRef(null);
  const deskRef = useRef(null);
  const deckRef = useRef(null);
  const cardRef = useRef(null);
  const mouths = useRef({});
  const done = useRef(false);
  const noteOn = useRef(0); // id of the bin note still waiting or heard (0: none)

  const byDir = useMemo(() => Object.fromEntries(actions.map((a) => [a.dir, a])), [actions]);
  const pos = (d) => (byDir[d] ? d : null);
  const queue = items.filter((i) => !processed.some((p) => p.item_id === i.id));
  const current = queue[0] ?? null;
  // read-aloud: the card on top (who / what it asks), after the module's own title and prompt
  useReadAloud([current?.label, current?.meta, current?.description]);
  const flyingIds = new Set(inflight.map((f) => f.item.id));
  const landed = processed.filter((p) => !flyingIds.has(p.item_id));
  const countOf = (id, list = landed) => list.filter((p) => p.action === id).length;

  const values = useMemo(() => {
    const out = Object.fromEntries(meters.map((m) => [m.id, m.start]));
    for (const p of landed) {
      const fx = consequence(p.item_id, p.action).effects;
      for (const [k, d] of Object.entries(fx)) if (k in out && out[k] != null) out[k] += d;
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landed.map((p) => `${p.item_id}:${p.action}`).join('|'), meters]);

  const ghostFx = lean && current ? consequence(current.id, lean.action.id) : null;

  /* ── output (Confluence schema) ──────────────────────────────────── */
  const output = useCallback(
    (list, u, confirmed = true) => {
      const action_data = { processed_items: list.map(({ item_id, action }) => ({ item_id, action })), undo_count: u, confirmed };
      const out = { module_type: 'swipe', feature_type: 'swipe', action_data, captured_at: new Date().toISOString() };
      // the arena's current resolvers read the action data at the top level
      return dock ? { ...out, ...action_data } : out;
    },
    [dock]
  );

  const emit = useCallback(
    (list, u) => {
      if (!onChange) return;
      const complete = requireAll ? list.length >= items.length : list.length > 0;
      if (!list.length) return onChange(null);
      const o = output(list, u);
      onChange(complete ? o : { ...o, partial: true });
    },
    [onChange, output, requireAll, items.length]
  );

  const preview = useCallback(
    (l) => {
      if (!onPreview) return;
      const base = procRef.current;
      if (l && current) onPreview(output([...base, { item_id: current.id, action: l.action.id }], undoRef.current));
      else onPreview(base.length ? output(base, undoRef.current) : null);
    },
    [onPreview, output, current]
  );

  const setLeanState = useCallback(
    (next) => {
      const prev = leanRef.current;
      if (prev?.action?.id === next?.action?.id && !!prev?.armed === !!next?.armed && prev?.src === next?.src) return;
      leanRef.current = next;
      setLean(next);
      if (next?.armed && !prev?.armed) {
        sfx.tick();
        haptic(4);
      }
      if (prev?.action?.id !== next?.action?.id) preview(next);
    },
    [preview]
  );

  /* ── the throw ───────────────────────────────────────────────────── */
  const throwCard = useCallback(
    (action, from = { x: 0, y: 0, rot: 0 }) => {
      if (locked || !current || done.current) return false;
      const n = countOf(action.id, procRef.current);
      if (action.capacity && n >= action.capacity) {
        setReject({ id: action.id, n: Date.now() });
        sfx.down();
        haptic([18, 30, 18]);
        setTimeout(() => setReject((r) => (r?.id === action.id ? null : r)), 900);
        return false;
      }
      const deck = deckRef.current?.getBoundingClientRect();
      const m = mouths.current[action.id]?.getBoundingClientRect();
      const fallback = { right: [420, 0], left: [-420, 0], up: [0, -320], down: [0, 320] }[action.dir];
      const kz = kOf(deckRef.current);
      const to = deck && m ? { dx: (m.left + m.width / 2 - (deck.left + deck.width / 2)) / kz, dy: (m.top + m.height / 2 - (deck.top + deck.height / 2)) / kz } : { dx: fallback[0], dy: fallback[1] };
      const key = `${current.id}-${Date.now()}`;
      setInflight((f) => [...f, { key, item: current, action, from, to }]);
      const next = [...procRef.current, { item_id: current.id, action: action.id }];
      procRef.current = next;
      setProcessed(next);
      setFlipped(false);
      thrownAt.current = performance.now();
      setEnter('stack');
      leanRef.current = null;
      setLean(null);
      setArc(null);
      sfx.swipe();
      haptic(8);
      emit(next, undoRef.current);
      preview(null);
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locked, current, emit, preview]
  );

  const onLanded = useCallback(
    (key, flown) => {
      // the bin answers a beat after the card lands with its note (voice plan:
      // consequence_map.*.*.note, narrator, P1); the effect chips stay text. The
      // note is off screen by then, so the caption carries its words. One note at
      // a time: a card landing while the last one is still waiting or heard stays
      // silent, so the voice never trails a fast run of throws
      const note = flown ? noteOf(flown.item.id, flown.action.id) : null;
      if (note && !noteOn.current) {
        const id = voice.say(note, {
          by: 'narrator',
          pri: 1,
          delay: 250,
          caption: 'full',
          onEnd: () => {
            if (noteOn.current === id) noteOn.current = 0;
          },
        });
        noteOn.current = id ?? 0;
      }
      setInflight((list) => {
        const f = list.find((x) => x.key === key);
        if (f) {
          const fx = consequence(f.item.id, f.action.id).effects;
          const chips = meters
            .filter((m) => fx[m.id])
            .map((m) => ({ id: m.id, text: `${signed(fx[m.id])} ${m.label}`, good: goodness(m, fx[m.id]) }));
          setBumps((b) => ({ ...b, [f.action.id]: Date.now() }));
          setFloaters((fl) => ({ ...fl, [f.action.id]: { key, chips } }));
          setPulse((p) => ({ ...p, ...Object.fromEntries(Object.keys(fx).map((k) => [k, Date.now()])) }));
          if (f.action.verb === 'discard') sfx.thud();
          else sfx.drop();
        }
        return list.filter((x) => x.key !== key);
      });
    },
    [consequence, noteOf, meters]
  );

  const undo = useCallback(() => {
    const list = procRef.current;
    if (!reversible || locked || inflight.length || !list.length) return;
    const last = list[list.length - 1];
    const deck = deckRef.current?.getBoundingClientRect();
    const m = mouths.current[last.action]?.getBoundingClientRect();
    const kz = kOf(deckRef.current);
    setEnter(deck && m && !reduce ? { dx: (m.left + m.width / 2 - (deck.left + deck.width / 2)) / kz, dy: (m.top + m.height / 2 - (deck.top + deck.height / 2)) / kz } : 'stack');
    const next = list.slice(0, -1);
    procRef.current = next;
    undoRef.current += 1;
    setUndoCount(undoRef.current);
    setProcessed(next);
    setFlipped(false);
    sfx.lift();
    haptic(6);
    emit(next, undoRef.current);
    preview(null);
  }, [reversible, locked, inflight.length, reduce, emit, preview]);

  /* ── drag handlers from the top card ─────────────────────────────── */
  const threshold = () => (typeof window !== 'undefined' && window.innerWidth < 640 ? 64 : 104);

  const onDragLean = useCallback(
    (off) => {
      const d = horizDirOf(off.x, off.y);
      const a = d ? byDir[d] : null;
      setLeanState(a ? { action: a, armed: along(d, off) > threshold(), src: 'drag' } : null);
    },
    [byDir, setLeanState]
  );

  const onRelease = useCallback(
    (off, vel, from) => {
      const ex = off.x + vel.x * 0.12;
      const ey = off.y + vel.y * 0.12;
      const d = horizDirOf(ex, ey);
      const a = d ? byDir[d] : null;
      leanRef.current = null;
      setLean(null);
      setArc(null);
      const horizDominant = Math.abs(off.x) > Math.abs(off.y) * 1.2;
      if (a && horizDominant && (along(d, { x: ex, y: ey }) > threshold() || along(d, vel) > 650)) return throwCard(a, from);
      preview(null);
      return false;
    },
    [byDir, throwCard, preview]
  );

  const onHoverBin = useCallback(
    (a) => {
      if (leanRef.current?.src === 'drag') return;
      setLeanState(a && current && !locked ? { action: a, armed: false, src: 'hover' } : null);
    },
    [setLeanState, current, locked]
  );

  /* ── ghost arc from the deck to the leaning object ───────────────── */
  useLayoutEffect(() => {
    if (!lean || !deskRef.current || !deckRef.current) return setArc(null);
    const desk = deskRef.current.getBoundingClientRect();
    const deck = deckRef.current.getBoundingClientRect();
    const m = mouths.current[lean.action.id]?.getBoundingClientRect();
    if (!m) return setArc(null);
    const kz = kOf(deskRef.current);
    const x0 = (deck.left + deck.width / 2 - desk.left) / kz;
    const y0 = (deck.top + deck.height / 2 - desk.top) / kz;
    const x1 = (m.left + m.width / 2 - desk.left) / kz;
    const y1 = (m.top + m.height / 2 - desk.top) / kz;
    const vertical = AXIS[lean.action.dir] === 'y';
    const cx = vertical ? (x0 + x1) / 2 + 60 : (x0 + x1) / 2;
    const cy = vertical ? (y0 + y1) / 2 : Math.min(y0, y1) - 70;
    setArc({ d: `M${x0},${y0} Q${cx},${cy} ${x1},${y1}`, x1, y1, tone: VERB[lean.action.verb]?.tone });
  }, [lean]);

  /* ── keyboard ────────────────────────────────────────────────────── */
  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable) return;
      const d = KEY[e.key];
      if (d && byDir[d] && current && !locked) {
        e.preventDefault();
        const focused = document.activeElement === cardRef.current;
        if (throwCard(byDir[d]) && focused) requestAnimationFrame(() => cardRef.current?.focus());
        return;
      }
      if ((e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') && !e.repeat) {
        e.preventDefault();
        undo();
      }
      if ((e.key === 'i' || e.key === 'I') && current) setFlipped((f) => !f);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [byDir, current, locked, throwCard, undo]);

  /* ── commit ──────────────────────────────────────────────────────── */
  const ready = !locked && !inflight.length && (requireAll ? !queue.length && processed.length > 0 : processed.length > 0);
  const commit = () => {
    if (done.current || !ready) return;
    done.current = true;
    setLocked(true);
    sfx.stamp();
    haptic([10, 30, 14]);
    const out = output(procRef.current, undoRef.current, true);
    setTimeout(() => onComplete?.(out), reduce ? 200 : 750);
  };

  /* ── render ──────────────────────────────────────────────────────── */
  const tally = actions.map((a) => ({ a, n: countOf(a.id) }));
  const summary = tally.filter((t) => t.n).map((t) => `${t.n} ${t.a.label.toLowerCase()}`).join(' · ');

  const bin = (d) => {
    const a = byDir[d];
    if (!a) return null;
    const n = countOf(a.id);
    const nAll = countOf(a.id, processed);
    const full = !!a.capacity && nAll >= a.capacity;
    return (
      <div className={`sw-cell sw-cell-${d}`}>
        <Bin
          action={a}
          pos={d}
          count={n}
          lean={lean?.action.id === a.id}
          armed={lean?.action.id === a.id && lean?.armed}
          full={full}
          locked={locked}
          sealed={!reversible}
          reject={reject?.id === a.id ? reject.n : null}
          bump={bumps[a.id] ?? 0}
          floater={floaters[a.id]}
          onThrow={(x) => throwCard(x)}
          onHover={onHoverBin}
          disabled={!current || locked}
          mouthRef={(el) => {
            mouths.current[a.id] = el;
          }}
        />
      </div>
    );
  };

  const next = queue[1];
  const forecast = (() => {
    if (locked) return <span style={{ color: 'var(--xp-ink-2)' }}>Triase dikunci · {summary || 'tidak ada'}</span>;
    if (!current) return <span style={{ color: 'var(--xp-ink-2)' }}>{reversible ? 'Antrean kosong. Urungkan untuk mengubah, atau tahan untuk mengunci.' : 'Antrean kosong. Tahan untuk mengunci.'}</span>;
    if (lean && ghostFx) {
      const v = VERB[lean.action.verb];
      const chips = meters.filter((m) => ghostFx.effects[m.id]);
      const full = lean.action.capacity && countOf(lean.action.id, processed) >= lean.action.capacity;
      return (
        <>
          <span className="sw-fc-act" style={{ color: v.tone }}>
            {ARROW[lean.action.dir]} {lean.action.label}
          </span>
          {full ? (
            <span style={{ color: 'var(--xp-caution)' }}>Penuh — {lean.action.capacity} dari {lean.action.capacity}. Kosongkan dulu atau pilih laci lain.</span>
          ) : (
            <>
              {lean.action.verb === 'replace' && current.replacement && <span className="xp-serif italic" style={{ color: 'var(--xp-ink-2)' }}>→ {current.replacement.label}</span>}
              {ghostFx.note && <span className="xp-serif italic sw-fc-note">{ghostFx.note}</span>}
              {chips.map((m) => {
                const dd = ghostFx.effects[m.id];
                const g = goodness(m, dd);
                return (
                  <span key={m.id} className="sw-fc-chip" style={{ color: g > 0 ? 'var(--xp-stable)' : 'var(--xp-signal)', borderColor: g > 0 ? 'rgba(98,255,182,0.35)' : 'rgba(255,91,31,0.4)' }}>
                    {signed(dd)} {m.label}
                  </span>
                );
              })}
              {!chips.length && !ghostFx.note && <span style={{ color: 'var(--xp-ink-3)' }}>tanpa akibat tercatat</span>}
            </>
          )}
        </>
      );
    }
    return (
      <span style={{ color: 'var(--xp-ink-3)' }}>
        {next ? (
          <>
            Berikutnya · <span style={{ color: 'var(--xp-ink-2)' }}>{next.label}</span>
          </>
        ) : (
          'Kartu terakhir'
        )}
      </span>
    );
  })();

  const desk = (
    <div className="sw-wrap">
      <Ledger meters={meters} values={values} ghost={lean && !(lean.action.capacity && countOf(lean.action.id, processed) >= lean.action.capacity) ? ghostFx?.effects : null} pulse={pulse} />
      <div ref={deskRef} className="sw-desk" data-rows={(pos('up') ? 'u' : '') + (pos('down') ? 'd' : '')} data-cols={(pos('left') ? 'l' : '') + (pos('right') ? 'r' : '')} data-locked={locked ? 'true' : undefined}>
        {bin('up')}
        {bin('left')}
        <div className="sw-cell sw-cell-deck">
          <div ref={deckRef} className="sw-deck" data-testid="swipe-deck">
            <span className="sw-slot" aria-hidden />
            {/* the queue under the top card */}
            {queue.slice(1, visible).reverse().map((it, ri, arr) => {
              const depth = arr.length - ri;
              return (
                <motion.div key={it.id} className="xp-paper sw-under" initial={false} animate={{ y: depth * 8, scale: 1 - depth * 0.04, opacity: 1 - depth * 0.18 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} aria-hidden>
                  {depth === 1 && (
                    <div className="sw-under-peek">
                      {it.meta && <span className="xp-kicker">{it.meta}</span>}
                      <b>{it.label}</b>
                    </div>
                  )}
                </motion.div>
              );
            })}
            {current && !locked && (
                <TopCard
                  key={`${current.id}-${undoCount}`}
                  item={current}
                  position={`${items.length - queue.length + 1}/${items.length}`}
                  lean={lean?.src === 'drag' || lean?.src === 'hover' ? lean : null}
                  full={lean ? !!lean.action.capacity && countOf(lean.action.id, processed) >= lean.action.capacity : false}
                  sealed={!reversible}
                  flipped={flipped}
                  onFlip={() => {
                    if (performance.now() - thrownAt.current < 300) return;
                    sfx.tick();
                    setFlipped((f) => !f);
                  }}
                  onLean={onDragLean}
                  onRelease={onRelease}
                  enter={enter}
                  reduce={reduce}
                  cardRef={cardRef}
                />
              )}
            {inflight.map((f) => (
              <FlyingCard key={f.key} f={f} reduce={reduce} onDone={() => onLanded(f.key, f)} sealed={!reversible} />
            ))}
            {!current && !inflight.length && (
              <motion.div className="sw-empty" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                <div className="xp-kicker">{locked ? 'Terkunci' : 'Antrean kosong'}</div>
                <div className="xp-serif text-[19px] leading-tight mt-1.5">{locked ? 'Triase dikirim.' : `${processed.length} kartu disortir.`}</div>
                <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
                  {tally.map(({ a, n }) => (
                    <span key={a.id} className="xp-chip" style={{ color: n ? VERB[a.verb].tone : 'var(--xp-ink-4)', borderColor: n ? 'currentColor' : 'var(--xp-line-2)' }}>
                      {a.label} · {n}
                    </span>
                  ))}
                </div>
                {locked && onReplay && !dock && (
                  <button type="button" className="xp-btn h-8 mt-3 text-[12px]" onClick={onReplay}>
                    <RotateCcw className="h-3.5 w-3.5" /> Ulangi
                  </button>
                )}
              </motion.div>
            )}
          </div>
          <div className="sw-forecast" aria-live="polite">
            {forecast}
          </div>
        </div>
        {bin('right')}
        {bin('down')}
        {arc && !reduce && (
          <svg className="sw-arc" aria-hidden>
            <path d={arc.d} fill="none" stroke={arc.tone} strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" className="wm-march" opacity={lean?.armed ? 0.95 : 0.5} />
            <circle cx={arc.x1} cy={arc.y1} r={lean?.armed ? 9 : 6} fill="none" stroke={arc.tone} strokeWidth="1.6" opacity="0.9" />
          </svg>
        )}
      </div>
      <div className="sw-rail">
        <button type="button" className="sw-undo" onClick={undo} disabled={!reversible || locked || !processed.length || !!inflight.length} aria-label={reversible ? `Urungkan lemparan terakhir. ${undoCount} kali diurungkan.` : 'Lemparan bersifat final dan tidak bisa diurungkan'} title={reversible ? 'Urungkan (Z)' : 'Final'} data-testid="swipe-undo">
          {reversible ? <Undo2 className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
          <span className="text-[12px] font-semibold">{reversible ? 'Urungkan' : 'Final'}</span>
          {reversible && undoCount > 0 && <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>×{undoCount}</span>}
        </button>
        <div className="sw-receipt" role="img" aria-label={`${processed.length} dari ${items.length} kartu diproses`}>
          {items.map((it, i) => {
            const p = processed.find((x) => x.item_id === it.id);
            const a = p && actions.find((x) => x.id === p.action);
            const isCur = current?.id === it.id;
            return <span key={it.id} title={a ? `${it.label}: ${a.label}` : it.label} style={{ background: a ? VERB[a.verb].tone : isCur ? 'var(--xp-ink-2)' : 'var(--xp-line-2)', opacity: a && flyingIds.has(it.id) ? 0.4 : 1 }} data-cur={isCur ? 'true' : undefined} />;
          })}
          <span className="xp-mono text-[10.5px] ml-1.5 whitespace-nowrap" style={{ color: 'var(--xp-ink-3)' }}>
            {queue.length ? `${queue.length} tersisa` : 'selesai'}
          </span>
        </div>
        <span className="sw-keys xp-mono" aria-hidden>
          ← → geser{byDir.up || byDir.down ? ' · ↑ ↓ klik/panah' : ''} · I detail{reversible ? ' · Z urungkan' : ''}
        </span>
      </div>
    </div>
  );

  if (dock) return desk;

  return (
    <ModuleStage
      chip="Triase"
      chipTone="warn"
      kicker={pack.kicker}
      title={pack.title}
      prompt={pack.prompt}
      wide
      meta={!reversible ? <span className="xp-chip" style={{ color: 'var(--xp-caution)', borderColor: 'rgba(255,194,75,0.45)' }}><Lock className="h-3 w-3" /> langsung berlaku</span> : null}
      footer={
        <CommitBar
          ready={ready}
          hint={locked ? 'Terkunci' : inflight.length ? 'Kartu sedang mendarat…' : queue.length ? `${queue.length} kartu lagi` : 'Sortir minimal satu kartu'}
          label="Tahan untuk mengunci triase"
          onCommit={commit}
          note={!reversible && !locked ? 'Setiap lemparan langsung berlaku — tidak ada urungkan.' : null}
        />
      }
    >
      {desk}
    </ModuleStage>
  );
}

/* ────────────────────────────────────────────────────────────────────── */
/* The card                                                              */
/* ────────────────────────────────────────────────────────────────────── */

function CardFront({ item, position, stamp, canFlip }) {
  return (
    <div className="sw-face">
      <div className="flex items-center justify-between gap-2">
        <span className="xp-mono text-[9.5px] tracking-[0.14em] uppercase truncate" style={{ color: 'var(--xp-paper-ink-3)' }}>
          {item.meta ?? 'Butir'}
        </span>
        <span className="flex items-center gap-1.5 flex-none xp-mono text-[10px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
          {canFlip && (
            <span className="sw-info" aria-hidden>
              <Info className="h-2.5 w-2.5" />
            </span>
          )}
          {position}
        </span>
      </div>
      <h3 className="sw-title">{item.label}</h3>
      <p className="xp-serif sw-desc">{item.description}</p>
      {item.facts.length > 0 && (
        <div className="sw-facts">
          {item.facts.slice(0, 3).map((f, i) => (
            <span key={i} className="xp-mono">
              {f.label && <span style={{ color: 'var(--xp-paper-ink-3)' }}>{f.label} </span>}
              {f.value}
            </span>
          ))}
        </div>
      )}
      {stamp}
    </div>
  );
}

function CardBack({ item }) {
  return (
    <div className="sw-face sw-back">
      <div className="xp-mono text-[9.5px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
        Detail · {item.label}
      </div>
      <dl className="mt-2 grid gap-1">
        {item.facts.map((f, i) => (
          <div key={i} className="flex items-baseline justify-between gap-3 border-b pb-1" style={{ borderColor: 'var(--xp-paper-line)' }}>
            <dt className="text-[11.5px]" style={{ color: 'var(--xp-paper-ink-2)' }}>
              {f.label ?? '•'}
            </dt>
            <dd className="xp-mono text-[11.5px] font-medium text-right">{f.value}</dd>
          </div>
        ))}
      </dl>
      {item.replacement && (
        <div className="mt-2.5 text-[11.5px] leading-snug">
          <span className="xp-mono text-[9.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--xp-paper-ink-3)' }}>
            Alternatif
          </span>
          <div className="font-semibold">{item.replacement.label}</div>
          {item.replacement.description && <div className="xp-serif" style={{ color: 'var(--xp-paper-ink-2)' }}>{item.replacement.description}</div>}
        </div>
      )}
      <div className="mt-auto pt-2 xp-mono text-[9.5px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
        ketuk lagi untuk membalik
      </div>
    </div>
  );
}

function Stamp({ lean, full, sealed }) {
  if (!lean) return null;
  const v = VERB[lean.action.verb] ?? VERB.keep;
  const d = lean.action.dir;
  const place = {
    right: { left: 14, top: '40%', rotate: -11 },
    left: { right: 14, top: '40%', rotate: 11 },
    up: { left: '50%', top: '38%', rotate: -4, x: '-50%' },
    down: { left: '50%', top: '38%', rotate: 4, x: '-50%' },
  }[d];
  return (
    <motion.span
      key={`${lean.action.id}-${full}`}
      className="sw-stamp"
      initial={{ opacity: 0, scale: 1.7 }}
      animate={{ opacity: lean.armed ? 1 : 0.42, scale: lean.armed ? 1 : 0.9, rotate: place.rotate, x: place.x ?? 0 }}
      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
      style={{ left: place.left, right: place.right, top: place.top, bottom: place.bottom, color: full ? '#6d665a' : v.ink }}
      aria-hidden
    >
      {full ? 'Penuh' : lean.action.label}
      {sealed && !full && <span className="sw-stamp-sub">final</span>}
    </motion.span>
  );
}

function TopCard({ item, position, lean, full, sealed, flipped, onFlip, onLean, onRelease, enter, reduce, cardRef }) {
  const fromBin = enter && typeof enter === 'object';
  const x = useMotionValue(fromBin ? enter.dx : 0);
  const y = useMotionValue(fromBin ? enter.dy : 0);
  const s = useMotionValue(fromBin ? 0.3 : 1);
  const rotate = useTransform(x, [-320, 0, 320], reduce ? [0, 0, 0] : [-16, 0, 16]);
  const dragging = useRef(false);
  const endedAt = useRef(0); // onTap fires after onDragEnd on the same pointer-up

  useEffect(() => {
    if (!fromBin) return;
    const sp = { type: 'spring', stiffness: 260, damping: 24 };
    animate(x, 0, sp);
    animate(y, 0, sp);
    animate(s, 1, sp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const back = () => {
    const sp = { type: 'spring', stiffness: 520, damping: 30 };
    animate(x, 0, sp);
    animate(y, 0, sp);
  };

  return (
    <motion.div
      className="sw-top"
      initial={enter === 'stack' && !reduce ? { y: 8, scale: 0.96, opacity: 0.9 } : false}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.01 } }}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
    >
      <motion.div
        ref={cardRef}
        className="sw-card touch-pan-y"
        style={{ x, y, rotate, scale: s }}
        drag="x"
        dragMomentum={false}
        dragElastic={0}
        whileDrag={{ cursor: 'grabbing' }}
        onDragStart={() => {
          dragging.current = true;
          sfx.lift();
        }}
        onDrag={(e, info) => onLean(info.offset)}
        onDragEnd={(e, info) => {
          dragging.current = false;
          endedAt.current = performance.now();
          const ok = onRelease(info.offset, info.velocity, { x: x.get(), y: y.get(), rot: rotate.get() });
          if (!ok) back();
        }}
        onTap={() => !dragging.current && performance.now() - endedAt.current > 250 && onFlip()}
        tabIndex={0}
        role="button"
        aria-roledescription="kartu yang bisa digeser ke kiri atau kanan"
        aria-label={`${item.label}. ${item.meta ?? ''}. ${item.description}. Geser kiri atau kanan, atau pilih laci. Enter untuk detail.`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            onFlip();
          }
        }}
        data-testid="swipe-card"
      >
        <motion.div className="sw-flip" animate={{ rotateY: flipped ? 180 : 0 }} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 26 }}>
          <div className="xp-paper sw-side sw-side-front">
            <CardFront item={item} position={position} canFlip={item.facts.length > 0 || !!item.replacement} stamp={<AnimatePresence>{lean && <Stamp lean={lean} full={full} sealed={sealed} />}</AnimatePresence>} />
          </div>
          <div className="xp-paper sw-side sw-side-back">
            <CardBack item={item} />
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

function FlyingCard({ f, reduce, onDone, sealed }) {
  const { from, to } = f;
  const horizontal = AXIS[f.action.dir] === 'x';
  const peak = horizontal ? Math.min(from.y, to.dy) - 70 : (from.y + to.dy) / 2;
  const spin = horizontal ? (to.dx > 0 ? 28 : -28) : 0;
  const v = VERB[f.action.verb] ?? VERB.keep;
  return (
    <motion.div
      className="sw-fly"
      initial={{ x: from.x, y: from.y, rotate: from.rot, scale: 1, opacity: 1 }}
      animate={
        reduce
          ? { opacity: 0, scale: 0.9 }
          : { x: [from.x, (from.x + to.dx) / 2, to.dx], y: [from.y, peak, to.dy], rotate: [from.rot, from.rot + spin * 0.6, spin], scale: [1, 0.62, 0.16], opacity: [1, 1, 0.85] }
      }
      transition={reduce ? { duration: 0.16 } : { duration: 0.46, ease: [0.3, 0.05, 0.4, 1], times: [0, 0.5, 1] }}
      onAnimationComplete={onDone}
      aria-hidden
    >
      <div className="xp-paper sw-side sw-side-front" style={{ position: 'absolute', inset: 0 }}>
        <CardFront item={f.item} position="" stamp={<span className="sw-stamp" style={{ left: '50%', top: '42%', transform: 'translate(-50%,-50%) rotate(-8deg)', color: v.ink }}>{f.action.label}</span>} />
      </div>
    </motion.div>
  );
}
