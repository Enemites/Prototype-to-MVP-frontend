// PLATFORM · Bot Council — the people and their desks (SVG, 3/4 diorama).
// Every advisor is drawn by the platform from a persona key; content can only
// pick the key. Local coordinates: origin = front-top edge of the desk,
// the figure sits behind it, the banker's lamp on the desk shows confidence.

import { memo, useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { mix } from './paint';
import { useMouth } from '../../voice/useVoice';
import { whoKey } from '../../voice/cast';

const INK = '#1a1512';

/** Hair for personas without headgear: long for presents 'f', short for 'm'
 *  (so the figure matches the voice); without the hint, two cuts seeded by index. */
function Hair({ a }) {
  const long = a.presents ? a.presents === 'f' : a.index % 3 === 1;
  return long ? (
    <path d="M-23,-98 C-27,-126 -6,-132 4,-129 C20,-126 27,-114 23,-96 L24,-80 C20,-88 19,-100 16,-108 C6,-114 -8,-114 -16,-108 C-19,-100 -20,-88 -24,-80 Z" fill={a.hair} />
  ) : (
    <path d="M-22,-101 C-24,-124 -8,-131 2,-129 C16,-128 25,-118 22,-101 C18,-111 8,-116 -2,-115 C-12,-114 -18,-110 -22,-101 Z" fill={a.hair} />
  );
}

/** Head gear and props per persona. */
function Accessory({ a }) {
  switch (a.persona) {
    case 'guardian':
      return (
        <g>
          <path d="M-24,-103 C-25,-134 25,-134 24,-103 Z" fill="#8a857a" />
          <path d="M4,-131 C16,-128 23,-118 24,-103 L12,-103 C12,-116 9,-125 4,-131 Z" fill="rgba(0,0,0,0.2)" />
          <rect x="-28" y="-106" width="56" height="6" rx="3" fill="#a9a395" />
          <rect x="-3" y="-131" width="6" height="26" rx="2" fill="#6d695f" />
        </g>
      );
    case 'builder':
      return (
        <g>
          <path d="M-23,-104 C-24,-133 24,-133 23,-104 Z" fill="#e0a43a" />
          <path d="M-5,-132 L5,-132 L6,-104 L-6,-104 Z" fill="#c98b25" />
          <path d="M-30,-104 L30,-104 C30,-100 -30,-100 -30,-104 Z" fill="#f0b84e" stroke="#b77d1f" strokeWidth="1" />
        </g>
      );
    case 'analyst':
      return (
        <g>
          <Hair a={a} />
          <g fill="none" stroke={INK} strokeWidth="1.8">
            <circle cx="-8" cy="-100" r="6.5" fill="rgba(200,220,255,0.18)" />
            <circle cx="8" cy="-100" r="6.5" fill="rgba(200,220,255,0.18)" />
            <path d="M-1.5,-100 L1.5,-100 M-14.5,-101 L-21,-103 M14.5,-101 L21,-103" />
          </g>
        </g>
      );
    case 'steward':
      return (
        <g>
          <Hair a={a} />
          <path d="M-12,-72 L-1,-67 L-12,-62 Z M12,-72 L1,-67 L12,-62 Z" fill="#7d2f2a" />
          <circle cx="0" cy="-67" r="2.6" fill="#5e211d" />
        </g>
      );
    case 'scout':
      return (
        <g>
          <path d="M-23,-106 C-22,-130 22,-130 23,-106 Z" fill="#5d6e4c" />
          <path d="M8,-108 L34,-104 C34,-101 20,-100 8,-102 Z" fill="#4b5a3d" />
          <rect x="-22" y="-117" width="44" height="6" fill="#33392c" />
          <circle cx="-8" cy="-114" r="5" fill="#9fc2d6" stroke="#33392c" strokeWidth="2" />
          <circle cx="8" cy="-114" r="5" fill="#9fc2d6" stroke="#33392c" strokeWidth="2" />
        </g>
      );
    case 'advocate':
      return (
        <g>
          <Hair a={a} />
          <path d="M-23,-100 C-24,-134 24,-134 23,-100" fill="none" stroke="#2c2a28" strokeWidth="3.5" />
          <rect x="-28" y="-106" width="8" height="14" rx="3" fill="#2c2a28" />
          <rect x="20" y="-106" width="8" height="14" rx="3" fill="#2c2a28" />
          <path d="M-24,-94 C-22,-84 -14,-82 -6,-84" fill="none" stroke="#2c2a28" strokeWidth="2" />
          <circle cx="-5" cy="-84" r="2.5" fill="#ff5b1f" />
        </g>
      );
    case 'strategist':
      return (
        <g>
          <path d="M-26,-112 C-28,-122 28,-122 26,-112 L22,-104 L-22,-104 Z" fill="#3a3f36" />
          <ellipse cx="0" cy="-120" rx="28" ry="6" fill="#4a5045" />
          <rect x="-22" y="-110" width="44" height="6" fill="#26291f" />
          <path d="M-22,-104 C-12,-97 12,-97 22,-104 Z" fill="#1d1f19" />
          <circle cx="0" cy="-113" r="3.6" fill="#d9b25a" />
        </g>
      );
    case 'skeptic':
      return (
        <g>
          <Hair a={a} />
          {a.presents !== 'f' && <path d="M-12,-90 C-12,-74 12,-74 12,-90 C8,-84 -8,-84 -12,-90 Z" fill={a.hair} />}
          <g fill="none" stroke={INK} strokeWidth="1.8">
            <rect x="-15" y="-106" width="12" height="10" rx="2" />
            <rect x="3" y="-106" width="12" height="10" rx="2" />
            <path d="M-3,-101 L3,-101" />
          </g>
          <path d="M3,-112 L14,-116" stroke={INK} strokeWidth="1.8" />
        </g>
      );
    default:
      return <Hair a={a} />;
  }
}

/** Mouth shapes: closed · half open · open. */
const MOUTH = ['M-5,-89 Q0,-86.5 5,-89', 'M-5,-89 Q0,-86 5,-89 Q0,-88 -5,-89 Z', 'M-5,-89 Q0,-84 5,-89 Q0,-87 -5,-89 Z'];

/**
 * The face. While this advisor's voice line plays, the mouth follows the clip
 * (lip-flap); only this small group re-renders at the flap rate. Without a
 * voice (off, or no clip) the selected advisor keeps the old talk loop; once
 * their line has been heard they listen with a closed mouth.
 */
function Face({ a, speaking }) {
  const m = useMouth(whoKey(a));
  const reduce = useReducedMotion();
  const voiced = m >= 0;
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (voiced) setHeard(true);
  }, [voiced]);
  useEffect(() => {
    if (!speaking) setHeard(false);
  }, [speaking]);
  const loop = speaking && !voiced && !heard;
  // reduced motion: no flapping, a still open mouth while the line plays (as before)
  const shape = voiced ? (reduce ? 2 : m) : loop ? 2 : 0;
  return (
    <g className={loop ? 'bc-talk' : undefined}>
      <circle cx="-7" cy="-100" r="2.2" fill={INK} />
      <circle cx="7" cy="-100" r="2.2" fill={INK} />
      <path d="M-11,-107 L-4,-108 M4,-108 L11,-107" stroke={mix(a.hair, INK, 0.3)} strokeWidth="2" strokeLinecap="round" />
      <path d={MOUTH[shape]} stroke="#6b3d2c" fill={shape ? '#6b3d2c' : 'none'} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  );
}

/** One advisor behind a desk. `look` is -1..1 (where the eyes point). */
export const Advisor = memo(function Advisor({ a, x, y, s, hw, lamp, state, speaking, delay = 0 }) {
  const off = state === 'rejected';
  const skinShade = mix(a.skin, '#3a2418', 0.25);
  const lit = Math.max(0, Math.min(1, lamp));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* chair */}
      <rect x="-44" y="-152" width="88" height="142" rx="22" fill="#18120f" stroke="rgba(237,232,221,0.07)" />
      <rect x="-36" y="-144" width="72" height="120" rx="16" fill={mix('#3b2520', '#1d1714', 0.35)} />
      {/* the person */}
      <g className={`bc-figure ${off ? 'is-off' : ''} ${state === 'selected' || state === 'followed' ? 'is-up' : ''}`} style={{ '--d': `${delay}s` }}>
        <g className="bc-breathe" style={{ animationDelay: `${delay}s` }}>
          <path d="M-50,-12 C-50,-46 -42,-64 -22,-71 L22,-71 C42,-64 50,-46 50,-12 Z" fill={a.coat} />
          <path d="M0,-71 L22,-71 C42,-64 50,-46 50,-12 L0,-12 Z" fill="rgba(0,0,0,0.18)" />
          <path d="M-13,-71 L0,-46 L13,-71 Z" fill="#e9e0cd" />
          <path d="M-22,-71 L-5,-50 L-14,-34 Z" fill="rgba(0,0,0,0.24)" />
          <path d="M22,-71 L5,-50 L14,-34 Z" fill="rgba(0,0,0,0.3)" />
          <rect x="-7" y="-82" width="14" height="13" fill={skinShade} />
          <ellipse cx="0" cy="-101" rx="21" ry="23" fill={a.skin} />
          <path d="M6,-122 C18,-118 22,-108 21,-98 C20,-88 14,-80 4,-78 C12,-86 14,-100 6,-122 Z" fill="rgba(0,0,0,0.12)" />
          <circle cx="-21" cy="-99" r="4" fill={a.skin} />
          <circle cx="21" cy="-99" r="4" fill={skinShade} />
          {/* face */}
          <Face a={a} speaking={speaking} />
          <Accessory a={a} />
        </g>
        {/* arms resting on the desk */}
        <rect x="-50" y="-26" width="38" height="14" rx="7" fill={mix(a.coat, '#000000', 0.15)} />
        <rect x="12" y="-26" width="38" height="14" rx="7" fill={mix(a.coat, '#000000', 0.25)} />
        <ellipse cx="-12" cy="-17" rx="7.5" ry="5.5" fill={a.skin} />
        <ellipse cx="12" cy="-17" rx="7.5" ry="5.5" fill={skinShade} />
      </g>
      {/* lamp light falling on the person */}
      <ellipse cx={hw > 78 ? hw - 26 : hw - 16} cy="-60" rx="70" ry="76" fill="url(#bc-warm)" opacity={off ? 0 : 0.12 + lit * 0.5} style={{ transition: 'opacity 0.6s' }} pointerEvents="none" />
    </g>
  );
});

/** The desk in front of an advisor: top, front, track record, lamp. The name
 *  plaque is an HTML layer (Chamber) so it stays readable on phones. */
export const Desk = memo(function Desk({ a, x, y, s, hw, lamp, state, narrow, showTrack, Icon }) {
  const off = state === 'rejected';
  const lit = off ? 0 : Math.max(0, Math.min(1, lamp));
  const t = a.track;
  const roomy = hw > 78;
  const lampX = hw - (roomy ? 26 : 16);
  const coinX = -hw + (roomy ? 60 : 12);
  const coins = t && t.total > 0 ? Math.min(t.total, Math.max(3, Math.floor((lampX - 18 - coinX) / 7.5))) : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* desk top */}
      <path d={`M${-hw},0 L${hw},0 L${hw - 7},-17 L${-hw + 7},-17 Z`} fill="#6b513e" />
      <path d={`M${-hw + 7},-17 L${hw - 7},-17`} stroke="#8d6d52" strokeWidth="1.2" />
      <ellipse cx={lampX} cy="-8" rx="34" ry="8" fill="#ffd27d" opacity={lit * 0.4} style={{ transition: 'opacity 0.6s' }} />
      {roomy && (
        <g>
          <path d={`M${-hw + 20},-4 L${-hw + 50},-4 L${-hw + 46},-14 L${-hw + 18},-14 Z`} fill="#d9d1bf" opacity="0.85" />
          <path d={`M${-hw + 24},-7 L${-hw + 44},-7 M${-hw + 23},-10 L${-hw + 40},-10`} stroke="rgba(26,25,21,0.35)" strokeWidth="0.8" />
        </g>
      )}
      {/* track record: coins, mint = a right call, ember = a wrong one */}
      {showTrack && coins > 0 && (
        <g>
          {Array.from({ length: coins }, (_, k) => (
            <g key={k} transform={`translate(${coinX + k * 7.5} -8)`}>
              <ellipse rx="3.3" ry="2" cy="1.3" fill="rgba(0,0,0,0.4)" />
              <ellipse rx="3.3" ry="2" fill={k < Math.round((t.right / t.total) * coins) ? '#62ffb6' : '#ff5b1f'} opacity={off ? 0.3 : 0.9} />
            </g>
          ))}
        </g>
      )}
      {/* banker's lamp: brightness = confidence */}
      <g transform={`translate(${lampX} -12)`}>
        <ellipse cx="0" cy="0" rx="9" ry="3" fill="#4a3a2a" />
        <rect x="-1.2" y="-22" width="2.4" height="22" fill="#b89a5e" />
        <path d="M-15,-22 C-15,-33 15,-33 15,-22 Z" fill={off ? '#2c3a30' : '#3e6b4f'} />
        <path d="M-15,-22 L15,-22" stroke="#d7b46a" strokeWidth="1.4" />
        <ellipse cx="0" cy="-21" rx="12" ry="3" fill="#ffe2a0" opacity={lit} style={{ transition: 'opacity 0.6s' }} className={state === 'challenged' ? 'wm-flicker' : undefined} />
      </g>
      {/* desk front */}
      <rect x={-hw} y="0" width={hw * 2} height="46" fill="#3c2d23" />
      <rect x={-hw} y="0" width={hw * 2} height="3" fill="#2a1f18" />
      <rect x={-hw + 8} y="8" width={hw * 2 - 16} height="31" rx="3" fill="none" stroke="rgba(0,0,0,0.28)" />
      <rect x={-hw} y="40" width={hw * 2} height="6" fill="#2a1f18" />
      {!narrow && Icon && roomy && (
        <g transform={`translate(${-hw + 22} 23)`}>
          <circle r="10" fill="#2a1f18" stroke="#8d6d52" strokeWidth="1" />
          <Icon x={-6} y={-6} width={12} height={12} color="#d7b46a" strokeWidth={2.2} />
        </g>
      )}
    </g>
  );
});
