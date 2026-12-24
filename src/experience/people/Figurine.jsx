// PLATFORM · a whole person, standing in a pose: the big, contextual human of
// a scene (see Scene.jsx). The small profile (Person) tells you at a glance
// "these are people"; this one is there to be looked at: big enough to
// carry a gesture, in a place that matches the situation.
//
// Drawn in a box x -90..90, y -340..0 (feet on y = 0). The upper body is the
// same bust as Person (shoulders, head, face, mood, lip-flap), lifted onto
// hips and legs, with two arms posed by `pose`.

import { memo } from 'react';
import { lookOf, mix } from './look';
import { Figure, useReaction } from './Person';
import { useMouth } from '../voice/useVoice';
import { whoKey } from '../voice/cast';
import './people.css';

const LIFT = 120; // the bust's bottom edge (its y = 0) sits on the hips

// [elbow, hand] for the left and right arm, in figure coordinates; shoulders at (±40, -182)
const IDLE_L = [[-50, -140], [-47, -104]];
const IDLE_R = [[50, -140], [47, -104]];
export const POSES = {
  idle: { l: IDLE_L, r: IDLE_R },
  crossed: { l: [[-46, -140], [22, -150]], r: [[46, -138], [-20, -146]] },
  point: { l: IDLE_L, r: [[66, -168], [100, -184]] },
  phone: { l: IDLE_L, r: [[54, -150], [24, -226]] },
  cheer: { l: [[-60, -214], [-50, -252]], r: [[60, -214], [50, -252]] },
  worry: { l: [[-56, -200], [-22, -238]], r: [[56, -200], [22, -238]] },
  sign: { l: [[-42, -206], [-10, -238]], r: [[42, -206], [10, -238]] },
  megaphone: { l: IDLE_L, r: [[56, -170], [30, -214]] },
  clipboard: { l: [[-46, -140], [-6, -150]], r: [[46, -140], [10, -152]] },
  shrug: { l: [[-58, -150], [-82, -164]], r: [[58, -150], [82, -164]] },
  desk: { l: [[-52, -150], [-26, -120]], r: [[52, -150], [26, -120]] },
  talk: { l: IDLE_L, r: [[60, -150], [76, -180]] },
  wave: { l: IDLE_L, r: [[62, -204], [66, -250]] },
  walk: { l: [[-48, -140], [-38, -104]], r: [[48, -140], [56, -108]] },
};

function Arm({ from, elbow, hand, coat, skin, className }) {
  return (
    <g className={className}>
      <path d={`M${from[0]},${from[1]} L${elbow[0]},${elbow[1]} L${hand[0]},${hand[1]}`} fill="none" stroke={coat} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hand[0]} cy={hand[1]} r="7.5" fill={skin} />
    </g>
  );
}

/** What a pose holds: a phone, a placard, a megaphone, a clipboard. */
function Prop({ pose, sign, flip }) {
  switch (pose) {
    case 'phone':
      return <rect x="16" y="-244" width="11" height="20" rx="2.5" fill="#22201d" stroke="#5c574f" strokeWidth="1" />;
    case 'sign':
      return (
        <g className="pp-sign">
          <rect x="-2" y="-306" width="4" height="74" fill="#8a6a45" />
          <rect x="-56" y="-344" width="112" height="44" rx="3" fill="#efe6d3" stroke="#3a2e22" strokeWidth="2" />
          <text x="0" y="-315" textAnchor="middle" fontFamily="var(--xp-display, Archivo, sans-serif)" fontWeight="900" fontSize="17" fill="#b5321f" transform={flip ? 'scale(-1 1)' : undefined}>
            {sign ?? 'DENGAR KAMI'}
          </text>
        </g>
      );
    case 'megaphone':
      return (
        <g className="pp-place" transform="translate(30 -214) rotate(-18)">
          <path d="M0,-6 L34,-18 L34,18 L0,6 Z" fill="#e9e2d2" stroke="#3a2e22" strokeWidth="1.5" />
          <rect x="-6" y="-6" width="8" height="12" rx="2" fill="#c43a28" />
        </g>
      );
    case 'clipboard':
      return (
        <g>
          <rect x="-34" y="-186" width="38" height="50" rx="3" fill="#b08d57" />
          <rect x="-30" y="-180" width="30" height="40" fill="#f3ecdf" />
          <path d="M-26,-170 L-6,-170 M-26,-162 L-8,-162 M-26,-154 L-10,-154" stroke="#7d756a" strokeWidth="1.6" />
        </g>
      );
    default:
      return null;
  }
}

function Legs({ L, pose }) {
  const trouser = L.kit === 'helmet' || L.vest ? '#2f3540' : mix(L.coat, '#15130f', 0.55);
  const skirt = L.presents === 'f' && (L.hijab || L.long);
  const walk = pose === 'walk';
  return (
    <g>
      {skirt ? (
        <path d="M-34,-122 L34,-122 L42,-12 L-42,-12 Z" fill={mix(L.coat, '#2a2420', 0.35)} />
      ) : (
        <>
          <path className={walk ? 'pp-step-l' : undefined} d="M-34,-124 L-4,-124 L-8,-12 L-30,-12 Z" fill={trouser} />
          <path className={walk ? 'pp-step-r' : undefined} d="M4,-124 L34,-124 L30,-12 L8,-12 Z" fill={mix(trouser, '#000000', 0.18)} />
        </>
      )}
      <rect x="-36" y="-128" width="72" height="9" rx="3" fill={mix(L.coat, '#000000', 0.35)} />
      <ellipse cx="-20" cy="-6" rx="14" ry="6.5" fill="#1d1a17" className={walk ? 'pp-step-l' : undefined} />
      <ellipse cx="20" cy="-6" rx="14" ry="6.5" fill="#24201c" className={walk ? 'pp-step-r' : undefined} />
    </g>
  );
}

/**
 * A whole person. who / mood / ghost / talking as Person; pose (see POSES);
 * sign: the placard's words; flip: faces left; react: 'nod' | 'shake' once;
 * look: a given look (a crowd member) instead of the one derived from who.
 * Renders a <g> (use inside an SVG scene), feet at the origin.
 */
export const Figurine = memo(function Figurine({ who, look = null, mood = 0, ghost = null, pose = 'idle', sign, flip = false, talking = false, react: forced = null, index = 0 }) {
  const L = look ?? lookOf(who, index);
  const mouth = useMouth(whoKey(who));
  const react = useReaction(mood, forced);
  const talk = mouth >= 0 ? mouth : talking ? 1 : -1;
  const preview = ghost != null && Math.abs(ghost - mood) > 0.04 ? ghost : null;
  const P = POSES[pose] ?? POSES.idle;
  const coat = mix(L.coat, '#000000', 0.12);
  const armCls = `pp-arm pp-arm-${pose}`;
  return (
    <g transform={flip ? 'scale(-1 1)' : undefined} className={`pp-place pp-fig pp-pose-${pose}`} style={{ '--pp-d': `${-L.phase * 4}s` }}>
      <ellipse cx="0" cy="-2" rx="46" ry="8" fill="rgba(0,0,0,0.32)" />
      <Legs L={L} pose={pose} />
      {/* arms that pass behind the body (hands at the sides) go first */}
      {pose === 'idle' || pose === 'walk' || pose === 'shrug' ? (
        <>
          <Arm from={[-40, -182]} elbow={P.l[0]} hand={P.l[1]} coat={coat} skin={L.skin} className={`${armCls} pp-arm-l`} />
          <Arm from={[40, -182]} elbow={P.r[0]} hand={P.r[1]} coat={coat} skin={L.skin} className={`${armCls} pp-arm-r`} />
        </>
      ) : null}
      <g className="pp-place" transform={`translate(0 ${-LIFT})`}>
        <Figure L={L} m={mood} preview={preview} talk={talk} react={react} />
      </g>
      {pose === 'idle' || pose === 'walk' || pose === 'shrug' ? null : (
        <g className={`pp-hands pp-hands-${pose}`}>
          {/* a placard or a clipboard is held in front of the body, under the hands */}
          {(pose === 'sign' || pose === 'clipboard') && <Prop pose={pose} sign={sign} flip={flip} />}
          <Arm from={[-40, -182]} elbow={P.l[0]} hand={P.l[1]} coat={coat} skin={L.skin} className={`${armCls} pp-arm-l`} />
          <Arm from={[40, -182]} elbow={P.r[0]} hand={P.r[1]} coat={coat} skin={L.skin} className={`${armCls} pp-arm-r`} />
          {/* a phone or a megaphone sits over the hand */}
          {(pose === 'phone' || pose === 'megaphone') && <Prop pose={pose} />}
        </g>
      )}
      {pose === 'point' && <path d="M100,-184 L114,-190" stroke={L.skin} strokeWidth="5" strokeLinecap="round" />}
    </g>
  );
});
