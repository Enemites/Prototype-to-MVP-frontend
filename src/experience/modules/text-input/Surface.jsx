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
import { RotateCcw, Check, HelpCircle, Undo2 } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, readText, outputOf, wordsOf, TYPE_LABEL, DEPTH } from './read';
import { Scene, LAMP, iconOf } from './Scene';
import { Slip, Stamp } from './Slip';
import './text-input.css';
import { useSayOnShow } from '../../voice/useVoice';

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
      aria-label={`${t.label}: ${lit ? 'sudah terbaca di tulisanmu — tunjukkan' : `belum terbaca${t.scaffold ? ` — tambah pembuka “${t.scaffold.trim()}”` : ''}`}`}
      aria-pressed={lit}
    >
      <span className="ti-bulb" aria-hidden />
      <span className="min-w-0 leading-tight">
        <span className="flex items-center gap-1.5 text-[12.5px] font-semibold" style={{ color: lit ? 'var(--xp-ink)' : 'var(--xp-ink-2)' }}>
          <I className="h-3.5 w-3.5 flex-none" style={{ color: lit ? c : 'var(--xp-ink-3)' }} />
          <span className="truncate">{t.label}</span>
        </span>
        <span className="block xp-mono text-[9.5px] mt-0.5 truncate" style={{ color: lit ? c : 'var(--xp-ink-3)' }}>
          {lit ? '✓ terbaca' : t.hint || 'belum terbaca'}
        </span>
      </span>
      {!lit && t.scaffold && !row && <span className="ti-add">+ pembuka</span>}
      {!lit && t.scaffold && row && <span className="ti-add">+</span>}
    </motion.button>
  );
}

function DepthMeter({ r, model }) {
  const need = DEPTH[model.depth];
  const ok = r.depth.level >= need.i;
  const levels = Object.values(DEPTH);
  return (
    <div className="flex-1 min-w-0">
      <div className="ti-depth" role="meter" aria-label="Kedalaman tulisan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.depth.score * 100)} aria-valuetext={r.depth.level >= 0 ? levels[r.depth.level].label : 'belum'}>
        <div className="ti-depth-fill" style={{ width: `${r.depth.score * 100}%`, background: ok ? '#0f7a4d' : 'var(--xp-paper-ink)' }} />
        <span className="ti-depth-tick" style={{ left: '33.3%' }} />
        <span className="ti-depth-tick" style={{ left: '66.6%' }} />
      </div>
      <div className="mt-1 grid grid-cols-3 xp-mono text-[9px] tracking-[0.06em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
        {levels.map((l) => (
          <span key={l.label} className={l.i === 1 ? 'text-center' : l.i === 2 ? 'text-right' : ''} style={{ color: l.i === need.i ? (ok ? '#0f7a4d' : 'var(--xp-paper-ink)') : undefined, fontWeight: l.i === need.i ? 700 : 400 }}>
            {l.i === need.i ? '▲ ' : ''}
            {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TextInputSurface({ pack, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const model = useMemo(() => normalize(pack), [pack]);
  const root = useRef(null);
  const ta = useRef(null);
  const narrow = useNarrow(root);
  const reduced = useReducedMotion();
  const dock = mode === 'dock';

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
      setTimeout(() => onComplete?.(final.current), 700);
      return;
    }
    setStage(1);
    setTimeout(() => {
      sfx.whoosh();
      setStage(2);
    }, 520);
    setTimeout(() => setStage(3), 980);
  };

  const arrive = useCallback(() => {
    setStage(4);
    sfx.lights();
    haptic(10);
    setTimeout(() => onComplete?.(final.current), 1250);
  }, [onComplete]);

  /* ── derived view state ──────────────────────────────────────────── */
  const lampTargets = model.targets;
  const bulbs = lampTargets.map((_, i) => ({ lit: r.hits[i], color: LAMP[i % LAMP.length] }));
  const firstMissing = r.missing[0];
  const sent = stage >= 4;
  const forecastLit = r.ready ? 0.25 + 0.75 * (0.35 * Math.min(1, r.depth.score / 0.66) + 0.65 * r.coverage) : 0.06;
  const bubble = sent
    ? final.current?.action_data.follow_up_expected
      ? { icon: 'ask', tone: 'info', label: 'Penerima akan bertanya balik', pop: true }
      : { icon: 'check', tone: 'good', label: 'Diterima', pop: true }
    : stage === 0 && text.trim()
      ? r.offType
        ? { icon: 'ask', tone: 'caution', label: 'Fungsi berbeda dari yang diminta', ghost: true }
        : firstMissing
          ? { icon: iconOf(firstMissing), tone: 'caution', label: `Belum ada: ${firstMissing.label}`, ghost: true }
          : null
      : null;
  const extraOpeners = model.scaffolds.filter((s) => !lampTargets.some((t) => t.scaffold.trim() === s.trim()));
  const typeLabel = TYPE_LABEL[r.type];
  const tierLine = sent ? model.reception[r.tier] : null;
  // after send, the reception line the slip earned is heard as it appears (voice plan: reception.*, narrator, P1)
  useSayOnShow(tierLine, { by: 'narrator', pri: 1, delay: 420 }, sent);

  const forecast = !text.trim()
    ? `${model.recipient.name} menunggu ${TYPE_LABEL[model.expected].toLowerCase()} · ${DEPTH[model.depth].label.toLowerCase()}.`
    : r.block
      ? `${model.recipient.name} belum bisa menerima: ${r.block.text.toLowerCase()}.`
      : `Bila dikirim: ${model.recipient.name} menerima ${typeLabel.toLowerCase()} · ${r.covered}/${lampTargets.length} tanda terbaca${
          r.followUp ? ` · kemungkinan bertanya balik${firstMissing ? ` soal ${firstMissing.label.toLowerCase()}` : r.offType ? ' karena fungsinya beda' : ''}` : model.follow.allowed ? ' · tanpa pertanyaan balik' : ''
        }.`;

  /* ── pieces ─────────────────────────────────────────────────────── */
  const slipFooter = (
    <div className="flex items-end gap-3">
      <div className="leading-none">
        <div className="xp-mono text-[15px] font-semibold tabular-nums">{r.depth.words}</div>
        <div className="xp-mono text-[9px] uppercase tracking-[0.08em] mt-1" style={{ color: 'var(--xp-paper-ink-3)' }}>
          kata
        </div>
      </div>
      <DepthMeter r={r} model={model} />
      <div className="leading-none text-right">
        <div className="xp-mono text-[12px] tabular-nums" style={{ color: r.chars > model.maxChars ? '#b8432a' : 'var(--xp-paper-ink-2)' }}>
          {model.maxChars - r.chars}
        </div>
        <div className="xp-mono text-[9px] uppercase tracking-[0.08em] mt-1" style={{ color: 'var(--xp-paper-ink-3)' }}>
          sisa
        </div>
      </div>
    </div>
  );

  const slip = (
    <Slip
      ref={ta}
      kind={model.slip.kind}
      number={model.slip.number}
      to={model.recipient.name}
      from={model.slip.from}
      ask={`diminta: ${TYPE_LABEL[model.expected].toLowerCase()} · ${DEPTH[model.depth].label.toLowerCase()}${model.follow.allowed ? ` · boleh ditanya balik ×${model.follow.max_questions}` : ''}`}
      type={r.type}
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
      minRows={narrow || dock ? 3 : 4}
      ariaLabel={model.prompt || 'Tulisanmu'}
    >
      {r.offType && stage === 0 && (
        <div className="relative z-[1] mx-4 sm:mx-5 mt-1 xp-mono text-[10px]" style={{ color: '#9a6200' }}>
          ◆ Terbaca sebagai {typeLabel.toLowerCase()} — yang diminta {TYPE_LABEL[model.expected].toLowerCase()}. {model.follow.allowed ? 'Penerima mungkin bertanya balik.' : ''}
        </div>
      )}
      {r.offTopic && stage === 0 && (
        <div className="relative z-[1] mx-4 sm:mx-5 mt-1 xp-mono text-[10px]" style={{ color: '#9a6200' }}>
          ◆ Belum menyinggung konteksnya ({model.relevance.terms.slice(0, 3).join(', ')}…)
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
        <p className="text-center xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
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
            <div className="xp-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
              Tembusan · {model.slip.kind} No. {model.slip.number}
            </div>
            <div className="mt-1 text-[12.5px]">
              <span className="ti-cap">Diterima</span> <b>{model.recipient.name}</b>
            </div>
          </div>
          <Stamp type={final.current?.action_data.response_type ?? r.type} size="lg" slam />
        </div>
        <p className="ti-carbon mt-3">{final.current?.action_data.text}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 xp-mono text-[10.5px]" style={{ color: 'var(--xp-paper-ink-2)' }}>
          <span>{final.current?.action_data.word_count} kata</span>
          <span>
            {r.covered}/{lampTargets.length} tanda terbaca
          </span>
          <span>revisi {final.current?.action_data.revision_count}</span>
          <span style={{ color: final.current?.action_data.follow_up_expected ? '#2f5fa8' : '#0f7a4d' }}>{final.current?.action_data.follow_up_expected ? '? penerima akan bertanya balik' : '✓ tanpa pertanyaan balik'}</span>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div ref={root} className="h-full">
      <ModuleStage
        chip={sent ? 'Terkirim' : 'Tulis'}
        chipTone={sent ? 'good' : 'signal'}
        kicker={pack.kicker}
        title={pack.title}
        prompt={model.prompt}
        footer={
          sent ? (
            <div className="mx-auto w-full max-w-[560px] flex items-center justify-center gap-3">
              <span className="xp-mono text-[11px] flex items-center gap-1.5" style={{ color: 'var(--xp-stable)' }}>
                <Check className="h-3.5 w-3.5" /> Terkirim ke {model.recipient.name}
              </span>
              {onReplay && (
                <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
                  <RotateCcw className="h-3.5 w-3.5" /> Tulis ulang
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-2">
              <p className="text-center xp-mono text-[10.5px] leading-snug max-w-[620px] mx-auto" style={{ color: r.block && text.trim() ? 'var(--xp-caution)' : 'var(--xp-ink-3)' }} aria-live="polite">
                {forecast}
              </p>
              <CommitBar ready={r.ready && stage === 0} hint={r.block?.text ?? 'Tulis jawabanmu dulu'} label={`Tahan untuk mengirim ${model.slip.kind.toLowerCase()}`} onCommit={commit} />
            </div>
          )
        }
      >
        <div className="grid gap-3 sm:gap-4">
          <div className="relative">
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
          <AnimatePresence>
            {sent && tierLine && (
              <motion.p
                className="-mt-1 text-center xp-serif italic text-[15px] sm:text-[16px] px-4 leading-snug"
                style={{ color: 'var(--xp-ink)' }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                role="status"
              >
                “{tierLine}”
              </motion.p>
            )}
          </AnimatePresence>

          <div className={narrow ? 'grid gap-3' : 'grid gap-4 grid-cols-[minmax(0,1fr)_260px] items-start'}>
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
              (narrow ? (
                lamps(true)
              ) : (
                <div className="grid gap-3">
                  <div className="xp-kicker">Yang dibaca {model.recipient.name}</div>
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
                  {revisions > 0 && (
                    <div className="xp-mono text-[10px] flex items-center gap-1.5" style={{ color: 'var(--xp-ink-3)' }}>
                      <Undo2 className="h-3 w-3" /> {revisions} revisi sebelum kirim
                    </div>
                  )}
                </div>
              ))}
            {stage > 0 && !narrow && (
              <div className="grid gap-2 content-start">
                <div className="xp-kicker">{sent ? `Dibaca ${model.recipient.name}` : 'Mengirim…'}</div>
                {lampTargets.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-2 text-[12.5px]" style={{ color: r.hits[i] ? 'var(--xp-ink)' : 'var(--xp-ink-3)' }}>
                    <span className="h-2.5 w-2.5 rounded-full flex-none" style={{ background: r.hits[i] ? LAMP[i % LAMP.length] : '#3a332d', boxShadow: r.hits[i] ? `0 0 10px ${LAMP[i % LAMP.length]}` : 'none' }} />
                    {t.label}
                    {!r.hits[i] && model.follow.allowed && (
                      <span className="ml-auto xp-mono text-[9.5px] flex items-center gap-1" style={{ color: 'var(--xp-info)' }}>
                        <HelpCircle className="h-3 w-3" /> ditanya
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ModuleStage>
    </div>
  );
}

