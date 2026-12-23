// PLATFORM · Implication: what a decision did.
// Read in the order a person asks: what happened, by which steps, which
// numbers moved and how much, what cannot be undone, what comes next.

import { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Change } from '../../stage/Outcome';
import { useVoiceChain } from '../../stage/Narrative';
import { ModuleStage } from '../kit/Frame';

const BACK = { reversible: 'Masih bisa dipulihkan.', partial: 'Hanya sebagian yang bisa dipulihkan.', irreversible: 'Tidak bisa dibatalkan.' };

export default function Surface({ pack, mode = 'lab', onComplete }) {
  const vars = useMemo(() => (pack.affected_variables ?? []).map((v) => ({ min: 0, max: 100, good: 'up', ...v, invert: v.good === 'down', decimals: v.decimals ?? (Number.isInteger(v.delta) && Number.isInteger(v.value ?? 0) ? 0 : 1) })), [pack]);
  // the worst change first: it is the one that needs an answer
  const sorted = useMemo(() => [...vars].sort((a, b) => (a.good === 'down' ? -a.delta : a.delta) / (a.max - a.min) - (b.good === 'down' ? -b.delta : b.delta) / (b.max - b.min)), [vars]);
  const chain = pack.causal_chain ?? [];
  useVoiceChain([pack.headline, pack.why]);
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
  const show = (i) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.12 * i, duration: 0.28 } });
  const body = (
    <div className="grid gap-x-12 gap-y-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div>
        {pack.source_action?.label && (
          <p className="text-[15px]" style={{ color: 'var(--xp-ink-2)' }}>
            Kamu memilih <b style={{ color: 'var(--xp-ink)' }}>{pack.source_action.label}</b>
          </p>
        )}
        <h1 className="xp-serif text-[27px] sm:text-[34px] leading-[1.14] mt-2">{pack.headline}</h1>
        <p className="text-[16px] leading-[1.5] mt-3 max-w-[560px]" style={{ color: 'var(--xp-ink-2)' }}>
          {pack.why}
        </p>
        {chain.length > 0 && (
          <ol className="mt-6" aria-label="Urutan kejadian">
            {chain.map((c, i) => (
              <motion.li key={c} {...show(i + 1)} className="grid grid-cols-[28px_1fr] text-[16px]">
                <span className="relative grid justify-items-center" aria-hidden>
                  <span className="mt-[7px] h-[9px] w-[9px] rounded-full" style={{ background: i === chain.length - 1 ? 'var(--xp-signal)' : 'var(--xp-ink)' }} />
                  {i < chain.length - 1 && <span className="absolute top-[18px] bottom-[-6px] w-px" style={{ background: 'var(--xp-line-3)' }} />}
                </span>
                <span className="pb-3">{c}</span>
              </motion.li>
            ))}
          </ol>
        )}
      </div>
      <div>
        {sorted.map((v, i) => (
          <motion.div key={v.id} {...show(i + 2)}>
            <Change v={v} delta={v.delta} rows={v.why ? [{ delta: v.delta, why: v.why }] : []} big={i === 0} />
          </motion.div>
        ))}
        {pack.reversibility && (
          <p className="mt-4 text-[15px] font-semibold" style={{ color: pack.reversibility === 'irreversible' ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
            {BACK[pack.reversibility]}
          </p>
        )}
        {pack.follow_up_pressure && (
          <p className="mt-4 pl-3 border-l-[3px] text-[15px] leading-[1.5]" style={{ borderColor: 'var(--xp-caution)' }}>
            <b>Berikutnya:</b> {pack.follow_up_pressure}
          </p>
        )}
      </div>
    </div>
  );
  if (mode !== 'lab') return body;
  return (
    <ModuleStage
      footer={
        <div className="flex justify-center">
          <button type="button" className="xp-btn xp-btn-solid min-h-[50px] px-8 text-[15px]" onClick={done}>
            Lanjut <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="pt-2 sm:pt-8">{body}</div>
    </ModuleStage>
  );
}
