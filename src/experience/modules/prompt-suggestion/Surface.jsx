// PLATFORM · Prompt Suggestion Popup — "Bisikan Tepi".
// A contextual assist demonstrated on a host interaction (a branch decision or a
// Text Input slip). The platform watches the host for the pack's trigger
// (hesitation, missing evidence …), then pins ONE small cream note to the target
// by a thread. The user drags it onto the target (accept), flings it away
// (reject), folds it into a tab (defer) or flips it (inspect). Accepting only
// converts the suggestion into the user's own move; the user still commits.
//
// Props: { pack, mode, onComplete(output), onReplay, onChange?(partial output) }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Check, X, RotateCcw, MessageSquareDashed } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, applyEffect, outputOf, fmtDelta, isBetter, TRIGGERS, EVIDENCE } from './model';
import { Crossroads } from './Crossroads';
import { Whisper, exitOf } from './Whisper';
import { Slip } from '../text-input/Slip';
import { normalize as normalizeText, readText, wordsOf } from '../text-input/read';
import '../text-input/text-input.css';
import './prompt-suggestion.css';
import { kOf } from '../kit/fit';
import { voice } from '../../voice/engine';
import { useSayOnShow } from '../../voice/useVoice';

function useNarrow(ref, at = 640) {
  const [n, setN] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setN(e.contentRect.width < at));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, at]);
  return n;
}

const fmtVal = (m, v) => `${v}${m.unit === '%' ? '%' : ''}`;
const ASSIST = {
  watching: { text: 'ajudan mengamati', tone: 'var(--xp-ink-3)' },
  open: { text: 'ajudan berbisik', tone: 'var(--xp-info)' },
  accepted: { text: 'bisikan dipakai', tone: 'var(--xp-stable)' },
  deferred: { text: 'bisikan disimpan', tone: 'var(--xp-caution)' },
  rejected: { text: 'ajudan diam', tone: 'var(--xp-ink-3)' },
};

/* ── decision option card ───────────────────────────────────────────── */
function OptionCard({ o, base, model, on, isTarget, ghost, status, sug, onPick, onHover, onUndo, onReopen, locked, setRef }) {
  const show = ghost ? applyEffect(base, sug?.effect) : o;
  return (
    <div ref={setRef} className="ps-opt-wrap" data-target={isTarget || undefined}>
      <button
        type="button"
        className="ps-opt xp-paper"
        data-on={on || undefined}
        data-ghost={ghost || undefined}
        aria-pressed={on}
        disabled={locked}
        onClick={() => onPick(o.id)}
        onMouseEnter={() => onHover(o.id)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onHover(o.id)}
        onBlur={() => onHover(null)}
      >
        <span className="ps-opt-head">
          <span className="ps-radio" aria-hidden>
            {on && <motion.span layoutId="ps-radio-dot" className="ps-radio-dot" />}
          </span>
          <span className="min-w-0 text-left">
            <span className="block font-semibold text-[14.5px] leading-tight">{o.label}</span>
            {o.sub && <span className="block text-[12px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink-2)' }}>{o.sub}</span>}
          </span>
        </span>
        <span className="ps-opt-stats">
          {model.metrics.map((m) => {
            const v0 = base.values[m.id];
            const v = show.values[m.id];
            const changed = v0 != null && v !== v0;
            return (
              <span key={m.id} className="ps-stat">
                <span className="ps-stat-k">{m.label}</span>
                <span className="ps-stat-v">
                  {changed && <s style={{ color: 'var(--xp-paper-ink-3)' }}>{fmtVal(m, v0)}</s>}
                  <motion.b key={`${v}`} initial={changed ? { scale: 1.3 } : false} animate={{ scale: 1 }} style={{ color: changed ? (isBetter(m, v - v0) ? '#0f7a4d' : '#b8432a') : undefined }}>
                    {v != null ? fmtVal(m, v) : '—'}
                  </motion.b>
                  {m.unit && m.unit !== '%' && <span className="ps-unit">{m.unit}</span>}
                </span>
              </span>
            );
          })}
          <span className="ps-ev" data-ev={show.evidence}>
            {EVIDENCE[show.evidence].label}
          </span>
        </span>
      </button>
      {isTarget && <span className="ps-socket" data-ps-socket aria-hidden />}
      {isTarget && status === 'accepted' && sug && (
        <motion.div className="ps-own" initial={{ scale: 0.6, opacity: 0, y: -6 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}>
          <Check size={12} />
          <span className="min-w-0 truncate">
            <span className="ps-own-k">Langkahmu</span> {sug.suggestion}
          </span>
          {!locked && (
            <button type="button" className="ps-own-x" aria-label="Batalkan langkah dari bisikan" onClick={onUndo}>
              <X size={12} />
            </button>
          )}
        </motion.div>
      )}
      {isTarget && status === 'deferred' && !locked && (
        <motion.button type="button" className="ps-tab" onClick={onReopen} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} aria-label="Buka bisikan yang disimpan">
          <MessageSquareDashed size={12} /> 1 bisikan disimpan
        </motion.button>
      )}
    </div>
  );
}

/* ── the thread from target socket to the whisper pin ───────────────── */
function Thread({ host, live }) {
  const path = useRef(null);
  const dot = useRef(null);
  useEffect(() => {
    if (!live) return;
    let raf = 0;
    const step = () => {
      const box = host.current;
      const a = box?.querySelector('[data-ps-socket]');
      const b = box?.querySelector('.ps-pin');
      if (box && a && b && path.current) {
        const R = box.getBoundingClientRect();
        const A = a.getBoundingClientRect();
        const B = b.getBoundingClientRect();
        const k = kOf(box); // screen → layout px when the stage is zoomed to fit
        const ax = (A.left + A.width / 2 - R.left) / k;
        const ay = (A.top + A.height / 2 - R.top) / k;
        const bx = (B.left + B.width / 2 - R.left) / k;
        const by = (B.top + B.height / 2 - R.top) / k;
        const dy = Math.max(40, Math.abs(by - ay) * 0.5);
        path.current.setAttribute('d', `M${ax},${ay} C${ax},${ay + dy} ${bx},${by - dy} ${bx},${by}`);
        dot.current?.setAttribute('cx', ax);
        dot.current?.setAttribute('cy', ay);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [host, live]);
  if (!live) return null;
  return (
    <svg className="ps-thread" aria-hidden>
      <path ref={path} d="" fill="none" stroke="rgba(236,230,216,0.55)" strokeWidth="1.6" strokeDasharray="2 4" strokeLinecap="round" />
      <circle ref={dot} r="4" fill="#ece6d8" stroke="rgba(10,10,9,0.6)" />
    </svg>
  );
}

export default function PromptSuggestionSurface({ pack, mode = 'lab', onComplete, onReplay, onChange }) {
  const model = useMemo(() => normalize(pack), [pack]);
  const textModel = useMemo(() => (model.kind === 'text' ? normalizeText(model.textHost) : null), [model]);
  const root = useRef(null);
  const host = useRef(null);
  const pin = useRef(null);
  const ta = useRef(null);
  const cardRefs = useRef({});
  const narrow = useNarrow(root);
  const reduced = useReducedMotion();
  const t0 = useRef(performance.now());
  const at = () => Math.round(performance.now() - t0.current);

  const [status, setStatus] = useState('watching'); // watching · open · accepted · deferred · rejected
  const [shownAt, setShownAt] = useState(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [inspected, setInspected] = useState(false);
  const [acceptedId, setAcceptedId] = useState(null);
  const [trail, setTrail] = useState([]);
  const [exitHow, setExitHow] = useState({ how: null });
  const [choice, setChoice] = useState(null);
  const [hover, setHover] = useState(null);
  const [over, setOver] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [text, setText] = useState('');
  const [inserted, setInserted] = useState('');
  const [phase, setPhase] = useState(0); // 0 deciding · 1 moving · 2 done
  const [cardLeft, setCardLeft] = useState(0);
  const final = useRef(null);
  const done = useRef(false);
  const lastText = useRef('');
  const deleting = useRef(false);
  const rewrites = useRef(0);
  const switches = useRef(0);
  const statusRef = useRef(status);
  statusRef.current = status;

  const sug = model.suggestions[index];
  const acceptedSug = model.suggestions.find((s) => s.id === acceptedId) ?? null;
  const trig = TRIGGERS[model.trigger_context];
  const target = model.options.find((o) => o.id === model.target.id);
  const targetLabel = model.kind === 'text' ? model.target.label.toLowerCase() : model.target.label;
  const r = useMemo(() => (textModel ? readText(text, textModel) : null), [text, textModel]);

  const options = useMemo(() => model.options.map((o) => (o.id === model.target.id && status === 'accepted' && acceptedSug ? applyEffect(o, acceptedSug.effect) : o)), [model, status, acceptedSug]);

  const log = useCallback(
    (response, s) => {
      setTrail((t) => {
        const next = [...t, { suggestion_id: s?.id ?? null, response, at_ms: at() }];
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // publish partial output on every response (an arena host may listen)
  useEffect(() => {
    if (!trail.length || done.current) return;
    onChange?.({ ...outputOf(model, { status, active: acceptedId ?? sug?.id, inspected, trail, shownAt, startedAt: t0.current, choice, text, confirmed: false }), partial: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trail]);

  // the host slip opens with its ask, in the recipient's voice, after the scene title
  // (voice plan: host.prompt, character, P2)
  useSayOnShow(model.kind === 'text' ? textModel?.prompt : '', { by: 'character', who: model.textHost?.recipient, pri: 2, delay: 450 });

  // the note whispers its suggestion as it pins to the target, once per trigger
  // (voice plan: suggestions[].suggestion, whisper, P2); rationale and cost stay text
  useEffect(() => {
    const s = shownAt != null ? model.suggestions[index] : null;
    if (s?.suggestion) voice.say(s.suggestion, { by: 'whisper', pri: 2, delay: 260 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownAt]);

  /* ── triggers: when may the whisper appear? ─────────────────────── */
  const open = useCallback(
    (why) => {
      if (statusRef.current !== 'watching' || done.current || !model.suggestions.length) return;
      setStatus('open');
      setShownAt(performance.now());
      setTrail((t) => [...t, { suggestion_id: null, response: 'shown', reason: why, at_ms: at() }]);
      sfx.tick();
      haptic(4);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model]
  );

  const idleTimer = useRef(0);
  const poke = useCallback(() => {
    clearTimeout(idleTimer.current);
    if (!model.trigger.on.includes('idle') || statusRef.current !== 'watching' || done.current) return;
    // a blank, untouched slip is not hesitation yet: wait twice as long
    const cold = model.kind === 'text' && !lastText.current && document.activeElement !== ta.current;
    idleTimer.current = setTimeout(() => {
      if (model.kind === 'text') {
        const rr = readText(lastText.current, textModel);
        if (rr.ready) return;
      }
      open('idle');
    }, model.trigger.idle_ms * (cold ? 2 : 1));
  }, [model, textModel, open]);

  useEffect(() => {
    poke();
    return () => clearTimeout(idleTimer.current);
  }, [poke]);

  // select_target: leaning on the branch the trigger is about
  useEffect(() => {
    if (model.kind !== 'decision' || !choice) return;
    if (model.trigger.on.includes('select_target') && choice === model.target.id && status === 'watching') {
      const id = setTimeout(() => open('select_target'), model.trigger.delay_ms);
      return () => clearTimeout(id);
    }
  }, [choice, model, status, open]);

  // Esc folds an open whisper away (defer), never steals focus otherwise
  useEffect(() => {
    if (status !== 'open') return;
    const k = (e) => e.key === 'Escape' && respond('deferred', sug);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, sug]);

  // align the whisper under its target (desktop), full width on phones
  useEffect(() => {
    if (status !== 'open') return;
    const measure = () => {
      const box = host.current;
      const tgt = model.kind === 'decision' ? cardRefs.current[model.target.id] : box?.querySelector('[data-ps-socket]');
      if (!box || !tgt) return;
      const R = box.getBoundingClientRect();
      const T = tgt.getBoundingClientRect();
      const k = kOf(box);
      const RW = R.width / k;
      const w = Math.min(430, RW);
      const want = (T.left + T.width / 2 - R.left) / k - w / 2;
      setCardLeft(Math.max(0, Math.min(RW - w, want)));
    };
    measure();
    const id = setTimeout(() => {
      root.current?.querySelector('.ps-whisper-slot')?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }, 260);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(id);
      window.removeEventListener('resize', measure);
    };
  }, [status, model, narrow, reduced]);

  /* ── responses ──────────────────────────────────────────────────── */
  const respond = (how, s, dir = 1) => {
    if (statusRef.current !== 'open') return;
    setExitHow({ how, dir });
    setFlipped(false);
    setOver(false);
    log(how, s);
    if (how === 'accepted') {
      setAcceptedId(s.id);
      setStatus('accepted');
      sfx.stamp();
      haptic([10, 30, 14]);
      if (model.kind === 'decision') setChoice(model.target.id);
      else if (s.effect?.insert) insertPhrase(s.effect.insert);
    } else if (how === 'rejected') {
      setStatus('rejected');
      sfx.swipe();
      haptic(8);
    } else {
      setStatus('deferred');
      sfx.drop();
    }
  };

  const undo = () => {
    if (phase) return;
    log('undone', acceptedSug);
    if (model.kind === 'text' && inserted && text.includes(inserted)) {
      const next = text.replace(inserted, '').replace(/^\s+/, '');
      setText(next);
      lastText.current = next;
    }
    setInserted('');
    setAcceptedId(null);
    setExitHow({ how: null });
    setStatus('deferred');
    sfx.down();
  };

  const reopen = () => {
    if (phase) return;
    setExitHow({ how: null });
    setStatus('open');
    sfx.lift();
  };

  const insertPhrase = (phrase) => {
    const value = lastText.current;
    const sep = value && !/\s$/.test(value) ? (/[.!?:,;]$/.test(value.trim()) ? ' ' : '. ') : '';
    const next = value ? `${value}${sep}${phrase}` : phrase;
    setText(next);
    lastText.current = next;
    setInserted(phrase);
    requestAnimationFrame(() => {
      const el = ta.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      el.setSelectionRange(next.length, next.length);
    });
  };

  // drag-over detection: is the pointer above the target?
  const dragOver = (pt) => {
    const el = model.kind === 'decision' ? cardRefs.current[model.target.id] : host.current?.querySelector('.ps-text-target');
    if (!el) return;
    const R = el.getBoundingClientRect();
    const x = pt.x - window.scrollX;
    const y = pt.y - window.scrollY;
    const inside = x >= R.left - 12 && x <= R.right + 12 && y >= R.top - 12 && y <= R.bottom + 12;
    if (inside !== over) {
      setOver(inside);
      if (inside) {
        sfx.tick();
        haptic(4);
      }
    }
  };

  /* ── host interactions ──────────────────────────────────────────── */
  const pick = (id) => {
    if (phase) return;
    if (id !== choice) {
      if (choice) switches.current += 1;
      setChoice(id);
      sfx.tick();
      haptic(4);
      if (model.trigger.on.includes('switch') && switches.current >= model.trigger.switches) open('switch');
    }
    poke();
  };

  const write = (v) => {
    if (phase) return;
    const prev = lastText.current;
    const del = v.length < prev.length;
    if (del && !deleting.current && wordsOf(prev).length >= 2) {
      rewrites.current += 1;
      if (model.trigger.on.includes('rewrite') && rewrites.current >= model.trigger.rewrites) setTimeout(() => open('rewrite'), model.trigger.delay_ms);
    }
    deleting.current = del;
    lastText.current = v;
    setText(v);
    poke();
  };

  /* ── commit ─────────────────────────────────────────────────────── */
  const ready = model.kind === 'decision' ? !!choice && phase === 0 : !!r?.ready && phase === 0;
  const ownRatio = useMemo(() => {
    const total = wordsOf(text).length;
    if (!total) return 1;
    const ins = inserted && text.includes(inserted) ? wordsOf(inserted).length : 0;
    return Math.max(0, (total - ins) / total);
  }, [text, inserted]);

  const commit = () => {
    if (done.current || !ready) return;
    done.current = true;
    clearTimeout(idleTimer.current);
    const st = statusRef.current;
    const out = outputOf(model, { status: st, active: acceptedId ?? sug?.id, inspected, trail, shownAt, startedAt: t0.current, choice, text, confirmed: true });
    if (model.kind === 'text') out.action_data.host.own_words_ratio = Math.round(ownRatio * 100) / 100;
    final.current = out;
    sfx.commit();
    haptic([14, 40, 24]);
    if (st === 'open') setExitHow({ how: null });
    if (model.kind === 'decision') {
      setPhase(1);
    } else {
      setPhase(2);
      ta.current?.blur();
      setTimeout(() => onComplete?.(final.current), reduced ? 500 : 1100);
    }
  };

  const arrived = useCallback(() => {
    setPhase(2);
    sfx.lights();
    setTimeout(() => onComplete?.(final.current), reduced ? 400 : 900);
  }, [onComplete, reduced]);

  /* ── pieces ─────────────────────────────────────────────────────── */
  const preview = sug && (
    <div className="ps-preview" aria-label="Pratinjau bila dipakai">
      <span className="ps-preview-k">bila dipakai</span>
      {model.kind === 'decision' && target ? (
        <span className="flex flex-wrap gap-x-3 gap-y-0.5">
          {model.metrics.map((m) => {
            const d = sug.effect?.values?.[m.id];
            if (!d) return null;
            const v0 = target.values[m.id] ?? 0;
            return (
              <span key={m.id}>
                {m.label} {fmtVal(m, v0)} → <b style={{ color: isBetter(m, d) ? '#0f7a4d' : '#b8432a' }}>{fmtVal(m, Math.max(0, v0 + d))}</b>
                {m.unit !== '%' && ` ${m.unit}`} <span style={{ color: 'var(--xp-paper-ink-3)' }}>({fmtDelta(m, d)})</span>
              </span>
            );
          })}
          {sug.effect?.evidence && sug.effect.evidence !== target.evidence && <span>bukti: {EVIDENCE[sug.effect.evidence].label}</span>}
        </span>
      ) : (
        <span className="italic">“{sug.effect?.insert ?? sug.suggestion}…” — sisanya kamu tulis</span>
      )}
    </div>
  );

  const whisper = (
    <div className="ps-whisper-slot" style={{ minHeight: status === 'open' ? undefined : 0 }}>
      <AnimatePresence custom={exitHow} initial={false}>
        {status === 'open' && phase === 0 && sug && (
          <motion.div
            key="w"
            custom={exitHow}
            variants={{ exit: exitOf }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -26, scale: 0.7, rotate: -4 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: -0.8, transition: reduced ? { duration: 0.15 } : { type: 'spring', stiffness: 300, damping: 20 } }}
            exit="exit"
            className="ps-whisper-pos"
            style={{ marginLeft: narrow ? 0 : cardLeft }}
          >
            <Whisper
              ref={pin}
              items={model.suggestions}
              index={index}
              onIndex={(i) => {
                setIndex(i);
                sfx.tick();
              }}
              trigger={{ ...trig, label: trig.label }}
              targetLabel={targetLabel}
              preview={preview}
              onAccept={(s) => respond('accepted', s)}
              onReject={(s, dir) => respond('rejected', s, dir)}
              onDefer={(s) => respond('deferred', s)}
              onInspect={(s) => {
                setInspected(true);
                log('inspected', s);
                sfx.tick();
              }}
              overTarget={over}
              onDragOver={dragOver}
              onDragState={setDragging}
              reduced={reduced}
              narrow={narrow}
              flipped={flipped}
              onFlip={setFlipped}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {status === 'rejected' && phase === 0 && (
          <motion.p key="rj" className="ps-note xp-mono" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ marginLeft: narrow ? 0 : cardLeft }}>
            Bisikan dibuang · tidak diulang kecuali situasinya berubah.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );

  /* decision host */
  const decision = model.kind === 'decision' && (
    <div className="grid gap-3">
      <div className="ps-board-wrap">
        <Crossroads
          model={model}
          options={options}
          choice={choice}
          hover={hover}
          targetId={model.target.id}
          ghost={status === 'open' ? model.target.id : null}
          accepted={status === 'accepted' ? model.target.id : null}
          whisper={status}
          traveling={phase >= 1}
          onArrive={arrived}
          onPick={pick}
          narrow={narrow}
          reduced={reduced}
        />
      </div>
      <div className={narrow ? 'grid gap-2' : 'ps-opts'} style={narrow ? undefined : { gridTemplateColumns: `repeat(${model.options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label="Cabang keputusan">
        {options.map((o) => {
          const base = model.options.find((b) => b.id === o.id);
          const isT = o.id === model.target.id;
          return (
            <OptionCard
              key={o.id}
              o={o}
              base={base}
              model={model}
              on={choice === o.id}
              isTarget={isT}
              ghost={isT && status === 'open' && (over || dragging)}
              status={status}
              sug={isT ? (status === 'accepted' ? acceptedSug : sug) : null}
              onPick={pick}
              onHover={setHover}
              onUndo={undo}
              onReopen={reopen}
              locked={phase > 0}
              setRef={(el) => (cardRefs.current[o.id] = el)}
            />
          );
        })}
      </div>
    </div>
  );

  /* text host (a Kawat slip from the Text Input family) */
  const marks = useMemo(() => {
    if (!r) return [];
    const k = inserted ? text.indexOf(inserted) : -1;
    if (k < 0) return r.marks;
    const m = { a: k, b: k + inserted.trimEnd().length, i: 4 };
    return [...r.marks.filter((x) => x.b <= m.a || x.a >= m.b), m].sort((x, y) => x.a - y.a);
  }, [r, text, inserted]);

  const textHost = model.kind === 'text' && textModel && (
    <div className="grid gap-2">
      <div className="ps-text-target relative" data-over={(status === 'open' && over) || undefined}>
        <Slip
          ref={ta}
          kind={textModel.slip.kind}
          number={textModel.slip.number}
          to={textModel.recipient.name}
          from={textModel.slip.from}
          ask={textModel.prompt}
          type={r.type}
          auto
          expected={textModel.expected}
          value={text}
          onChange={write}
          placeholder={textModel.placeholder}
          maxChars={textModel.maxChars}
          marks={marks}
          sealed={phase > 0}
          compact={narrow}
          minRows={3}
          ariaLabel={textModel.prompt || 'Tulisanmu'}
          footer={
            <div className="flex items-center gap-3 xp-mono text-[10.5px]" style={{ color: 'var(--xp-paper-ink-2)' }}>
              <span>{r.depth.words} kata</span>
              {textModel.targets.map((t, i) => (
                <span key={t.id} style={{ color: r.hits[i] ? '#0f7a4d' : 'var(--xp-paper-ink-3)' }}>
                  {r.hits[i] ? '●' : '○'} {t.label.toLowerCase()}
                </span>
              ))}
              <span className="ml-auto" style={{ color: r.ready ? '#0f7a4d' : '#9a6200' }}>
                {r.ready ? '✓ siap dikirim' : r.block?.text}
              </span>
            </div>
          }
        />
        <span className="ps-socket ps-socket-slip" data-ps-socket aria-hidden />
      </div>
      <div className="flex flex-wrap items-center gap-2 min-h-[30px]">
        {status === 'accepted' && acceptedSug && (
          <motion.div className="ps-own ps-own-inline" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <Check size={12} />
            <span>
              <span className="ps-own-k">Pembuka dari bisikan</span> sisanya kalimatmu · {Math.round(ownRatio * 100)}% milikmu
            </span>
            {phase === 0 && (
              <button type="button" className="ps-own-x" aria-label="Hapus pembuka dari bisikan" onClick={undo}>
                <X size={12} />
              </button>
            )}
          </motion.div>
        )}
        {status === 'deferred' && phase === 0 && (
          <button type="button" className="ps-tab ps-tab-inline" onClick={reopen}>
            <MessageSquareDashed size={12} /> 1 bisikan disimpan · buka
          </button>
        )}
      </div>
    </div>
  );

  /* forecast + footer */
  const chosen = options.find((o) => o.id === choice);
  const forecast =
    model.kind === 'decision'
      ? chosen
        ? `Bila diputuskan: ${chosen.label} · ${model.metrics.map((m) => `${m.label.toLowerCase()} ${fmtVal(m, chosen.values[m.id] ?? '—')}${m.unit !== '%' ? ` ${m.unit}` : ''}`).join(' · ')}${status === 'accepted' && choice === model.target.id ? ` · dengan langkahmu: ${acceptedSug?.suggestion.toLowerCase()}` : ''}`
        : 'Pilih satu cabang — bisikan hanya muncul bila situasinya memintanya.'
      : r?.depth.words
        ? `Bila dikirim: ${textModel.recipient.name} menerima pertanyaanmu · ${r.depth.words} kata · ${Math.round(ownRatio * 100)}% kalimatmu sendiri`
        : 'Tulis dengan kalimatmu sendiri — bisikan hanya muncul bila kamu tertahan.';

  const verdict =
    phase === 2 &&
    (model.kind === 'decision'
      ? `${chosen?.label} dipilih${status === 'accepted' && choice === model.target.id ? ` dengan langkahmu: ${acceptedSug?.suggestion.toLowerCase()}` : ''}. ${model.metrics.map((m) => `${m.label} ${fmtVal(m, chosen?.values[m.id] ?? '—')}${m.unit !== '%' ? ` ${m.unit}` : ''}`).join(' · ')}.`
      : `Terkirim ke ${textModel.recipient.name} · ${Math.round(ownRatio * 100)}% kalimatmu sendiri.`);

  const footer =
    phase === 2 ? (
      <div className="flex items-center justify-center gap-3 flex-wrap">
        <span className="xp-mono text-[11px]" style={{ color: 'var(--xp-stable)' }}>
          <Check size={13} className="inline -mt-0.5 mr-1" />
          {model.kind === 'decision' ? 'Diputuskan olehmu' : 'Terkirim olehmu'} · bisikan: {labelOf(final.current?.action_data.user_response)}
        </span>
        {onReplay && (
          <button type="button" className="xp-btn" onClick={onReplay}>
            <RotateCcw size={14} /> Ulangi
          </button>
        )}
      </div>
    ) : (
      <div className="grid gap-2">
        <p className="text-center xp-mono text-[10.5px] leading-relaxed max-w-[640px] mx-auto" style={{ color: 'var(--xp-ink-3)' }}>
          {forecast}
        </p>
        <CommitBar ready={ready} hint={model.kind === 'decision' ? 'Pilih satu cabang dulu' : r?.block?.text ?? 'Tulis dulu'} label={model.commitLabel} onCommit={commit} />
      </div>
    );

  const A = ASSIST[status];
  const meta = (
    <span className="ps-assist xp-mono" style={{ color: A.tone }} aria-live="polite">
      <span className={`ps-assist-dot ${status === 'open' ? 'xp-breathe' : ''}`} style={{ background: A.tone }} /> {A.text}
    </span>
  );

  const aside = !narrow && (
    <div className="ps-rules">
      <div className="xp-kicker">Aturan bisikan</div>
      <ul>
        <li>
          Muncul hanya bila <b>{trig.label}</b> di <b>{model.target.label}</b>.
        </li>
        <li>Satu bisikan, menempel di sasaran — bukan panel samping.</li>
        <li>Dibuang = tidak diulang, kecuali situasi berubah.</li>
        <li>Dipakai = jadi langkahmu; kamu tetap yang memutuskan.</li>
      </ul>
      <div className="xp-kicker mt-4">Gestur</div>
      <ul className="ps-legend">
        <li>
          <b>Seret ke sasaran</b> pakai
        </li>
        <li>
          <b>Lempar ke samping</b> buang
        </li>
        <li>
          <b>Nanti / Esc</b> simpan jadi tab
        </li>
        <li>
          <b>Kenapa?</b> balik kartu
        </li>
      </ul>
    </div>
  );

  return (
    <div ref={root} className="h-full" onPointerDown={poke} onKeyDown={poke}>
      <ModuleStage chip={phase === 2 ? 'Diputuskan' : 'Putuskan'} chipTone={phase === 2 ? 'good' : 'signal'} kicker={model.kicker} title={model.title} prompt={model.prompt} meta={meta} aside={aside} footer={footer}>
        <div ref={host} className="ps-host relative">
          {decision}
          {textHost}
          {whisper}
          <Thread host={host} live={status === 'open' && phase === 0} />
          <AnimatePresence>
            {verdict && (
              <motion.p key="v" className="xp-serif text-center text-[16px] mt-3 italic" style={{ color: 'var(--xp-ink-2)' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                “{verdict}”
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </ModuleStage>
    </div>
  );
}

function labelOf(r) {
  return { accepted: 'dipakai', rejected: 'dibuang', deferred: 'disimpan', inspected: 'diperiksa', ignored: 'diabaikan', not_shown: 'tidak muncul' }[r] ?? r;
}
