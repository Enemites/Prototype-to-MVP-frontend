// PLATFORM · Text Input — "Kawat": writing as a dispatch that travels.
//
// The user writes on a cream slip addressed to someone in the world. While
// they write, the platform reads signals they can act on (never a grade):
//   bulbs  = which interpretation targets already show a cue (tap = add opener)
//   stamp  = the function the text has (answer, question, hypothesis…),
//            read automatically, overridable by picking another stamp
//   meter  = depth against minimum_depth; the commit unlocks at the minimum
//   ghost  = the recipient's windows that will light, + a "?" bubble when a
//            follow-up question is likely (follow_up_policy)
// Hold to send: the stamp slams, the slip folds, the packet runs the wire,
// the building lights up and a carbon copy stays on the desk.
//
// mode 'lab'  → ModuleStage + its own hold-to-send, onComplete(output) once
// mode 'dock' → slip + bulbs only; onChange(output | partial) / onPreview

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, readText, outputOf, wordsOf, TYPE_LABEL } from './read';
import { Scene, LAMP, iconOf } from './Scene';
import { Slip, Stamp } from './Slip';
import './text-input.css';

function useNarrow(ref, at = 640) {
  const [narrow, setNarrow] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < at : false));
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < at));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, at]);
  return narrow;
}

/* ── the lamps: interpretation targets you can see light up ─────────── */
function Lamp({ t, i, lit, onAdd, onFlash, row }) {
  const c = LAMP[i % LAMP.length];
  const I = iconOf(t);
  return (
    <motion.button
      type="button"
      layout
      className="ti-lamp"
      data-lit={lit || undefined}
      style={{ '--c': c }}
      onClick={() => (lit ? onFlash(i) : onAdd(t))}
      aria-label={`${t.label}: ${lit ? 'sudah terbaca di tulisanmu. Tunjukkan' : `belum terbaca${t.scaffold ? `. Tambah pembuka “${t.scaffold.trim()}”` : ''}`}`}
      aria-pressed={lit}
    >
      <span className="ti-bulb" aria-hidden />
      <span className="min-w-0 leading-tight">
        <span className="flex items-center gap-1.5 text-[12.5px] font-semibold" style={{ color: lit ? 'var(--xp-ink)' : 'var(--xp-ink-2)' }}>
          <I className="h-3.5 w-3.5 flex-none" style={{ color: lit ? c : 'var(--xp-ink-3)' }} />
          <span className="truncate">{t.label}</span>
        </span>
        <span className="block xp-mono text-[12px] mt-0.5 truncate" style={{ color: lit ? c : 'var(--xp-ink-3)' }}>
          {lit ? '✓ terbaca' : t.hint || 'belum terbaca'}
        </span>
      </span>
      {!lit && t.scaffold && !row && <span className="ti-add">+ pembuka</span>}
      {!lit && t.scaffold && row && <span className="ti-add">+</span>}
    </motion.button>
  );
}

/**
 * What the reader is waiting for, one question at a time. Every question comes
 * with sentences that can be sent as they are: writing is the dearest thing a
 * screen can ask for, so it is offered, never required.
 */
function Ask({ targets, hits, picks, onPick, onFlash }) {
  const [open, setOpen] = useState(null);
  const at = open ?? hits.findIndex((h) => !h);
  const t = targets[at];
  return (
    <div className="ti-ask" data-testid="ti-ask">
      <div className="ti-parts" role="group" aria-label="Yang ditunggu pembacanya">
        {targets.map((x, i) => (
          <button
            key={x.id}
            type="button"
            className="ti-part"
            data-lit={hits[i] || undefined}
            data-on={i === at || undefined}
            style={{ '--c': LAMP[i % LAMP.length] }}
            onClick={() => {
              if (hits[i]) onFlash(i);
              setOpen(i === open ? null : i);
            }}
          >
            {hits[i] ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="ti-part-dot" aria-hidden />}
            {x.label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {t && (
          <motion.div key={t.id} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.18 }}>
            <p className="ti-ask-q">{t.ask}</p>
            <div className="ti-ideas">
              {t.ideas.map((x) => (
                <button
                  key={x}
                  type="button"
                  className="ti-idea"
                  data-on={picks[t.id] === x || undefined}
                  data-testid="ti-idea"
                  onClick={() => {
                    onPick(t, x);
                    setOpen(null);
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TextInputSurface({ pack, mode = 'lab', onComplete, onChange, onPreview }) {
  const model = useMemo(() => normalize(pack), [pack]);
  const root = useRef(null);
  const ta = useRef(null);
  const narrow = useNarrow(root);
  const reduced = useReducedMotion();
  const dock = mode === 'dock';
  const guided = !dock && model.targets.length > 0 && model.targets.every((t) => t.ideas.length);
  const [picks, setPicks] = useState({});

  const [text, setText] = useState('');
  const [chosen, setChosen] = useState(null);
  const [revisions, setRevisions] = useState(0);
  const [used, setUsed] = useState([]);
  const [typing, setTyping] = useState(false);
  const [flash, setFlash] = useState(null);
  const [stage, setStage] = useState(0); // 0 write · 1 stamp · 2 fold · 3 travel · 4 arrived
  const textRef = useRef('');
  const burst = useRef({ rev: false, timer: 0 });
  const r = useMemo(() => readText(text, model, chosen), [text, model, chosen]);
  const prevHits = useRef(r.hits);
  const prevReady = useRef(r.ready);
  const done = useRef(false);
  const final = useRef(null);

  // juice: a bulb lights, the minimum is reached
  useEffect(() => {
    const newly = r.hits.some((h, i) => h && !prevHits.current[i]);
    if (newly && stage === 0) {
      sfx.spark();
      haptic(6);
    }
    if (r.ready && !prevReady.current && stage === 0) sfx.up();
    prevHits.current = r.hits;
    prevReady.current = r.ready;
  }, [r, stage]);

  // dock: publish a partial output while incomplete
  useEffect(() => {
    if (!dock) return;
    const out = { ...outputOf(model, text, r, { revisions, scaffolds: used, confirmed: false }), response: text, word_count: r.depth.words, edit_count: revisions };
    onChange?.(r.ready ? out : { ...out, partial: true });
    if (text.trim()) onPreview?.(out);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dock, text, chosen, revisions]);

  useEffect(() => () => clearTimeout(burst.current.timer), []);

  const write = useCallback((next, viaScaffold) => {
    const prev = textRef.current;
    if (!viaScaffold && !next.startsWith(prev) && wordsOf(prev).length >= 3) burst.current.rev = true;
    textRef.current = next;
    setText(next);
    setTyping(true);
    clearTimeout(burst.current.timer);
    burst.current.timer = setTimeout(() => {
      if (burst.current.rev) setRevisions((n) => n + 1);
      burst.current.rev = false;
      setTyping(false);
    }, 900);
  }, []);

  const insert = useCallback(
    (phrase, id) => {
      if (stage) return;
      const el = ta.current;
      const value = textRef.current;
      const start = el && document.activeElement === el ? el.selectionStart : value.length;
      const end = el && document.activeElement === el ? el.selectionEnd : value.length;
      const before = value.slice(0, start);
      const sep = before && !/\s$/.test(before) ? (/[.!?:]$/.test(before.trim()) ? ' ' : '. ') : '';
      const head = before + sep + phrase;
      write(head + value.slice(end), true);
      setUsed((u) => (u.includes(id) ? u : [...u, id]));
      sfx.lift();
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(head.length, head.length);
      });
    },
    [stage, write]
  );

  // a ready sentence lands on the slip; choosing another for the same question swaps it
  const pick = (t, sentence) => {
    if (stage) return;
    const value = textRef.current;
    const old = picks[t.id];
    const next = old && value.includes(old) ? value.replace(old, sentence) : `${value.trim()}${value.trim() ? (/[.!?…]$/.test(value.trim()) ? ' ' : '. ') : ''}${sentence}`;
    setPicks((p) => ({ ...p, [t.id]: sentence }));
    write(next, true);
    sfx.lift();
    haptic(6);
  };

  const flashTarget = (i) => {
    sfx.tick();
    setFlash(i);
    setTimeout(() => setFlash(null), 1900);
  };

  const commit = () => {
    if (done.current || !r.ready) return;
    done.current = true;
    final.current = outputOf(model, text, r, { revisions, scaffolds: used, confirmed: true });
    ta.current?.blur();
    sfx.stamp();
    haptic([14, 40, 24]);
    if (reduced) {
      setStage(4);
      setTimeout(() => onComplete?.(final.current), 260);
      return;
    }
    setStage(1);
    setTimeout(() => {
      sfx.whoosh();
      setStage(2);
    }, 380);
    setTimeout(() => setStage(3), 720);
  };

  const arrive = useCallback(() => {
    setStage(4);
    sfx.lights();
    haptic(10);
    setTimeout(() => onComplete?.(final.current), 200);
  }, [onComplete]);

  /* ── derived view state ──────────────────────────────────────────── */
  const lampTargets = model.targets;
  const bulbs = lampTargets.map((_, i) => ({ lit: r.hits[i], color: LAMP[i % LAMP.length] }));
  const firstMissing = r.missing[0];
  const sent = stage >= 4;
  const forecastLit = r.ready ? 0.25 + 0.75 * (0.35 * Math.min(1, r.depth.score / 0.66) + 0.65 * r.coverage) : 0.06;
  const bubble = sent
    ? final.current?.action_data.follow_up_expected
      ? { icon: 'ask', tone: 'info', label: 'Ada yang mau ditanyakan', pop: true }
      : { icon: 'check', tone: 'good', label: 'Diterima', pop: true }
    : null;
  const extraOpeners = model.scaffolds.filter((s) => !lampTargets.some((t) => t.scaffold.trim() === s.trim()));
  const typeLabel = TYPE_LABEL[r.type];
  // one line for the dock: what the reader will still ask about
  const forecast = !text.trim() || r.block || !r.followUp ? '' : `${model.recipient.name} mungkin bertanya balik${firstMissing ? ` soal ${firstMissing.label.toLowerCase()}` : ''}.`;

  /* ── pieces ─────────────────────────────────────────────────────── */
  const over = r.chars > model.maxChars;
  const slipFooter = over ? (
    <div className="text-[13px] tabular-nums" style={{ color: '#b8432a' }}>
      Kelebihan {r.chars - model.maxChars} huruf
    </div>
  ) : null;

  const slip = (
    <Slip
      ref={ta}
      kind={model.slip.kind}
      to={model.recipient.name}
      from={model.slip.from}
      ask=""
      type={dock ? r.type : null}
      auto={!chosen}
      expected={model.expected}
      onPickType={(t) => setChosen(t)}
      value={text}
      onChange={(v) => !stage && write(v)}
      placeholder={model.placeholder}
      maxChars={model.maxChars}
      marks={r.marks}
      flash={flash}
      sealed={stage >= 1}
      footer={slipFooter}
      compact={dock}
      minRows={3}
      ariaLabel={model.prompt || 'Tulisanmu'}
    >
      {dock && r.offType && stage === 0 && (
        <div className="relative z-[1] mx-4 sm:mx-5 mt-1 text-[12px]" style={{ color: '#9a6200' }}>
          Ini terbaca sebagai {typeLabel.toLowerCase()}. Yang diminta {TYPE_LABEL[model.expected].toLowerCase()}.
        </div>
      )}
      {dock && r.offTopic && stage === 0 && (
        <div className="relative z-[1] mx-4 sm:mx-5 mt-1 text-[12px]" style={{ color: '#9a6200' }}>
          Belum menyinggung {model.relevance.terms.slice(0, 3).join(', ')}.
        </div>
      )}
    </Slip>
  );

  const lamps = (row) => (
    <div className={row ? 'ti-row' : 'grid gap-2'} role="group" aria-label="Yang dibaca penerima">
      {lampTargets.map((t, i) => (
        <Lamp key={t.id} t={t} i={i} lit={r.hits[i]} row={row} onAdd={(x) => x.scaffold && insert(x.scaffold, x.id)} onFlash={flashTarget} />
      ))}
      {row &&
        extraOpeners.map((s) => (
          <button key={s} type="button" className="ti-opener" onClick={() => insert(s, s.trim())}>
            {s.trim().replace(/:$/, '')}…
          </button>
        ))}
    </div>
  );

  if (dock)
    return (
      <div ref={root} className="w-full max-w-[760px] mx-auto px-4 grid gap-3">
        {slip}
        {lamps(true)}
        <p className="text-center text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
          {forecast}
        </p>
      </div>
    );

  const receipt = (
    <motion.div className="xp-paper ti-receipt relative" initial={{ opacity: 0, y: 24, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0.4 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }}>
      <div className="ti-perf" aria-hidden />
      <div className="relative z-[1] px-4 sm:px-5 pt-3 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="leading-tight">
            <div className="text-[12px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {model.slip.kind} untuk {model.recipient.name}
            </div>
          </div>
<Stamp type={final.current?.action_data.response_type ?? r.type} size="lg" slam />
        </div>
        <p className="ti-carbon mt-3">{final.current?.action_data.text}</p>
      </div>
    </motion.div>
  );

  return (
    <div ref={root} className="h-full">
      <ModuleStage
        title={pack.title}
        prompt={model.prompt}
        footer={stage ? null : <CommitBar ready={r.ready} hint={!text.trim() ? 'Pilih kalimat, atau tulis sendiri' : r.block?.text ?? ''} label={`Kirim ${model.slip.kind.toLowerCase()}`} onCommit={commit} />}
      >
        <div className="grid gap-3 sm:gap-4">
          <div className="relative ti-stage" data-small={stage < 3 || undefined}>
            <Scene
              recipient={model.recipient}
              sender={model.slip.from}
              narrow={narrow}
              depth={r.depth.score}
              typing={typing && stage === 0}
              bulbs={bulbs}
              forecast={forecastLit}
              received={sent ? Math.max(0.15, forecastLit) : null}
              bubble={bubble}
              sending={stage === 3}
              reduced={reduced}
              onArrive={arrive}
            />
          </div>
          <div className={narrow || stage > 0 ? 'grid gap-3' : `grid gap-5 items-start ${guided ? 'grid-cols-[minmax(0,1fr)_minmax(0,400px)]' : 'grid-cols-[minmax(0,1fr)_260px]'}`}>
            <div className="min-w-0 relative" style={{ perspective: 900 }}>
              <AnimatePresence mode="wait" initial={false}>
                {stage < 3 ? (
                  <motion.div
                    key="slip"
                    animate={stage === 2 ? { scaleY: 0.06, y: -70, opacity: 0.0, rotateX: 50 } : { scaleY: 1, y: 0, opacity: 1, rotateX: 0 }}
                    transition={stage === 2 ? { duration: 0.42, ease: [0.7, 0, 0.3, 1] } : { type: 'spring', stiffness: 200, damping: 24 }}
                    style={{ transformOrigin: '50% 0%' }}
                    exit={{ opacity: 0 }}
                  >
                    {slip}
                  </motion.div>
                ) : (
                  <motion.div key="receipt" initial={{ opacity: 0 }} animate={{ opacity: stage >= 4 ? 1 : 0 }}>
                    {receipt}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {stage === 0 &&
              (guided ? (
                <Ask targets={lampTargets} hits={r.hits} picks={picks} onPick={pick} onFlash={flashTarget} />
              ) : narrow ? (
                lamps(true)
              ) : (
                <div className="grid gap-3">
                  <div className="xp-kicker">Yang dicari {model.recipient.name}</div>
                  {lamps(false)}
                  {extraOpeners.length > 0 && (
                    <>
                      <div className="xp-kicker mt-1">Pembuka kalimat</div>
                      <div className="flex flex-wrap gap-1.5">
                        {extraOpeners.map((s) => (
                          <button key={s} type="button" className="ti-opener" onClick={() => insert(s, s.trim())}>
                            {s.trim().replace(/:$/, '')}…
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ))}
          </div>
        </div>
      </ModuleStage>
    </div>
  );
}

