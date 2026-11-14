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

const SEV = { safe: ['aman', 'var(--xp-stable)'], warning: ['waspada', 'var(--xp-caution)'], risky: ['berisiko', 'var(--xp-signal)'], critical: ['kritis', 'var(--xp-signal)'] };

export default function Surface({ pack, mode = 'lab', onComplete, onChange }) {
  const actions = pack.pending_actions ?? [];
  const [pick, setPick] = useState(null);
  const firstHinted = useRef(null);
  const revised = useRef(false);
  const sent = useRef(false);
  const whisper = useRef(0); // id of the whisper this table last asked for (0: none)
  // a whisper still waiting when the table goes away is never begun
  useEffect(() => () => {
    whisper.current = 0;
  }, []);
  const cur = actions.find((a) => a.id === pick);
  const choose = (id) => {
    sfx.lift?.();
    if (firstHinted.current && firstHinted.current !== id) revised.current = true;
    if (!firstHinted.current) firstHinted.current = id;
    // lifting a card lets the world whisper what it might set off, before any
    // commit (voice plan: pending_actions[].predicted_effect, whisper, P2); lifting
    // another one cuts the old whisper (a tap already fades it, keys do not), and a
    // whisper whose card was put down before it began is skipped as it starts
    const hint = actions.find((a) => a.id === id)?.predicted_effect;
    if (id !== pick && typeof hint === 'string') {
      if (whisper.current && voice.snapshot().current?.id === whisper.current) voice.skip();
      whisper.current = voice.say(hint, { by: 'whisper', pri: 2, delay: 240, onStart: (l) => l.id !== whisper.current && voice.skip() }) ?? 0;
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
              className="xp-paper relative text-left px-4 py-3"
              animate={{ y: on ? -6 : 0, opacity: pick && !on ? 0.6 : 1 }}
              whileHover={{ y: on ? -6 : -2 }}
              style={{ outline: on ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3 }}
              aria-pressed={on}
            >
              <span className="relative z-[1] block xp-mono text-[9px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                {a.kicker ?? 'Opsi'}
              </span>
              <span className="relative z-[1] block text-[16px] font-extrabold leading-tight mt-1" style={{ fontVariationSettings: "'wdth' 80" }}>
                {a.label}
              </span>
              <span className="relative z-[1] block xp-serif text-[13px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
                {a.description}
              </span>
              <AnimatePresence>{on && <Whisper key="w" text={a.predicted_effect} onPaper />}</AnimatePresence>
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence>
        {cur && (
          <motion.div key={cur.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 flex flex-wrap items-center gap-2" role="status">
            <span className="xp-chip" style={{ color: (SEV[cur.severity_hint] ?? SEV.warning)[1], borderColor: (SEV[cur.severity_hint] ?? SEV.warning)[1] }}>
              ◆ {(SEV[cur.severity_hint] ?? SEV.warning)[0]}
            </span>
            {cur.scope?.length > 0 && (
              <span className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                bisa menyentuh: {cur.scope.join(' · ')}
              </span>
            )}
            {cur.confidence != null && (
              <span className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-4)' }}>
                keyakinan {Math.round(cur.confidence * 100)}%
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
  if (mode === 'dock') return body;
  return (
    <ModuleStage
      chip="Bisikan"
      chipTone="warn"
      kicker={pack.kicker}
      title={pack.title}
      prompt={pack.context}
      footer={
        <CommitBar
          ready={!!pick}
          hint="Angkat satu kartu — dengarkan bisikannya"
          note={revised.current ? 'kamu berubah pikiran setelah bisikan' : null}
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
