// PLATFORM · Auto Assignment, "Mesin Bagi".
//
// The machine deals everything in half a second and then asks only about the
// two or three cards it is unsure of. One tap answers: the card flies to its
// new seat and every load bar moves with it. What it is sure about costs the
// player nothing. The last answer ends the module.
//
// A pack may word the questions itself (`asks`); without them the platform
// asks about whatever nobody holds, breaks a rule, or fills someone up.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Undo2 } from 'lucide-react';
import { ModuleStage } from '../kit/Frame';
import { glyph } from '../kit/glyphs';
import { sfx, haptic } from '../../sound';
import { normalize, deal, output, levelOf, fmt, asksOf } from './model';
import './auto-assignment.css';
import { Person as Figure } from '../../people/Person';

const COLOR = { idle: 'rgba(237,232,221,0.3)', ok: 'var(--xp-stable)', risk: 'var(--xp-caution)', over: 'var(--xp-signal)' };
// the deal runs by itself: only buzz once the viewer has touched the page
const buzz = (p) => typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive && haptic(p);

export default function AutoAssignmentSurface({ pack, mode = 'lab', onComplete, onChange }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const steps = useMemo(() => deal(m), [m]);
  const asks = useMemo(() => asksOf(m, steps), [m, steps]);
  const reduce = useReducedMotion();
  const [dealt, setDealt] = useState(() => (reduce ? steps.length : 0));
  const [answers, setAnswers] = useState([]); // [{ item, to }] in the order they were given
  const [look, setLook] = useState(null);
  const [say, setSay] = useState('');
  const ended = useRef(false);

  const ready = dealt >= steps.length;
  const ask = ready ? asks[answers.length] ?? null : null;
  const item = useCallback((id) => m.items.find((t) => t.id === id), [m]);
  const actor = useCallback((id) => m.actors.find((a) => a.id === id), [m]);

  // who holds what right now: the machine's deal with the player's answers on top
  const held = useMemo(() => {
    const h = Object.fromEntries(steps.map((s) => [s.item, s.actor ?? null]));
    answers.forEach((x) => (h[x.item] = x.to ?? null));
    return h;
  }, [steps, answers]);
  const loadOf = useCallback((id, h = held) => actor(id).base + m.items.reduce((n, t) => n + (h[t.id] === id ? t.load : 0), 0), [actor, held, m]);

  useEffect(() => {
    if (ready) return undefined;
    const t = setTimeout(() => {
      setDealt((d) => Math.min(steps.length, d + 1));
      sfx.tick();
    }, dealt ? 55 : 180);
    return () => clearTimeout(t);
  }, [dealt, ready, steps.length]);

  const out = useCallback((list) => output(m, steps, list), [m, steps]);
  useEffect(() => {
    if (ready) onChange?.(answers.length >= asks.length ? out(answers).action_data : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, answers]);

  const answer = useCallback(
    (o) => {
      if (!ask || ended.current) return;
      const next = [...answers, { item: ask.item, to: o.to ?? null, label: o.label }];
      const a = o.to ? actor(o.to) : null;
      const h = { ...held, [ask.item]: o.to ?? null };
      const lvl = a ? levelOf(m, loadOf(a.id, h) / a.capacity) : 'ok';
      setAnswers(next);
      setLook(null);
      if (lvl === 'over') sfx.thud?.();
      else sfx.drop();
      buzz(lvl === 'over' ? [14, 30, 14] : 8);
      setSay(`${item(ask.item).label}: ${o.label ?? a?.name}.`);
      if (next.length < asks.length) return;
      if (mode === 'dock') return;
      ended.current = true;
      setTimeout(() => onComplete?.(out(next)), reduce ? 300 : 1000);
    },
    [ask, answers, actor, held, m, loadOf, item, asks.length, mode, out, onComplete, reduce]
  );
  const undo = () => {
    if (ended.current || !answers.length) return;
    setAnswers((x) => x.slice(0, -1));
    sfx.tick();
  };

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName)) return;
      const o = ask?.options[Number(e.key) - 1];
      if (o) answer(o);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [ask, answer]);

  const shown = steps.slice(0, dealt);
  const away = ready ? answers.filter((x) => !x.to) : [];
  const n = m.actors.length;

  const bar = ask ? (
    <Ask
      key={ask.item}
      ask={ask}
      t={item(ask.item)}
      loose={!held[ask.item]}
      options={ask.options.map((o) => {
        const a = o.to ? actor(o.to) : null;
        const after = a ? loadOf(a.id, { ...held, [ask.item]: a.id }) : null;
        return { ...o, name: o.label ?? a?.name, after, a, lvl: a ? levelOf(m, after / a.capacity) : null };
      })}
      unit={m.cap.unit}
      onPick={answer}
      onLook={setLook}
      onUndo={answers.length ? undo : null}
      reduce={reduce}
    />
  ) : null;

  return (
    <ModuleStage title={pack?.title ?? m.title} prompt={pack?.prompt ?? m.prompt} footer={mode === 'dock' ? null : bar}>
      <div className="aa-felt" data-testid="felt">
        <div className="aa-board" style={{ '--n': n }}>
          {m.actors.map((a) => {
            const mine = m.items.filter((t) => shown.some((s) => s.item === t.id) && held[t.id] === a.id);
            const load = ready ? loadOf(a.id) : a.base + mine.reduce((x, t) => x + t.load, 0);
            const ghost = ask && look !== null && look === a.id && held[ask.item] !== a.id ? load + item(ask.item).load : null;
            const lvl = levelOf(m, (ghost ?? load) / a.capacity);
            const opt = ask?.options.find((o) => o.to === a.id);
            const Seat = opt ? 'button' : 'div';
            return (
              <Seat
                key={a.id}
                type={opt ? 'button' : undefined}
                className="aa-seat"
                data-level={lvl}
                data-open={opt ? 'true' : undefined}
                data-testid={`seat-${a.id}`}
                onClick={opt ? () => answer(opt) : undefined}
                aria-label={`${a.name}, ${a.role}. ${fmt(load)} dari ${fmt(a.capacity)} ${m.cap.unit}.`}
              >
                <span className="aa-who">
                  <span className="aa-medal h-9 w-9 overflow-hidden">
                    <Figure who={{ id: a.id, name: a.name, role: a.role }} mood={lvl === 'over' ? -0.6 : lvl === 'risk' ? -0.3 : mine.length ? 0.35 : 0.05} size={36} round />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block xp-serif text-[16px] leading-tight truncate">{a.name}</span>
                    <span className="block text-[12.5px] leading-tight truncate" style={{ color: 'var(--xp-ink-3)' }}>
                      {a.role}
                    </span>
                  </span>
                </span>
                <LoadBar m={m} a={a} load={load} ghost={ghost} lvl={lvl} />
                <span className="aa-tray">
                  {mine.map((t) => (
                    <Token key={t.id} t={t} hot={ask?.item === t.id} moved={answers.some((x) => x.item === t.id)} reduce={reduce} />
                  ))}
                </span>
              </Seat>
            );
          })}
        </div>
        {away.length > 0 && (
          <div className="aa-away">
            {away.map((x) => (
              <span key={x.item} className="flex items-center gap-2 min-w-0">
                <Token t={item(x.item)} moved reduce={reduce} />
                <span className="text-[13px]" style={{ color: 'var(--xp-ink-2)' }}>
                  {x.label}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
      {mode === 'dock' && bar && <div className="mt-4">{bar}</div>}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/** One doubt, and what each answer to it would do. */
function Ask({ ask, t, loose, options, unit, onPick, onLook, onUndo, reduce }) {
  return (
    <motion.div className="aa-ask" data-testid="aa-ask" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
      <div className="aa-ask-top">
        {loose && <Token t={t} hot reduce={reduce} />}
        <p>{ask.say}</p>
        {onUndo && (
          <button type="button" className="aa-undo" onClick={onUndo} aria-label="Urungkan jawaban terakhir" data-testid="aa-undo">
            <Undo2 className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
      <div className="aa-options" style={{ '--n': options.length }}>
        {options.map((o) => (
          <button
            key={o.to ?? o.label}
            type="button"
            className="aa-option"
            data-testid="aa-option"
            onClick={() => onPick(o)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && onLook(o.to ?? null)}
            onPointerLeave={() => onLook(null)}
          >
            {o.a && (
              <span className="aa-medal h-8 w-8 overflow-hidden">
                <Figure who={{ id: o.a.id, name: o.a.name, role: o.a.role }} mood={o.lvl === 'over' ? -0.6 : o.lvl === 'risk' ? -0.3 : 0.3} size={32} round />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <b>{o.name}</b>
              {o.note && <small>{o.note}</small>}
            </span>
            {o.a && (
              <i style={{ color: COLOR[o.lvl] }}>
                {fmt(o.after)}/{fmt(o.a.capacity)} {unit}
              </i>
            )}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

function LoadBar({ m, a, load, ghost, lvl }) {
  const scale = Math.max(a.capacity * 1.15, load, ghost ?? 0);
  const w = (x) => `${(Math.max(0, x) / scale) * 100}%`;
  return (
    <span className="block">
      <span className="aa-track block">
        <span className="aa-base" style={{ width: w(a.base) }} />
        <motion.span className="aa-fill" style={{ left: w(a.base), background: COLOR[lvl] }} initial={false} animate={{ width: w(load - a.base) }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} />
        {ghost != null && <span className="aa-ghost" style={{ left: w(load), width: w(ghost - load) }} />}
        <span className="aa-cap" style={{ left: w(a.capacity) }} />
      </span>
      <span className="block mt-1 text-[12.5px] tabular-nums" style={{ color: 'var(--xp-ink-3)' }}>
        <span style={{ color: COLOR[lvl] }}>{fmt(ghost ?? load)}</span> dari {fmt(a.capacity)} {m.cap.unit}
      </span>
    </span>
  );
}

function Token({ t, hot, moved, reduce }) {
  const G = glyph(t.glyph);
  return (
    <motion.span layoutId={reduce ? undefined : `aa-${t.id}`} layout="position" className="aa-token" data-doubt={hot || undefined} data-moved={moved || undefined} data-testid={`token-${t.id}`} transition={{ type: 'spring', stiffness: 380, damping: 30 }}>
      <G className="h-[15px] w-[15px] flex-none" strokeWidth={1.8} aria-hidden />
      <span className="aa-label">{t.label}</span>
    </motion.span>
  );
}
