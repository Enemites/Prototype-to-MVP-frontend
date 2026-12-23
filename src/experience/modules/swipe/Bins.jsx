// PLATFORM · Swipe bins — the physical destinations on the sorting desk.
//
// Content only names an action and its verb; the platform draws a 3/4
// diorama object per verb, in the Pabrik Hidup register (warm metal, cream
// paper, one lamp that lights in the verb's tone):
//   keep → archive crate   discard → shredder   replace → swap machine
//   defer → hold rack       route → pneumatic tube
// Cards that land stay visible inside (papers stack up), so the result of a
// triage is readable at a glance before and after the commit.

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock } from 'lucide-react';
import { VERB } from './normalize';

const P = {
  wall: '#5a4f43',
  side: '#3f372f',
  roof: '#7a6f61',
  metal: '#8f897d',
  steel: '#a39d90',
  dark: '#231e1a',
  inner: '#120f0d',
  edge: 'rgba(237,232,221,0.22)',
  paper: '#ece6d8',
  paperEdge: '#b9af9b',
  lampOff: '#3a332c',
};

/** Where a thrown card enters each object (viewBox 160×120). */
export const MOUTH = { keep: [82, 47], discard: [80, 51], replace: [84, 41], defer: [82, 58], route: [84, 66] };

const ARROW = { right: '→', left: '←', up: '↑', down: '↓' };

function Lamp({ x, y, on, tone, blink }) {
  return (
    <g>
      {on && <circle cx={x} cy={y} r="11" fill={tone} opacity="0.28" />}
      <circle cx={x} cy={y} r="4.5" fill={on ? tone : P.lampOff} stroke="rgba(0,0,0,0.45)" className={blink ? 'wm-blink' : undefined} />
    </g>
  );
}

const rot = (i) => ((i * 37) % 9) - 4;

function Crate({ n, tone, lit }) {
  return (
    <g>
      <line x1="44" y1="45" x2="44" y2="24" stroke={P.steel} strokeWidth="1.5" />
      <Lamp x={44} y={21} on={lit} tone={tone} />
      <polygon points="34,54 46,44 130,44 118,54" fill={P.inner} />
      <polygon points="46,44 130,44 128,46 47,46" fill={P.dark} />
      {Array.from({ length: Math.min(n, 7) }, (_, i) => (
        <rect key={i} x={50 + (i % 3) * 3} y={48 - i * 2.8} width="60" height="24" rx="1.5" fill={P.paper} stroke={P.paperEdge} strokeWidth="0.6" transform={`rotate(${rot(i)} 80 ${58 - i * 2.8})`} />
      ))}
      <rect x="34" y="54" width="84" height="50" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="118,54 130,44 130,94 118,104" fill={P.side} />
      <line x1="34" y1="54" x2="118" y2="54" stroke={P.roof} strokeWidth="2.4" />
      <line x1="118" y1="54" x2="130" y2="44" stroke={P.roof} strokeWidth="2.4" />
      <line x1="34" y1="72" x2="118" y2="72" stroke="rgba(0,0,0,0.28)" />
      <line x1="34" y1="89" x2="118" y2="89" stroke="rgba(0,0,0,0.28)" />
      <rect x="61" y="63" width="30" height="16" rx="2" fill={tone} opacity={lit ? 1 : 0.55} />
      <path d="M68.5,71 l4.5,4.5 l8.5,-8.5" stroke="#0f2219" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Shredder({ n, tone, lit }) {
  return (
    <g>
      <line x1="122" y1="50" x2="122" y2="26" stroke={P.steel} strokeWidth="1.5" />
      <Lamp x={122} y={23} on={lit} tone={tone} />
      {Array.from({ length: Math.min(n * 2, 10) }, (_, i) => (
        <rect key={i} x={58 + i * 4.6} y={41 - (i % 3) * 3} width="2.6" height="14" fill={P.paper} transform={`rotate(${rot(i) * 2} ${59 + i * 4.6} 52)`} />
      ))}
      <path d="M42,52 L50,103 Q80,111 110,103 L118,52 Z" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <path d="M101,52 L118,52 L110,103 Q106,105 102,106 Z" fill={P.side} />
      <path d="M44.4,63 L115.6,63 L114.7,70 L45.5,70 Z" fill={tone} opacity={lit ? 0.95 : 0.5} />
      {[52, 62, 72, 82, 92, 102].map((x) => (
        <line key={x} x1={x} y1="63.5" x2={x - 5} y2="69.5" stroke="rgba(0,0,0,0.35)" strokeWidth="2.4" />
      ))}
      {[58, 66, 74, 82, 90, 98].map((x) => (
        <line key={x} x1={x} y1="77" x2={x + (x - 80) * 0.06} y2="97" stroke="rgba(0,0,0,0.32)" strokeWidth="2.2" strokeLinecap="round" />
      ))}
      <ellipse cx="80" cy="52" rx="38" ry="8.5" fill={P.roof} />
      <ellipse cx="80" cy="52.6" rx="32" ry="6" fill={P.inner} />
      {lit && <ellipse cx="80" cy="53.2" rx="27" ry="4.2" fill={tone} opacity="0.6" className="wm-heat" />}
      <path d="M53,53 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2 l3.4,-2.2 l3.4,2.2" stroke={P.steel} strokeWidth="1" fill="none" />
    </g>
  );
}

function Swapper({ n, tone, lit }) {
  return (
    <g>
      <line x1="42" y1="38" x2="42" y2="22" stroke={P.steel} strokeWidth="1.5" />
      <Lamp x={42} y={19} on={lit} tone={tone} />
      <polygon points="38,46 48,38 128,38 118,46" fill={P.roof} />
      <polygon points="63,44 67,40.4 105,40.4 101,44" fill={P.inner} />
      <rect x="38" y="46" width="80" height="58" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="118,46 128,38 128,96 118,104" fill={P.side} />
      {Array.from({ length: Math.min(n, 4) }, (_, i) => (
        <polygon key={i} points={`${121 + i},${84 - i * 3} ${146 + i * 1.5},${80 - i * 3} ${148 + i * 1.5},${90 - i * 3} ${123 + i},${94 - i * 3}`} fill={P.paper} stroke={P.paperEdge} strokeWidth="0.6" />
      ))}
      <rect x="118" y="92" width="10" height="4" fill={P.dark} />
      <circle cx="70" cy="76" r="17" fill={P.dark} stroke={P.steel} strokeWidth="1.2" />
      <g className={lit ? 'wm-spin' : undefined}>
        <circle cx="70" cy="76" r="15" fill="transparent" />
        <path d="M58.5,72.5 A12,12 0 0 1 80,67.5" stroke={tone} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M80.5,61.8 L81,68 L75,68.6" stroke={tone} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M81.5,79.5 A12,12 0 0 1 60,84.5" stroke={tone} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity="0.75" />
        <path d="M59.5,90.2 L59,84 L65,83.4" stroke={tone} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
      </g>
      <rect x="95" y="58" width="16" height="6" rx="1" fill={P.inner} />
      <rect x="96.5" y="59.5" width={lit ? 13 : 5} height="3" fill={tone} opacity="0.8" />
      <circle cx="103" cy="78" r="4.5" fill={tone} opacity={lit ? 1 : 0.45} />
      <circle cx="103" cy="92" r="3" fill={P.inner} />
    </g>
  );
}

function Rack({ n, tone, lit }) {
  const cards = Math.min(n, 8);
  return (
    <g>
      <line x1="86" y1="36" x2="86" y2="30" stroke={P.steel} strokeWidth="2" />
      {lit && <circle cx="86" cy="20" r="16" fill={tone} opacity="0.22" />}
      <circle cx="86" cy="20" r="11.5" fill={P.paper} stroke={lit ? tone : P.dark} strokeWidth="2.2" />
      <line x1="86" y1="20" x2="86" y2="12.5" stroke={P.dark} strokeWidth="1.7" strokeLinecap="round" />
      <line x1="86" y1="20" x2="91.5" y2="23" stroke={P.dark} strokeWidth="1.7" strokeLinecap="round" />
      <polygon points="36,44 46,36 134,36 124,44" fill={P.roof} />
      <rect x="36" y="44" width="88" height="61" fill={P.dark} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="124,44 134,36 134,97 124,105" fill={P.side} />
      {Array.from({ length: cards }, (_, i) => {
        const upper = i < 4;
        const x = 46 + (i % 4) * 19;
        const base = upper ? 72 : 102;
        return (
          <g key={i} transform={`rotate(${rot(i) * 1.5} ${x + 6} ${base})`}>
            <rect x={x} y={base - 23} width="13" height="23" rx="1" fill={P.paper} stroke={P.paperEdge} strokeWidth="0.6" />
            <rect x={x} y={base - 23} width="13" height="4" fill={tone} opacity="0.9" />
          </g>
        );
      })}
      <polygon points="36,72 124,72 130,67.5 42,67.5" fill={P.roof} opacity="0.9" />
      <rect x="36" y="72" width="88" height="3.5" fill={P.wall} />
      <rect x="36" y="101.5" width="88" height="3.5" fill={P.wall} />
    </g>
  );
}

function Tube({ n, tone, lit }) {
  return (
    <g>
      <path d="M84,68 V36 Q84,18 102,18 H162" stroke={P.steel} strokeWidth="14" fill="none" strokeLinecap="round" />
      <path d="M84,68 V36 Q84,18 102,18 H162" stroke={P.inner} strokeWidth="8.5" fill="none" />
      {lit && <path d="M84,68 V36 Q84,18 102,18 H162" stroke={tone} strokeWidth="2.4" fill="none" strokeDasharray="6 8" className="wm-march" />}
      {[44, 30].map((y) => (
        <rect key={y} x="75" y={y} width="18" height="4" rx="1" fill={P.metal} />
      ))}
      <rect x="118" y="13" width="4" height="10" fill={P.metal} />
      <line x1="40" y1="72" x2="40" y2="50" stroke={P.steel} strokeWidth="1.5" />
      <Lamp x={40} y={47} on={lit} tone={tone} />
      <polygon points="46,72 54,66 124,66 116,72" fill={P.roof} />
      <ellipse cx="84" cy="69" rx="13" ry="3.2" fill={P.inner} />
      <rect x="46" y="72" width="70" height="32" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="116,72 124,66 124,98 116,104" fill={P.side} />
      {Array.from({ length: Math.min(n, 5) }, (_, i) => (
        <rect key={i} x={54 + i * 11} y="84" width="8" height="12" rx="3" fill={tone} opacity="0.75" />
      ))}
    </g>
  );
}

const ART = { keep: Crate, discard: Shredder, replace: Swapper, defer: Rack, route: Tube };

/**
 * One destination on the desk. Tap/click = throw the top card here,
 * hover/focus = preview the consequence, the lamp lights while a card leans.
 */
export const Bin = memo(function Bin({ action, pos, count, lean, armed, full, locked, sealed, reject, bump, floater, onThrow, onHover, mouthRef, disabled }) {
  const v = VERB[action.verb] ?? VERB.keep;
  const Art = ART[action.verb] ?? Crate;
  const lit = lean || armed;
  const [mx, my] = MOUTH[action.verb] ?? MOUTH.keep;
  const cap = action.capacity;
  const label = `${action.label}${action.hint ? ` — ${action.hint}` : ''}. ${count}${cap ? ` dari ${cap}` : ''} kartu.${full ? ' Penuh.' : ''} Lempar kartu teratas ke sini.`;
  return (
    <button
      type="button"
      className="sw-bin"
      data-pos={pos}
      data-axis={pos === 'up' || pos === 'down' ? 'y' : 'x'}
      data-lit={lit ? 'true' : undefined}
      data-full={full ? 'true' : undefined}
      onClick={() => !disabled && onThrow(action)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(action)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}
      onFocus={() => onHover(action)}
      onBlur={() => onHover(null)}
      aria-label={label}
      aria-disabled={disabled}
      style={{ '--tone': v.tone }}
      data-testid={`swipe-bin-${action.id}`}
    >
      <span className="sw-bin-pad" aria-hidden />
      <motion.span
        key={bump}
        className="sw-bin-art"
        initial={bump ? { scale: 1.12, y: 3 } : false}
        animate={{ scale: 1, y: lit ? -4 : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 13 }}
      >
        <svg viewBox="0 0 160 120" className="w-full h-auto block overflow-visible" aria-hidden>
          <ellipse cx="84" cy="108" rx="58" ry="7.5" fill="rgba(0,0,0,0.38)" />
          {lit && <ellipse cx="84" cy="108" rx="64" ry="9.5" fill="none" stroke={v.tone} strokeWidth="1.6" strokeDasharray="5 5" className="wm-march" opacity={armed ? 1 : 0.6} />}
          <Art n={count} tone={v.tone} lit={lit} />
        </svg>
        <span ref={mouthRef} className="sw-mouth" style={{ left: `${(mx / 160) * 100}%`, top: `${(my / 120) * 100}%` }} aria-hidden />
        <AnimatePresence>
          {reject && (
            <motion.span key={reject} className="sw-bin-stamp" initial={{ opacity: 0, scale: 1.6, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -8 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 20 }}>
              Penuh
            </motion.span>
          )}
          {locked && (
            <motion.span key="lock" className="sw-bin-stamp sw-bin-stamp-lock" initial={{ opacity: 0, scale: 1.8, rotate: 10 }} animate={{ opacity: 1, scale: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.05 * (pos === 'left' ? 0 : pos === 'right' ? 1 : pos === 'up' ? 2 : 3) }}>
              Terkunci
            </motion.span>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {floater && (
            <motion.span key={floater.key} className="sw-floater" initial={{ opacity: 0, y: 6 }} animate={{ opacity: [0, 1, 1, 0], y: -34 }} transition={{ duration: 1.6, ease: 'easeOut' }}>
              {floater.chips.length ? (
                floater.chips.map((c) => (
                  <span key={c.id} style={{ color: c.good > 0 ? 'var(--xp-stable)' : c.good < 0 ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
                    {c.text}
                  </span>
                ))
              ) : (
                <span style={{ color: 'var(--xp-ink-2)' }}>tanpa akibat</span>
              )}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.span>
      <span className="sw-bin-label">
        <span className="sw-bin-name">
          <span className="sw-bin-dir xp-mono" aria-hidden>
            {ARROW[pos]}
          </span>
          <span className="sw-bin-text">{action.label}</span>
          {sealed && (count > 0 || pos === 'up' || pos === 'down') && <Lock className="h-3 w-3 flex-none" style={{ color: 'var(--xp-ink-3)' }} aria-hidden />}
        </span>
        <span className="sw-bin-count xp-mono">
          {cap ? (
            <>
              <span className="sw-pips" aria-hidden>
                {Array.from({ length: cap }, (_, i) => (
                  <span key={i} data-on={i < count ? 'true' : undefined} />
                ))}
              </span>
              <span style={{ color: full ? 'var(--xp-caution)' : undefined }}>
                {count}/{cap}
              </span>
            </>
          ) : (
            <span>×{count}</span>
          )}
        </span>
      </span>
    </button>
  );
});
