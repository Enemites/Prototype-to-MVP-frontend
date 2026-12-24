// PLATFORM · the stage for non-live modules (input, output, overlay).
//
// Same register as the live shell: a dark warm table, a serif question, the
// module's surface in the middle, and one commit gesture in the thumb zone.
// A module renders inside <ModuleStage>; in the arena the decision dock owns
// the commit instead (mode 'dock'), so the module hides its own CommitBar.

import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { HoldToCommit } from '../../decisions/HoldToCommit';
import { useFitZoom, fitStyle } from './fit';
import { useSayOnShow, useReadAloud } from '../../voice/useVoice';

/** Page frame for a module in the Lab (and full-screen arena moments). */
/** False once the host itself says what followed: one closing line, not two. */
export const StageFooter = createContext(true);

export function ModuleStage({ title, prompt, meta, aside, children, footer, wide }) {
  // desktop: a stage a little too tall is eased to fit; past that it scrolls,
  // because a screen that fits but cannot be read has not fitted anything
  const box = useRef(null);
  const inner = useRef(null);
  const own = useContext(StageFooter);
  const zoom = useFitZoom(box, inner, { floor: 0.94 });
  // a short scene does not cling to the top with its button far below. Settled
  // as it opens and never again: a page that re-centres under the hand is worse
  const [drop, setDrop] = useState(0);
  useLayoutEffect(() => {
    if (window.innerWidth < 1024) return undefined;
    const settle = () => {
      const a = box.current;
      const b = inner.current?.firstElementChild;
      if (a && b) setDrop(Math.max(0, Math.min(120, (a.clientHeight - b.offsetHeight) * 0.38)));
    };
    settle();
    const t = setTimeout(settle, 90);
    return () => clearTimeout(t);
  }, []);
  // the scene title is an anchor as the module opens (title, narrator P2:
  // silent unless the track speaks there); the read-aloud reads title + prompt
  useSayOnShow(typeof title === 'string' ? title : '', { by: 'narrator', pri: 2, delay: 350 });
  useReadAloud([typeof title === 'string' ? title : '', typeof prompt === 'string' ? prompt : '']);
  return (
    <div className="h-full w-full flex flex-col min-h-0">
      <div ref={box} className="flex-1 min-h-0 overflow-y-auto xp-scroll">
        <div ref={inner} className="mod-fit" style={{ ...fitStyle(zoom), paddingTop: drop || undefined }}>
        <div className={`mx-auto w-full ${wide ? 'max-w-[1240px]' : 'max-w-[1040px]'} px-4 sm:px-6 pt-4 sm:pt-5 pb-5 grid gap-6 ${aside ? 'xl:grid-cols-[minmax(0,1fr)_280px]' : ''}`}>
          <div className="min-w-0">
            <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-4">
              {/* the question keeps the full width on a phone; what qualifies it comes after */}
              <div className="flex flex-wrap items-start gap-x-3">
                {title && <h1 className="xp-serif w-full sm:w-auto sm:flex-1 min-w-0 text-[23px] sm:text-[26px] leading-[1.18]">{title}</h1>}
                {meta && <span className="flex-none mt-2 sm:mt-1 order-last sm:order-none">{meta}</span>}
              </div>
              {prompt && (
                <p className="text-[15px] leading-[1.45] mt-1.5 max-w-[680px]" style={{ color: 'var(--xp-ink-2)' }}>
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
      {footer && own && <div className="flex-none border-t px-3 sm:px-6 py-3" style={{ borderColor: 'var(--xp-line)', background: 'rgba(13,13,12,0.92)' }}>{footer}</div>}
    </div>
  );
}

/** One commit gesture for the whole module. `quiet` while something on the board is worth more than stopping. */
export function CommitBar({ ready, hint, label = 'Putuskan', onCommit, note, global = true, quiet }) {
  return (
    <div className="mx-auto w-full max-w-[560px] flex flex-col items-center gap-1.5">
      <HoldToCommit ready={ready} hint={hint} label={label} onCommit={onCommit} global={global} quiet={quiet} />
      {note && (
        <span className="text-[13px]" style={{ color: 'var(--xp-caution)' }}>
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
          <span className="text-[12px] ml-1" style={{ color: 'var(--xp-ink-3)' }}>
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}
