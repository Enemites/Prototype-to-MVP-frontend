import { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { moduleId, moduleType } from '../model';
import { CardHand } from './CardHand';
import { SwipeDeck } from './SwipeDeck';
import { SplitBar } from './SplitBar';
import { CrewBoard } from './CrewBoard';
import { Statement } from './Statement';
import { FlowSketch } from './FlowSketch';
import { HoldToCommit } from './HoldToCommit';

export const decisionRegistry = {
  selection: CardHand,
  swipe: SwipeDeck,
  adjustable_bar: SplitBar,
  drag_and_drop: CrewBoard,
  text_input: Statement,
  flow_input: FlowSketch,
};

const HINT = {
  selection: 'Angkat satu kartu dulu',
  swipe: 'Selesaikan dek dulu',
  adjustable_bar: 'Atur pembagiannya',
  drag_and_drop: 'Tempatkan minimal satu',
  text_input: 'Tulis jawabanmu dulu',
  flow_input: 'Lengkapi diagram',
};

const clean = (o) => {
  if (!o) return o;
  const { partial, remaining, ...rest } = o;
  return rest;
};

/**
 * The decision dock: whatever input modules the AI sends land here, in the
 * thumb zone, sharing one commit gesture. Multiple modules on one screen
 * are stacked as numbered steps under the same commit.
 */
export function Dock({ modules, vitals, people = [], onPreview, onDraft, onCommit, onTouch }) {
  const [outputs, setOutputs] = useState({});
  const committed = useRef(false);
  const outputsRef = useRef({});

  const required = modules.filter((m) => !m.locked && m.required !== false);
  const ready = required.length > 0 && required.every((m) => outputs[moduleId(m)] && !outputs[moduleId(m)].partial);
  const first = required.find((m) => !outputs[moduleId(m)] || outputs[moduleId(m)].partial);

  const commit = useCallback(
    (override) => {
      if (committed.current) return;
      committed.current = true;
      const all = { ...outputsRef.current, ...(override ?? {}) };
      onCommit(modules.map((m) => ({ module: m, output: clean(all[moduleId(m)]) })).filter((x) => x.output));
    },
    [modules, onCommit]
  );

  const setOut = (id, out) => {
    outputsRef.current = { ...outputsRef.current, [id]: out };
    setOutputs(outputsRef.current);
    onDraft?.(outputsRef.current);
    onTouch?.();
  };

  let hint = first ? HINT[moduleType(first)] ?? 'Lengkapi keputusan' : '';
  if (first && moduleType(first) === 'swipe' && outputs[moduleId(first)]?.partial) {
    const done = outputs[moduleId(first)].processed_items?.length ?? 0;
    const total = (first.payload?.data ?? first.payload)?.items?.length ?? 0;
    hint = `${Math.max(0, total - done)} kartu lagi`;
  }
  const crew = modules.find((m) => moduleType(m) === 'drag_and_drop');
  const remaining = crew ? outputs[moduleId(crew)]?.remaining : 0;
  const crewNote = remaining > 0 ? `${remaining} belum ditempatkan — tetap bisa diputuskan` : null;

  return (
    <motion.div className="w-full" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ type: 'spring', stiffness: 140, damping: 20 }}>
      <div className="space-y-6">
        {modules.map((m, i) => {
          const id = moduleId(m);
          const Comp = decisionRegistry[moduleType(m)];
          return (
            <div key={id} data-module-type={moduleType(m)} data-module-id={id}>
              {modules.length > 1 && (
                <div className="xp-kicker text-center mb-2">
                  Keputusan {i + 1}/{modules.length}
                </div>
              )}
              {Comp ? (
                <Comp
                  module={m}
                  vitals={vitals}
                  people={people}
                  initialOutput={m.user_output}
                  onChange={(out) => setOut(id, out)}
                  onPreview={(out) => {
                    onTouch?.();
                    onPreview?.(id, out);
                  }}
                  onPlay={(out) => {
                    setOut(id, out);
                    if (modules.length === 1) commit({ [id]: out });
                  }}
                />
              ) : (
                <p role="status" className="text-center xp-serif italic" style={{ color: 'var(--xp-ink-3)' }}>
                  Modul “{moduleType(m)}” belum punya bentuk di meja ini.
                </p>
              )}
            </div>
          );
        })}
      </div>
      {required.length > 0 && (
        <div className="xp-commit-bar mt-5 px-4 flex flex-col items-center gap-1.5">
          <HoldToCommit ready={ready} hint={hint} onCommit={() => commit()} />
          {crewNote && (
            <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-caution)' }}>
              {crewNote}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}
