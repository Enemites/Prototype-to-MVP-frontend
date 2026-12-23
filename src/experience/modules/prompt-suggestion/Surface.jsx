// PLATFORM · Prompt Suggestion Popup, "Bisikan Tepi".
//
// The player picks a road. If that road has something nobody has checked, a
// small note slides in above the button with one doubt and one or two ways to
// settle it. A tap on one changes the road at once (its numbers, its fog); a
// second tap takes it back. The note never blocks: the button works either way.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import { normalize, applyEffect, outputOf, isBetter } from './model';
import { Crossroads } from './Crossroads';
import './prompt-suggestion.css';

function useNarrow(ref, at = 640) {
  const [n, setN] = useState(() => typeof window !== 'undefined' && window.innerWidth < at);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setN(e.contentRect.width < at));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, at]);
  return n;
}

const num = (v) => (Number.isFinite(v) ? v.toLocaleString('id-ID') : v ?? '');
const fmtVal = (m, v) => `${num(v)}${m.unit === '%' ? '%' : m.unit ? ` ${m.unit}` : ''}`;

export default function PromptSuggestionSurface({ pack, mode = 'lab', onComplete, onChange }) {
  const model = useMemo(() => normalize(pack), [pack]);
  const root = useRef(null);
  const narrow = useNarrow(root);
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState(null);
  const [hover, setHover] = useState(null);
  const [used, setUsed] = useState({}); // option id → suggestion id
  const [going, setGoing] = useState(false);
  const heard = useRef(new Set());

  const options = useMemo(
    () => model.options.map((o) => applyEffect(o, model.suggestions.find((s) => s.id === used[o.id])?.effect)),
    [model, used]
  );
  const offers = useMemo(() => model.suggestions.filter((s) => s.for === choice), [model, choice]);
  const chosen = options.find((o) => o.id === choice);
  const doubt = offers.length ? model.doubts[choice] : null;

  const out = useCallback(
    (confirmed) => outputOf(model, { choice, suggestion: used[choice] ?? null, offered: offers.map((s) => s.id), confirmed }),
    [model, choice, used, offers]
  );
  useEffect(() => {
    onChange?.(choice ? out(false).action_data : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice, used]);

  // the note takes room on a phone: keep the picked road in sight above it
  useEffect(() => {
    if (!choice) return undefined;
    const t = setTimeout(() => root.current?.querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }), 60);
    return () => clearTimeout(t);
  }, [choice, reduced]);

  const pick = (id) => {
    if (going || id === choice) return;
    setChoice(id);
    sfx.tick();
    haptic(4);
    const d = model.doubts[id];
    if (d && !heard.current.has(id)) {
      heard.current.add(id);
      voice.say(d, { by: 'whisper', pri: 2, delay: 260 });
    }
  };
  const take = (s) => {
    if (going) return;
    const off = used[choice] === s.id;
    setUsed((u) => ({ ...u, [choice]: off ? null : s.id }));
    if (off) sfx.down();
    else sfx.up();
    haptic(8);
  };
  const commit = () => {
    if (!choice || going) return;
    sfx.commit();
    haptic([14, 40, 24]);
    setGoing(true);
  };
  const arrived = useCallback(() => {
    sfx.lights();
    setTimeout(() => onComplete?.(out(true)), reduced ? 300 : 500);
  }, [onComplete, out, reduced]);

  const note = (
    <AnimatePresence initial={false} mode="popLayout">
      {doubt && !going && (
        <motion.div key={choice} className="ps-note-card xp-paper" data-testid="ps-note" initial={reduced ? false : { opacity: 0, y: 22, rotate: -1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ type: 'spring', stiffness: 340, damping: 26 }}>
          <span className="ps-pin" aria-hidden />
          <p>{doubt}</p>
          <div style={{ '--n': offers.length }}>
            {offers.map((s) => {
              const on = used[choice] === s.id;
              return (
                <button key={s.id} type="button" className="ps-offer" aria-pressed={on} data-testid="ps-offer" onClick={() => take(s)}>
                  <span className="ps-box" aria-hidden>
                    {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <b>{s.suggestion}</b>
                    <small>
                      {model.metrics.map((m, i) => {
                        const base = model.options.find((o) => o.id === choice);
                        return `${i ? ', ' : ''}${i ? m.label.toLowerCase() : m.label} ${fmtVal(m, applyEffect(base, s.effect).values[m.id])}`;
                      })}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const body = (
    <>
      <Crossroads model={model} options={options} choice={choice} hover={hover} accepted={used[choice] ? choice : null} traveling={going} onArrive={arrived} onPick={pick} narrow={narrow} reduced={reduced} />
      <div className="ps-opts" style={{ '--n': model.options.length }} role="radiogroup" aria-label="Jalan yang bisa dipilih">
        {options.map((o) => {
          const base = model.options.find((b) => b.id === o.id);
          return (
            <button key={o.id} type="button" role="radio" aria-checked={choice === o.id} className="ps-opt xp-paper" data-testid={`ps-opt-${o.id}`} disabled={going} onClick={() => pick(o.id)} onMouseEnter={() => setHover(o.id)} onMouseLeave={() => setHover(null)}>
              <span className="ps-opt-name">
                <b>{o.label}</b>
                {o.sub && <small>{o.sub}</small>}
              </span>
              <span className="ps-opt-stats">
                {model.metrics.map((m) => {
                  const v = o.values[m.id];
                  const d = v - base.values[m.id];
                  return (
                    <span key={m.id}>
                      <small>{m.label}</small>
                      <motion.b key={v} initial={d && !reduced ? { scale: 1.35 } : false} animate={{ scale: 1 }} style={{ color: d ? (isBetter(m, d) ? '#0f7a4d' : '#b8432a') : undefined }}>
                        {fmtVal(m, v)}
                      </motion.b>
                    </span>
                  );
                })}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );

  if (mode === 'dock')
    return (
      <div ref={root} className="w-full">
        {body}
        <div className="mt-3">{note}</div>
      </div>
    );
  return (
    <div ref={root} className="h-full">
      <ModuleStage
        title={model.title}
        prompt={model.prompt}
        footer={
          going ? null : (
            <div className="ps-foot">
              {note}
              <CommitBar ready={!!choice} hint="Pilih satu jalan" label={chosen && (model.commitLabel ? `${model.commitLabel}${chosen.label.charAt(0).toLowerCase()}${chosen.label.slice(1)}` : chosen.label)} onCommit={commit} />
            </div>
          )
        }
      >
        {body}
      </ModuleStage>
    </div>
  );
}
