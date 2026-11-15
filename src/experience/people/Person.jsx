// PLATFORM · a cartoon person (or a small crowd) for any human the content
// names: a stakeholder, the mentor, a crew member, the caller on a card.
// The brain weighs human faces above almost anything else on a screen, so the
// arena shows people often, and they are alive: they breathe, blink, look
// around, wear their mood on their face, preview how a choice lands on them
// (`ghost`), react when it does (nod / shake), wave when they are introduced,
// and move their mouth with their voice-over line.
//
// <Person who={{ name, role, id }} mood={-1..1} ghost={-1..1} size={40} round />
// Looks come from look.js (name, role, honorifics); content never draws.

import { memo, useEffect, useId, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { lookOf, crowdOf, mix } from './look';
import { useMouth } from '../voice/useVoice';
import { whoKey } from '../voice/cast';
import './people.css';

const INK = '#1a1512';
const SHIRT = '#ece3d0';

/** Mood → face: brows and mouth. `talk` 0..2 (lip-flap) wins over the mood mouth. */
function face(m, preview) {
  const v = preview ?? m;
  const brows =
    v > 0.3 ? 'M-11,-108 Q-7,-111.5 -3,-108.5 M3,-108.5 Q7,-111.5 11,-108' : v < -0.55 ? 'M-11,-109.5 L-3.5,-106 M3.5,-106 L11,-109.5' : v < -0.15 ? 'M-11,-106 L-3.5,-109 M3.5,-109 L11,-106' : 'M-11,-107 L-4,-108 M4,-108 L11,-107';
  const mouth = v > 0.6 ? 'big' : v > 0.2 ? 'smile' : v < -0.3 ? 'frown' : 'flat';
  return { brows, mouth };
}
const MOUTH = {
  flat: 'M-5,-89 L5,-89',
  smile: 'M-6.5,-90.5 Q0,-84.5 6.5,-90.5',
  big: 'M-7,-91 Q0,-81 7,-91 Q0,-88 -7,-91 Z',
  frown: 'M-6,-87 Q0,-92 6,-87',
};
const TALK = ['M-5,-89 Q0,-86.5 5,-89', 'M-5,-89.5 Q0,-85.5 5,-89.5 Q0,-88 -5,-89.5 Z', 'M-5.5,-90 Q0,-83 5.5,-90 Q0,-87.5 -5.5,-90 Z'];

function Hair({ L }) {
  if (L.hijab) return null;
  if (L.long)
    return <path d="M-23,-98 C-27,-126 -6,-132 4,-129 C20,-126 27,-114 23,-96 L24,-80 C20,-88 19,-100 16,-108 C6,-114 -8,-114 -16,-108 C-19,-100 -20,-88 -24,-80 Z" fill={L.hair} />;
  return <path d="M-22,-101 C-24,-124 -8,-131 2,-129 C16,-128 25,-118 22,-101 C18,-111 8,-116 -2,-115 C-12,-114 -18,-110 -22,-101 Z" fill={L.hair} />;
}

function Headgear({ L }) {
  switch (L.kit) {
    case 'helmet':
      return (
        <g>
          <path d="M-23,-104 C-24,-133 24,-133 23,-104 Z" fill="#e8a83a" />
          <path d="M-5,-132 L5,-132 L6,-104 L-6,-104 Z" fill="#c98b25" />
          <path d="M-30,-104 L30,-104 C30,-100 -30,-100 -30,-104 Z" fill="#f2bb52" stroke="#b77d1f" strokeWidth="1" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M-22,-105 C-22,-129 22,-129 22,-105 Z" fill={mix(L.coat, '#ffffff', 0.15)} />
          <path d="M6,-107 L34,-103 C34,-100 18,-99 6,-101 Z" fill={mix(L.coat, '#000000', 0.25)} />
        </g>
      );
    case 'headset':
      return (
        <g>
          <path d="M-23,-100 C-24,-134 24,-134 23,-100" fill="none" stroke="#2c2a28" strokeWidth="3.5" />
          <rect x="-28" y="-106" width="8" height="14" rx="3" fill="#2c2a28" />
          <rect x="20" y="-106" width="8" height="14" rx="3" fill="#2c2a28" />
          <path d="M-24,-94 C-22,-84 -14,-82 -6,-84" fill="none" stroke="#2c2a28" strokeWidth="2" />
          <circle cx="-5" cy="-84" r="2.5" fill="#ff5b1f" />
        </g>
      );
    default:
      return null;
  }
}

/** Shoulders, shirt, tie, vest, batik, stethoscope. */
function Body({ L, pat }) {
  const shade = mix(L.coat, '#000000', 0.22);
  return (
    <g>
      <path d="M-52,0 C-52,-40 -44,-62 -22,-71 L22,-71 C44,-62 52,-40 52,0 Z" fill={L.coat} />
      {L.batik && <path d="M-52,0 C-52,-40 -44,-62 -22,-71 L22,-71 C44,-62 52,-40 52,0 Z" fill={`url(#${pat})`} opacity="0.55" />}
      <path d="M0,-71 L22,-71 C44,-62 52,-40 52,0 L0,0 Z" fill="rgba(0,0,0,0.16)" />
      {!L.hijab && <path d="M-13,-71 L0,-48 L13,-71 Z" fill={L.batik ? mix(L.coat, '#ffffff', 0.3) : SHIRT} />}
      {L.tie && !L.hijab && <path d="M-3.5,-66 L3.5,-66 L6,-36 L0,-28 L-6,-36 Z" fill="#7d2f2a" />}
      {L.tie && <path d="M-22,-71 L-6,-50 L-14,-30 Z M22,-71 L6,-50 L14,-30 Z" fill={shade} />}
      {L.vest && (
        <g>
          <path d="M-46,0 C-46,-34 -40,-54 -24,-64 L-10,-40 L-10,0 Z M46,0 C46,-34 40,-54 24,-64 L10,-40 L10,0 Z" fill="#ef7d22" />
          <path d="M-45,-22 L-10,-22 M10,-22 L45,-22" stroke="#e9f03c" strokeWidth="4" />
        </g>
      )}
      {L.kit === 'doctor' && (
        <g fill="none" stroke="#2c2a28" strokeWidth="2.2">
          <path d="M-14,-70 C-20,-48 -4,-38 0,-46 C4,-38 20,-48 14,-70" />
          <circle cx="0" cy="-40" r="3.5" fill="#9aa3a8" />
        </g>
      )}
    </g>
  );
}

/** The head (neck up): skin, hair or hijab, the face with its mood, glasses, headgear. Shared by the bust and the full figure. */
export function Head({ L, m, preview, talk }) {
  const skinShade = mix(L.skin, '#3a2418', 0.25);
  const { brows, mouth } = face(m, preview);
  return (
      <g className={`pp-head${talk >= 0 ? ' pp-talking' : ''}`}>
      {!L.hijab && <rect x="-7" y="-82" width="14" height="13" fill={skinShade} />}
      <ellipse cx="0" cy="-101" rx={L.hijab ? 18 : 21} ry={L.hijab ? 21 : 23} fill={L.skin} />
      <path d="M6,-122 C18,-118 22,-108 21,-98 C20,-88 14,-80 4,-78 C12,-86 14,-100 6,-122 Z" fill="rgba(0,0,0,0.1)" />
      {!L.hijab && <circle cx="-21" cy="-99" r="4" fill={L.skin} />}
      {!L.hijab && <circle cx="21" cy="-99" r="4" fill={skinShade} />}
      {L.hijab && <path d="M-19,-112 C-10,-121 10,-121 19,-112 C10,-116 -10,-116 -19,-112 Z" fill={mix(L.hijab, '#000000', 0.18)} />}
      <Hair L={L} />
      {/* face */}
      <g className="pp-eyes">
        <circle cx="-7" cy="-100" r="2.3" fill={INK} />
        <circle cx="7" cy="-100" r="2.3" fill={INK} />
      </g>
      <path d={brows} stroke={mix(L.hair, INK, 0.3)} strokeWidth="2" strokeLinecap="round" fill="none" className="pp-brows" />
      {(preview ?? m) > 0.4 && (
        <g fill="rgba(222,96,82,0.28)">
          <circle cx="-13" cy="-92" r="3.2" />
          <circle cx="13" cy="-92" r="3.2" />
        </g>
      )}
      {L.beard && <path d="M-12,-90 C-12,-78 12,-78 12,-90 C8,-84 -8,-84 -12,-90 Z" fill={L.hair} />}
      {talk >= 0 ? (
        <path d={TALK[talk]} stroke="#6b3d2c" fill={talk ? '#6b3d2c' : 'none'} strokeWidth="1.6" strokeLinecap="round" />
      ) : (
        <path d={MOUTH[mouth]} stroke="#6b3d2c" fill={mouth === 'big' ? '#6b3d2c' : 'none'} strokeWidth="1.7" strokeLinecap="round" />
      )}
      {(preview ?? m) < -0.6 && <path d="M19,-118 C16,-113 16,-110 19,-109 C22,-110 22,-113 19,-118 Z" fill="#9fd0ea" className="pp-sweat" />}
      {L.glasses && (
        <g fill="none" stroke={INK} strokeWidth="1.7">
          <circle cx="-8" cy="-100" r="6.3" fill="rgba(200,220,255,0.16)" />
          <circle cx="8" cy="-100" r="6.3" fill="rgba(200,220,255,0.16)" />
          <path d="M-1.7,-100 L1.7,-100" />
        </g>
      )}
      <Headgear L={L} />
    </g>
  );
}

/** One person, head-and-shoulders, in a -60..60 × -134..0 box. */
export function Figure({ L, m, preview, talk, wave, react }) {
  const pat = useId().replace(/:/g, '');
  return (
    <g className={`pp-body${react ? ` pp-${react}` : ''}`} style={{ '--pp-d': `${-L.phase * 4}s` }}>
      <defs>
        <pattern id={pat} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="2.5" cy="2.5" r="1.4" fill="#e7cf9a" />
          <path d="M5,7 L9,7" stroke="#e7cf9a" strokeWidth="1" />
        </pattern>
      </defs>
      {L.hijab && <path d="M-27,-100 C-28,-132 28,-132 27,-100 C27,-84 24,-76 38,-66 L-38,-66 C-24,-76 -27,-84 -27,-100 Z" fill={L.hijab} />}
      <Body L={L} pat={pat} />
      {wave && (
        <g className="pp-wave">
          <path d="M34,-52 L50,-92" stroke={L.coat} strokeWidth="13" strokeLinecap="round" />
          <circle cx="51" cy="-96" r="7" fill={L.skin} />
        </g>
      )}
      <Head L={L} m={m} preview={preview} talk={talk} />
    </g>
  );
}

/**
 * The last change of mood as a reaction class (nod when it rose, shake when it
 * fell); `forced` plays one on mount (a figure that appears to react to news).
 */
export function useReaction(m, forced) {
  const prev = useRef(m);
  const [react, setReact] = useState(forced ?? null);
  useEffect(() => {
    if (!forced) return undefined;
    const t = setTimeout(() => setReact(null), 1100);
    return () => clearTimeout(t);
    // once, at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const d = (m ?? 0) - (prev.current ?? 0);
    prev.current = m;
    if (Math.abs(d) < 0.05) return undefined;
    setReact(d > 0 ? 'nod' : 'shake');
    const t = setTimeout(() => setReact(null), 900);
    return () => clearTimeout(t);
  }, [m]);
  return react;
}

/**
 * A person or, for a collective ("Serikat pekerja", "Dewan"), three people.
 * mood: -1..1 · ghost: the mood a choice would leave them with (they show it
 * on their face, faintly, before you commit) · round: clipped to a circle
 * (for rings and chips) · wave: says hello once (introductions) · talking:
 * an open mouth loop when there is no voice clip.
 */
export const Person = memo(function Person({ who, mood = 0, ghost = null, size = 40, round = false, wave = false, talking = false, react: forced = null, index = 0, className = '', title, x, y }) {
  const reduce = useReducedMotion();
  const L = lookOf(who, index);
  const mouth = useMouth(whoKey(who));
  const react = useReaction(mood, forced);
  const talk = mouth >= 0 ? (reduce ? 2 : mouth) : talking ? -2 : -1;
  const clip = useId().replace(/:/g, '');
  const preview = ghost != null && Math.abs(ghost - mood) > 0.04 ? ghost : null;
  const crowd = L.group ? crowdOf(who) : null;
  const box = crowd ? '-92 -150 184 184' : '-67 -142 134 142';
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={round ? (crowd ? '-80 -150 160 160' : '-56 -136 112 112') : box}
      className={`pp ${talking && mouth < 0 ? 'pp-loop' : ''} ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {round && (
        <defs>
          <clipPath id={clip}>
            <circle cx="0" cy={crowd ? -70 : -80} r={crowd ? 80 : 56} />
          </clipPath>
        </defs>
      )}
      <g clipPath={round ? `url(#${clip})` : undefined}>
        {round && <circle cx="0" cy={crowd ? -70 : -80} r={crowd ? 80 : 56} fill="rgba(237,232,221,0.07)" />}
        {crowd ? (
          <g>
            <g transform="translate(-40 -14) scale(0.8)">
              <Figure L={crowd[0]} m={mood} preview={preview} talk={-1} react={react} />
            </g>
            <g transform="translate(40 -12) scale(0.8)">
              <Figure L={crowd[1]} m={mood} preview={preview} talk={-1} react={react} />
            </g>
            <g transform="translate(0 6)">
              <Figure L={crowd[2]} m={mood} preview={preview} talk={talk >= 0 ? talk : -1} react={react} wave={wave} />
            </g>
          </g>
        ) : (
          <Figure L={L} m={mood} preview={preview} talk={talk >= 0 ? talk : talk === -2 ? 1 : -1} react={react} wave={wave} />
        )}
      </g>
    </svg>
  );
});
