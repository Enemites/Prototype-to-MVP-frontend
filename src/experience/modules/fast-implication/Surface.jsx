// PLATFORM · Fast Implication — "Bisikan" (adapter over the arena whisper).
// Before a decision is confirmed, lifting an option lets the world whisper a
// short, non-spoiler hint of what it might set off. The capture records
// whether the hint made the user change their mind.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Whisper } from '../../stage/Narrative';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx } from '../../sound';
import { voice } from '../../voice/engine';

export default function Surface({ pack, mode = 'lab', onComplete, onChange }) {
  const actions = pack.pending_actions ?? [];
  const [pick, setPick] = useState(null);
  const firstHinted = useRef(null);
  const revised = useRef(false);
  const sent = useRef(false);
  const whisper = useRef(0); // id of the whisper this table last asked for (0: none)
  // the table goes away: its whisper stops if heard, and one still waiting is never begun
  useEffect(
    () => () => {
      voice.cancel(whisper.current);
      whisper.current = 0;
    },
    []
  );
  const cur = actions.find((a) => a.id === pick);
  const choose = (id) => {
    sfx.lift?.();
    if (firstHinted.current && firstHinted.current !== id) revised.current = true;
    if (!firstHinted.current) firstHinted.current = id;
    // lifting a card lets the world whisper what it might set off, before any
    // commit (voice plan: pending_actions[].predicted_effect, whisper, P2); lifting
    // another one withdraws the old whisper (a tap already fades it, keys do not),
    // heard or still waiting
    if (id !== pick) {
      const hint = actions.find((a) => a.id === id)?.predicted_effect;
      voice.cancel(whisper.current);
      whisper.current = typeof hint === 'string' ? voice.say(hint, { by: 'whisper', pri: 2, delay: 240 }) ?? 0 : 0;
    }
    setPick(id);
    onChange?.({ pending_action_id: id, partial: true });
  };
  const output = () => ({
    module_type: 'fast_implication',
    feature_type: 'fast_implication',
    action_data: { pending_action_id: pick, hint_displayed: !!firstHinted.current, severity_hint: cur?.severity_hint ?? null, user_revised_after_hint: revised.current },
    captured_at: new Date().toISOString(),
  });
  const body = (
    <div>
      <div className={`grid gap-3 ${actions.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {actions.map((a) => {
          const on = a.id === pick;
          return (
            <motion.button
              key={a.id}
              type="button"
              onClick={() => choose(a.id)}
              className="xp-paper relative text-left px-5 py-4 sm:min-h-[170px]"
              animate={{ y: on ? -6 : 0, opacity: pick && !on ? 0.6 : 1 }}
              whileHover={{ y: on ? -6 : -2 }}
              style={{ outline: on ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3 }}
              aria-pressed={on}
            >
              <span className="relative z-[1] block text-[20px] font-extrabold leading-tight" style={{ fontVariationSettings: "'wdth' 80" }}>
                {a.label}
              </span>
              <span className="relative z-[1] block text-[15px] leading-snug mt-1.5" style={{ color: 'var(--xp-paper-ink-2)' }}>
                {a.description}
              </span>
              <AnimatePresence>{on && <Whisper key="w" text={a.predicted_effect} onPaper />}</AnimatePresence>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
  if (mode === 'dock') return body;
  return (
    <ModuleStage
      title={pack.title}
      prompt={pack.context}
      footer={
        <CommitBar
          ready={!!pick}
          hint="Ketuk satu, dan lihat apa yang mungkin terjadi"
          label={cur?.label}
          onCommit={() => {
            if (sent.current || !pick) return;
            sent.current = true;
            onComplete?.(output());
          }}
        />
      }
    >
      {body}
    </ModuleStage>
  );
}
