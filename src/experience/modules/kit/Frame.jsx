// PLATFORM · the stage for non-live modules (input, output, overlay).
//
// Same register as the live shell: a dark warm table, a serif question, the
// module's surface in the middle, and one commit gesture in the thumb zone.
// A module renders inside <ModuleStage>; in the arena the decision dock owns
// the commit instead (mode 'dock'), so the module hides its own CommitBar.

import { useRef } from 'react';
import { motion } from 'framer-motion';
import { HoldToCommit } from '../../decisions/HoldToCommit';
import { useFitZoom, fitStyle } from './fit';
import { useSayOnShow, useReadAloud } from '../../voice/useVoice';

/** Page frame for a module in the Lab (and full-screen arena moments). */
export function ModuleStage({ chip = 'Keputusan', chipTone = 'signal', kicker, title, prompt, meta, aside, children, footer, wide }) {
  const tone = chipTone === 'info' ? 'var(--xp-info)' : chipTone === 'good' ? 'var(--xp-stable)' : chipTone === 'warn' ? 'var(--xp-caution)' : 'var(--xp-signal)';
  // desktop: the whole stage fits the screen (zoomed down if taller), nothing below the fold
  const box = useRef(null);
  const inner = useRef(null);
  const zoom = useFitZoom(box, inner);
  // the scene title is an anchor as the module opens (title, narrator P2:
  // silent unless the track speaks there); the read-aloud reads title + prompt
  useSayOnShow(typeof title === 'string' ? title : '', { by: 'narrator', pri: 2, delay: 350 });
  useReadAloud([typeof title === 'string' ? title : '', typeof prompt === 'string' ? prompt : '']);
  return (
    <div className="h-full w-full flex flex-col min-h-0">
      <div ref={box} className="flex-1 min-h-0 overflow-y-auto xp-scroll">
        <div ref={inner} className="mod-fit" style={fitStyle(zoom)}>
        <div className={`mx-auto w-full ${wide ? 'max-w-[1240px]' : 'max-w-[1040px]'} px-3 sm:px-6 pt-4 sm:pt-6 pb-6 grid gap-6 ${aside ? 'xl:grid-cols-[minmax(0,1fr)_280px]' : ''}`}>
          <div className="min-w-0">
            <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4 sm:mb-6">
              <div className="flex items-center gap-2 flex-wrap">
                {chip && (
                  <span className="xp-chip h-[22px]" style={{ color: tone, borderColor: tone }}>
                    <span className="h-1.5 w-1.5 rounded-full xp-breathe" style={{ background: tone }} /> {chip}
                  </span>
                )}
                {kicker && <span className="xp-kicker">{kicker}</span>}
                {meta && <span className="ml-auto">{meta}</span>}
              </div>
              {title && <h1 className="xp-serif text-[24px] sm:text-[30px] leading-tight mt-2">{title}</h1>}
              {prompt && (
                <p className="xp-serif text-[15px] sm:text-[16px] leading-relaxed mt-2 max-w-[720px]" style={{ color: 'var(--xp-ink-2)' }}>
                  {prompt}
                </p>
              )}
            </motion.header>
            {children}
          </div>
          {aside && <aside className="min-w-0">{aside}</aside>}
        </div>
        </div>
      </div>
      {footer && <div className="flex-none border-t px-3 sm:px-6 py-3" style={{ borderColor: 'var(--xp-line)', background: 'rgba(13,13,12,0.92)' }}>{footer}</div>}
    </div>
  );
}

/** One commit gesture for the whole module: hold to decide. */
export function CommitBar({ ready, hint, label = 'Tahan untuk memutuskan', onCommit, note, global = true }) {
  return (
    <div className="mx-auto w-full max-w-[560px] flex flex-col items-center gap-1.5">
      <HoldToCommit ready={ready} hint={hint} label={label} onCommit={onCommit} global={global} />
      {note && (
        <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-caution)' }}>
          {note}
        </span>
      )}
    </div>
  );
}

/** Small mono label + value pair used across modules. */
export function Stat({ label, value, tone, unit }) {
  const c = tone === 'bad' ? 'var(--xp-signal)' : tone === 'good' ? 'var(--xp-stable)' : tone === 'warn' ? 'var(--xp-caution)' : 'var(--xp-ink)';
  return (
    <div className="leading-tight">
      <div className="xp-kicker">{label}</div>
      <div className="xp-mono text-[18px] mt-0.5" style={{ color: c }}>
        {value}
        {unit && (
          <span className="text-[10px] ml-1" style={{ color: 'var(--xp-ink-3)' }}>
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
