// PLATFORM · Implication: what a decision did.
// Read in the order a person asks: what happened, by which steps, which
// numbers moved and how much, what cannot be undone, what comes next.

import { useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Hits } from '../../stage/Hits';
import { sfx } from '../../sound';
import { useVoiceChain } from '../../stage/Narrative';
import { ModuleStage } from '../kit/Frame';

const BACK = { reversible: 'Masih bisa dipulihkan.', partial: 'Hanya sebagian yang bisa dipulihkan.', irreversible: 'Tidak bisa dibatalkan.' };

export default function Surface({ pack, mode = 'lab', onComplete }) {
  const vars = useMemo(() => (pack.affected_variables ?? []).map((v) => ({ min: 0, max: 100, good: 'up', ...v, unit: v.unit ?? '', invert: v.good === 'down', decimals: v.decimals ?? (Number.isInteger(v.delta) && Number.isInteger(v.value ?? 0) ? 0 : 1) })), [pack]);
  // the worst change first: it is the one that needs an answer
  const sorted = useMemo(() => [...vars].sort((a, b) => (a.good === 'down' ? -a.delta : a.delta) / (a.max - a.min) - (b.good === 'down' ? -b.delta : b.delta) / (b.max - b.min)), [vars]);
  const chain = pack.causal_chain ?? [];
  useVoiceChain([pack.headline, pack.why]);
  const sent = useRef(false);
  const done = (reply = null) => {
    if (sent.current) return;
    sent.current = true;
    if (reply) sfx.stamp?.();
    onComplete?.({
      module_type: 'implication',
      feature_type: 'implication',
      action_data: { source_action_id: pack.source_action?.id ?? null, affected_variables: vars.map((v) => v.id), severity: pack.severity ?? 'medium', reversible: pack.reversibility === 'reversible', displayed: true, reply },
      captured_at: new Date().toISOString(),
    });
  };
  const show = (i) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.12 * i, duration: 0.28 } });
  const body = (
    <div className="grid gap-x-12 gap-y-1 lg:gap-y-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div>
        {pack.source_action?.label && (
          <p className="text-[15px]" style={{ color: 'var(--xp-ink-2)' }}>
            Kamu memilih <b style={{ color: 'var(--xp-ink)' }}>{pack.source_action.label}</b>
          </p>
        )}
        <h1 className="xp-serif text-[27px] sm:text-[34px] leading-[1.14] mt-2">{pack.headline}</h1>
        {!pack.replies && <p className="text-[16px] leading-[1.5] mt-3 max-w-[560px]" style={{ color: 'var(--xp-ink-2)' }}>{pack.why}</p>}
        {chain.length > 0 && (
          <ol className="mt-3 sm:mt-5" aria-label="Urutan kejadian">
            {chain.map((c, i) => (
              <motion.li key={c} {...show(i + 1)} className="grid grid-cols-[28px_1fr] text-[16px]">
                <span className="relative grid justify-items-center" aria-hidden>
                  <span className="mt-[7px] h-[9px] w-[9px] rounded-full" style={{ background: i === chain.length - 1 ? 'var(--xp-signal)' : 'var(--xp-ink)' }} />
                  {i < chain.length - 1 && <span className="absolute top-[18px] bottom-[-6px] w-px" style={{ background: 'var(--xp-line-3)' }} />}
                </span>
                <span className="pb-1.5 sm:pb-2.5">{c}</span>
              </motion.li>
            ))}
          </ol>
        )}
      </div>
      <div className="grid gap-3 content-start">
        {/* the same meters, hit the same way, as after a decision in a realm */}
        <Hits items={sorted.map((v) => ({ v, delta: v.delta, why: v.why }))} price={sorted.length > 1 ? sorted[0]?.id : null} after={chain.length * 120 + 420} />
        {!pack.replies && pack.reversibility && (
          <p className="mt-4 text-[15px] font-semibold" style={{ color: pack.reversibility === 'irreversible' ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
            {BACK[pack.reversibility]}
          </p>
        )}
        {!pack.replies && pack.follow_up_pressure && (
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
        pack.replies ? (
          // what comes next is a person asking: one tap answers them
          <div className="mx-auto w-full max-w-[860px]">
            <p className="text-[16px] font-semibold leading-snug mb-2.5 sm:text-center">{pack.follow_up_pressure}</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {pack.replies.map((r) => (
                <button key={r.id} type="button" className="xp-btn min-h-[48px] px-4 text-[15px] leading-tight" data-testid={`reply-${r.id}`} onClick={() => done(r.id)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
        <div className="flex justify-center">
          <button type="button" className="xp-btn xp-btn-solid min-h-[50px] px-8 text-[15px]" onClick={() => done()}>
            Lanjut <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        )
      }
    >
      <div className="pt-1 sm:pt-6">{body}</div>
    </ModuleStage>
  );
}
