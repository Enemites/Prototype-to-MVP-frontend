// PLATFORM · Implication — "Riak Akibat" (adapter over the arena outcome).
// Cause → effect told as a chain that plays out, the variables that moved,
// how severe and how reversible it is, and the new pressure it creates.

import { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Outcome } from '../../stage/Narrative';
import { ModuleStage } from '../kit/Frame';

const SEV = { low: ['ringan', 'var(--xp-stable)', 'good'], medium: ['sedang', 'var(--xp-caution)', 'warn'], high: ['berat', 'var(--xp-signal)', 'bad'], critical: ['kritis', 'var(--xp-signal)', 'bad'] };

export default function Surface({ pack, mode = 'lab', onComplete }) {
  const vars = useMemo(() => pack.affected_variables ?? [], [pack]);
  const sev = SEV[pack.severity] ?? SEV.medium;
  const outcome = useMemo(
    () => ({
      choice: pack.source_action?.label,
      headline: pack.headline,
      why: pack.why,
      chain: pack.causal_chain ?? [],
      tone: sev[2],
      deltas: Object.fromEntries(vars.map((v) => [v.id, v.delta])),
    }),
    [pack, vars, sev]
  );
  const vitals = useMemo(() => vars.map((v) => ({ id: v.id, label: v.label, value: v.value ?? 0, min: v.min ?? 0, max: v.max ?? 100, unit: v.unit, good: v.good ?? 'up' })), [vars]);
  const sent = useRef(false);
  const done = () => {
    if (sent.current) return;
    sent.current = true;
    onComplete?.({
      module_type: 'implication',
      feature_type: 'implication',
      action_data: { source_action_id: pack.source_action?.id ?? null, affected_variables: vars.map((v) => v.id), severity: pack.severity ?? 'medium', reversible: pack.reversibility === 'reversible', displayed: true },
      captured_at: new Date().toISOString(),
    });
  };
  const body = (
    <div>
      {/* <Outcome> already voices headline (P1) then why (P2), chained, as it opens
          (voice plan: implication); the chain chips stay text, so nothing is said here */}
      <Outcome outcome={outcome} vitals={vitals} onContinue={mode === 'lab' ? done : undefined} />
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 + (pack.causal_chain?.length ?? 0) * 0.28 }} className="mt-6 flex flex-wrap gap-2 items-center">
        <span className="xp-chip" style={{ color: sev[1], borderColor: sev[1] }}>
          Tingkat: {sev[0]}
        </span>
        <span className="xp-chip" style={{ color: pack.reversibility === 'reversible' ? 'var(--xp-stable)' : 'var(--xp-signal)', borderColor: 'var(--xp-line-2)' }}>
          {pack.reversibility === 'reversible' ? 'Bisa dipulihkan' : pack.reversibility === 'partial' ? 'Sebagian bisa dipulihkan' : 'Tidak bisa dibatalkan'}
        </span>
      </motion.div>
      {pack.follow_up_pressure && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8 + (pack.causal_chain?.length ?? 0) * 0.28 }} className="xp-paper mt-4 px-4 py-3 max-w-[640px]">
          <span className="relative z-[1] block xp-mono text-[9.5px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            Tekanan berikutnya
          </span>
          <span className="relative z-[1] block xp-serif text-[15px] mt-1">{pack.follow_up_pressure}</span>
        </motion.div>
      )}
    </div>
  );
  if (mode !== 'lab') return body;
  return (
    <ModuleStage chip="Akibat" chipTone="warn" kicker={pack.kicker}>
      {body}
    </ModuleStage>
  );
}
