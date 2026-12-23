import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { moduleId, moduleType, payloadOf } from '../model';
import { CardHand } from './CardHand';
import { SwipeDeck } from './SwipeDeck';
import { SplitBar } from './SplitBar';
import { CrewBoard } from './CrewBoard';
import { Statement } from './Statement';
import { Reckoning } from './Reckoning';
import { FlowSketch } from './FlowSketch';
import { HoldToCommit } from './HoldToCommit';
import { PriceGuess } from './PriceGuess';

export const decisionRegistry = {
  selection: CardHand,
  swipe: SwipeDeck,
  adjustable_bar: SplitBar,
  drag_and_drop: CrewBoard,
  text_input: Statement,
  flow_input: FlowSketch,
  account_statement: Reckoning,
};

const clean = (o) => {
  if (!o) return o;
  const { partial, remaining, left, ...rest } = o;
  return rest;
};

/** What the button is waiting for, in the words of this decision. */
function hintFor(m, out) {
  const p = payloadOf(m);
  switch (moduleType(m)) {
    case 'selection':
      return 'Pilih satu dulu';
    case 'swipe':
      if (p.slots) return `${p.actions?.find((a) => a.id === p.slots.action)?.label ?? p.slots.label} ${p.slots.max - (out?.processed_items ?? []).filter((x) => x.action === p.slots.action).length} lagi`;
      return `${out?.left ?? p.items?.length ?? ''} kartu lagi`;
    case 'adjustable_bar':
      return 'Geser pembatasnya';
    case 'drag_and_drop':
      return `Tempatkan ${p.items?.length ?? ''} orang`;
    case 'text_input':
      return 'Tulis jawabanmu dulu';
    case 'account_statement':
      return 'Pilih satu keputusanmu';
    default:
      return 'Lengkapi keputusan ini';
  }
}

/** The commit button says what it commits to. */
function actFor(m, out) {
  const p = payloadOf(m);
  if (moduleType(m) === 'selection' && out?.selected_option_ids?.length === 1) return `Putuskan: ${p.options.find((o) => (o.action_id ?? o.id) === out.selected_option_ids[0])?.label}`;
  if (moduleType(m) === 'account_statement') return 'Ini yang paling mahal';
  if (moduleType(m) === 'text_input') return 'Kirim jawaban';
  return 'Putuskan';
}

/**
 * The decision dock: whatever input modules a screen carries, over one commit
 * bar that never leaves the thumb. `guessFor(output)` names the vitals that
 * can be guessed as the price; without it (a live server) the bar is a plain
 * commit.
 */
export function Dock({ modules, vitals, people = [], children, guessFor, fallback, first, hotkeys = true, onPreview, onDraft, onCommit, onTouch }) {
  const [outputs, setOutputs] = useState({});
  const committed = useRef(false);
  const outputsRef = useRef({});
  const bar = useRef(null);
  const [skipGuess, setSkipGuess] = useState(false);

  const required = modules.filter((m) => !m.locked && m.required !== false);
  const ready = required.length > 0 && required.every((m) => outputs[moduleId(m)] && !outputs[moduleId(m)].partial);
  const waiting = required.find((m) => !outputs[moduleId(m)] || outputs[moduleId(m)].partial);
  const only = modules.length === 1 ? modules[0] : null;
  const out = only ? outputs[moduleId(only)] : null;
  const guesses = useMemo(() => (ready && only && guessFor ? guessFor(clean(out)) : null), [ready, only, out, guessFor]);

  const commit = useCallback(
    (extra) => {
      if (committed.current) return;
      committed.current = true;
      const all = outputsRef.current;
      onCommit(modules.map((m) => ({ module: m, output: clean(all[moduleId(m)]) })).filter((x) => x.output), extra);
    },
    [modules, onCommit]
  );

  const setOut = (id, o) => {
    outputsRef.current = { ...outputsRef.current, [id]: o };
    setOutputs(outputsRef.current);
    onDraft?.(Object.fromEntries(Object.entries(outputsRef.current).map(([k, v]) => [k, clean(v)])));
    onTouch?.();
  };

  // the room the bar takes is reserved under the choices, whatever its height
  const [pad, setPad] = useState(96);
  useEffect(() => {
    if (!bar.current || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setPad(Math.ceil(e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height)));
    ro.observe(bar.current);
    return () => ro.disconnect();
  }, []);

  const crew = modules.find((m) => moduleType(m) === 'drag_and_drop');
  const remaining = crew ? outputs[moduleId(crew)]?.remaining : 0;

  return (
    <div className="xp-decide" style={{ '--bar': `${pad}px` }}>
      <div className="xp-decide-scroll xp-scroll">
        <div className="xp-page">
          {children}
          {modules.map((m, i) => {
            const id = moduleId(m);
            const Comp = decisionRegistry[moduleType(m)];
            return (
              <section key={id} data-module-type={moduleType(m)} data-module-id={id} className={i ? 'mt-6' : ''}>
                {modules.length > 1 && (
                  <p className="xp-kicker mb-2">
                    Bagian {i + 1} dari {modules.length}
                  </p>
                )}
                {Comp ? (
                  <Comp
                    module={m}
                    vitals={vitals}
                    people={people}
                    initialOutput={m.user_output}
                    onChange={(o) => setOut(id, o)}
                    onPreview={(o) => {
                      onTouch?.();
                      onPreview?.(id, o);
                    }}
                  />
                ) : (
                  <p role="status" className="text-[14px]" style={{ color: 'var(--xp-ink-2)' }}>
                    Bagian ini belum bisa ditampilkan di versi ini ({moduleType(m)}).
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>
      {required.length > 0 && (
        <div ref={bar} className="xp-bar" data-ready={ready || undefined}>
          {ready && guesses?.length > 1 && !skipGuess ? (
            <PriceGuess
              key={JSON.stringify(guesses)}
              options={guesses}
              first={first}
              onGuess={(id) => commit({ guess: id })}
              onSkip={() => setSkipGuess(true)}
            />
          ) : (
            <HoldToCommit key={skipGuess ? 'plain' : 'c'} autoStart={skipGuess} global={hotkeys} ready={ready} label={only ? actFor(only, out) : 'Putuskan'} hint={waiting ? hintFor(waiting, outputs[moduleId(waiting)]) : ''} onCommit={() => commit()} />
          )}
          {(remaining > 0 || (fallback && !ready)) && (
            <p className="xp-bar-note">
              {remaining > 0 ? `${remaining} orang belum ditempatkan dan akan pulang.` : `Kalau waktunya habis: ${fallback}.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
