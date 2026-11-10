// PLATFORM · things standing on the board.
//
// Actors are illustrated 3/4 figures picked by key (team, hq, bot, vehicle,
// server, rival, crowd, depot, station). Their state is read from the board:
//   ok        lights on, rotors turning
//   strained  windows flicker, amber LEDs (an open signal sits on them)
//   down      lights out, meeples tipped over, truck stuck, dark smoke
// Signals are SimCity-style bubbles (on an actor) or bubbles on a beacon post
// (on a zone). Tokens land as board-game chips. Colour is kept for trouble,
// opportunity and the ghost — the rest is the little world itself.

import { memo } from 'react';
import { AlertTriangle, Ban, Sparkles, Search, Hourglass, Link2, Flame, Check, HelpCircle, X, Shield, ChevronsUp, Scissors } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { Box, Cyl, Smoke, Windows, palette, mix, LIGHT, TONE } from './Diorama';

export const SIDE = {
  own: { body: '#e6dccb', shade: '#b9ad97', flag: '#ede8dd' },
  ally: { body: '#b8c6e4', shade: '#8796b8', flag: '#8fb3ff' },
  neutral: { body: '#cbbd9c', shade: '#9e9176', flag: '#d8c9a9' },
  rival: { body: '#5b3a30', shade: '#3a2520', flag: '#ff5b1f' },
};
export const SIDE_LABEL = { own: 'pihak kita', ally: 'sekutu', neutral: 'netral', rival: 'lawan' };

export const KIND = {
  warning: { I: AlertTriangle, label: 'peringatan' },
  blocker: { I: Ban, label: 'penghambat' },
  opportunity: { I: Sparkles, label: 'peluang' },
  clue: { I: Search, label: 'petunjuk' },
  pending: { I: Hourglass, label: 'peristiwa datang' },
  dependency: { I: Link2, label: 'ketergantungan' },
  pressure: { I: Flame, label: 'penanda tekanan' },
};
export const SKINS = ['team', 'hq', 'bot', 'vehicle', 'server', 'rival', 'crowd', 'depot', 'station'];

export function signalTone(g, st) {
  if (st?.status === 'landed') return 'bad';
  if (st?.status === 'resolved') return 'good';
  if (g.kind === 'opportunity') return 'gold';
  if (g.kind === 'clue' || g.kind === 'dependency') return (g.severity ?? 1) >= 3 ? 'bad' : 'info';
  const sev = g.severity ?? 1;
  return sev >= 3 ? 'bad' : sev === 2 ? 'warn' : 'info';
}

/* ── meeple: the board-game person ───────────────────────────────────── */
function Meeple({ x, y, s = 1, tint, down, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="0.5" rx="10" ry="3.6" fill="rgba(0,0,0,0.3)" />
      <g style={{ transform: down ? 'rotate(78deg) translate(-4px, -8px)' : 'none', transformOrigin: '0px 0px', transition: 'transform 0.6s cubic-bezier(.3,1.6,.5,1)', transitionDelay: `${delay}s` }}>
        <path d="M-9,0 L-4,-12 L-10,-15 Q-11.5,-19.5 -6,-19.5 L6,-19.5 Q11.5,-19.5 10,-15 L4,-12 L9,0 L2.2,0 L0,-5 L-2.2,0 Z" fill={tint.body} stroke="rgba(10,10,9,0.35)" strokeWidth="0.6" />
        <path d="M1,-19.5 L6,-19.5 Q11.5,-19.5 10,-15 L4,-12 L9,0 L2.2,0 L1,-3 Z" fill={tint.shade} opacity="0.55" />
        <circle cx="0" cy="-24.5" r="5" fill={tint.body} stroke="rgba(10,10,9,0.35)" strokeWidth="0.6" />
        <circle cx="1.6" cy="-24" r="3.4" fill={tint.shade} opacity="0.4" />
      </g>
    </g>
  );
}

/* ── actor skins ─────────────────────────────────────────────────────── */
export const ActorSkin = memo(function ActorSkin({ skin, side = 'own', state = 'ok', night, shielded }) {
  const c = palette(night);
  const tint = SIDE[side] ?? SIDE.own;
  const down = state === 'down';
  const strained = state === 'strained';
  const lit = down ? 0 : strained ? 0.55 : 0.9;
  const led = down ? '#2a2c31' : strained ? TONE.warn : TONE.good;
  switch (skin) {
    case 'hq':
      return (
        <g>
          <ellipse cx="4" cy="1" rx="34" ry="7" fill="rgba(0,0,0,0.3)" />
          {lit > 0 && <ellipse cx="0" cy="-16" rx="40" ry="26" fill="url(#mb-glow-warm)" opacity={lit * (0.1 + 0.4 * night)} />}
          <Box x={-26} y={-40} w={36} h={40} d={12} c={c} win={{ rows: 5, cols: 5 }} lit={lit} flick={strained} />
          <Box x={12} y={-22} w={16} h={22} d={8} c={c} win={{ rows: 2, cols: 2 }} lit={lit} />
          <rect x={-12} y={-9} width="8" height="9" fill={c.dark} />
          <line x1={-20} y1={-40} x2={-20} y2={-66} stroke={c.steel} strokeWidth="1.3" />
          <rect x={-20} y={-66} width="14" height="8" fill={down ? c.off : tint.flag} className={down ? undefined : 'wm-flag'} />
        </g>
      );
    case 'bot':
      return (
        <g>
          <ellipse cx="0" cy="1" rx="22" ry="5" fill="rgba(0,0,0,0.3)" />
          <rect x="-17" y="-8" width="34" height="9" rx="4.5" fill={c.dark} />
          {[-11, -4, 4, 11].map((wx) => (
            <circle key={wx} cx={wx} cy="-3.5" r="2.6" fill={c.metal} />
          ))}
          <Box x={-13} y={-30} w={24} h={22} d={9} c={c} fill={down ? c.off : mix('#9a9384', '#4a4e57', night)} />
          <rect x="-10" y="-26" width="18" height="8" rx="2.5" fill={down ? '#1b1d21' : strained ? TONE.warn : TONE.info} opacity={down ? 1 : 0.85} />
          {!down && <circle cx={strained ? -3 : 2} cy="-22" r="1.8" fill="#0d0d0c" className="mb-scan-eye" />}
          <line x1="-1" y1="-39" x2="-1" y2="-50" stroke={c.steel} strokeWidth="1.3" />
          <circle cx="-1" cy="-51" r="2.4" fill={down ? c.off : strained ? TONE.warn : TONE.bad} className={down ? undefined : 'wm-blink'} />
          {strained && <Smoke x={6} y={-38} o={0.25} n={2} r={3} color="#9a958a" />}
        </g>
      );
    case 'vehicle':
      return (
        <g style={{ transform: down ? 'rotate(-7deg)' : 'none', transformOrigin: '0px 0px', transition: 'transform 0.5s' }}>
          <ellipse cx="0" cy="1" rx="32" ry="6" fill="rgba(0,0,0,0.3)" />
          {down && <ellipse cx="0" cy="2" rx="36" ry="7" fill={c.water} opacity="0.75" />}
          <Box x={-28} y={-26} w={32} h={21} d={10} c={c} fill={mix('#9b8a68', '#46423b', night)} roof={mix('#b3a27c', '#55504a', night)} />
          <path d="M-24,-22 H0 M-24,-15 H0" stroke="rgba(0,0,0,0.18)" />
          <Box x={4} y={-19} w={15} h={14} d={8} c={c} fill={mix(tint.body, '#3a3d44', night * 0.8)} />
          <rect x="8" y="-17" width="9" height="6" fill={night > 0.3 ? LIGHT : c.dark} opacity={night > 0.3 ? 0.6 : 0.85} />
          {[-20, -6, 12].map((wx) => (
            <g key={wx}>
              <circle cx={wx} cy="-2" r="4.6" fill="#16171a" />
              <circle cx={wx} cy="-2" r="1.6" fill={c.steel} />
            </g>
          ))}
          {night > 0.25 && !down && <path d="M20,-9 L44,-15 L44,0 Z" fill="#fff4cf" opacity={0.18 * night} />}
          {down && <circle cx="20" cy="-12" r="2.2" fill={TONE.warn} className="wm-blink" />}
        </g>
      );
    case 'server':
      return (
        <g>
          <ellipse cx="0" cy="1" rx="28" ry="6" fill="rgba(0,0,0,0.3)" />
          {[
            [-24, -48, 48],
            [0, -40, 40],
          ].map(([rx, ry, rh], k) => (
            <g key={k}>
              <Box x={rx} y={ry} w={20} h={rh} d={10} c={c} />
              {Array.from({ length: Math.floor(rh / 7) * 2 }, (_, j) => (
                <circle key={j} cx={rx + 6 + (j % 2) * 8} cy={ry + 6 + Math.floor(j / 2) * 7} r="1.7" fill={led} className={down ? undefined : 'wm-blink'} style={{ animationDelay: `${((j * 7 + k * 3) % 9) * 0.17}s` }} />
              ))}
            </g>
          ))}
          <g transform="translate(-10 -56)">
            <circle r="4.5" fill={c.dark} stroke={c.steel} strokeWidth="0.8" />
            <g className={down ? undefined : 'wm-spin'} style={{ animationDuration: strained ? '0.4s' : '0.9s' }}>
              <line x1="-4" y1="0" x2="4" y2="0" stroke={c.steel} />
              <line x1="0" y1="-4" x2="0" y2="4" stroke={c.steel} />
            </g>
          </g>
        </g>
      );
    case 'rival':
      return (
        <g>
          <ellipse cx="0" cy="1" rx="28" ry="6" fill="rgba(0,0,0,0.32)" />
          <Box x={-18} y={-42} w={30} h={42} d={10} c={c} fill={mix('#3a2c27', '#1a1617', night)} roof={mix('#4a3830', '#221c1c', night)} />
          {[-18, -10, -2, 6].map((bx) => (
            <rect key={bx} x={bx} y={-48} width="5" height="6" fill={mix('#3a2c27', '#1a1617', night)} />
          ))}
          <rect x="-7" y="-30" width="8" height="5" rx="1" fill={down ? c.dark : TONE.bad} opacity={down ? 1 : 0.9} className={down ? undefined : 'mb-glow-slow'} />
          <rect x="-7" y="-10" width="8" height="10" fill="#0d0b0a" />
          <line x1="8" y1="-48" x2="8" y2="-72" stroke={c.steel} strokeWidth="1.3" />
          <path d="M8,-72 L24,-68 L8,-63 Z" fill={down ? c.off : TONE.bad} className={down ? undefined : 'wm-flag'} />
          {!down && <Smoke x={-12} y={-50} o={0.3} n={2} r={4} color="#5a514a" />}
        </g>
      );
    case 'crowd': {
      const hs = [
        [-30, -12],
        [-18, -20],
        [-6, -10],
        [6, -22],
        [16, -12],
        [26, -20],
        [-24, -2],
        [-10, -2],
        [4, -2],
        [18, -2],
      ];
      return (
        <g>
          <ellipse cx="0" cy="1" rx="38" ry="7" fill="rgba(0,0,0,0.28)" />
          {lit > 0 && <ellipse cx="0" cy="-10" rx="44" ry="22" fill="url(#mb-glow-warm)" opacity={lit * (0.12 + 0.45 * night)} />}
          {hs.map(([hx, hy], i) => {
            const on = (i * 37) % 10 < lit * 10;
            return (
              <g key={i}>
                <rect x={hx} y={hy - 7} width="10" height="8" fill={c.wall} />
                <polygon points={`${hx - 1},${hy - 7} ${hx + 5},${hy - 12} ${hx + 11},${hy - 7}`} fill={c.roof} />
                <rect x={hx + 3.5} y={hy - 5} width="3" height="3.4" fill={on ? LIGHT : c.dark} opacity={on ? 0.55 + night * 0.45 : 1} className={on && strained && i % 3 === 0 ? 'wm-flicker wm-house' : 'wm-house'} />
              </g>
            );
          })}
        </g>
      );
    }
    case 'depot':
      return (
        <g>
          <ellipse cx="2" cy="1" rx="34" ry="6" fill="rgba(0,0,0,0.3)" />
          <Box x={-30} y={-28} w={42} h={28} d={12} c={c} saw win={{ rows: 1, cols: 6 }} lit={lit} flick={strained} />
          <rect x={-14} y={-13} width="12" height="13" fill={c.dark} />
          <Box x={15} y={-10} w={10} h={10} d={5} c={c} fill={mix('#8a6d4a', '#3a3229', night)} />
          <Box x={15} y={-19} w={9} h={8} d={4} c={c} fill={mix('#7a5f40', '#332c25', night)} />
        </g>
      );
    case 'station':
      return (
        <g>
          <ellipse cx="0" cy="1" rx="26" ry="5.5" fill="rgba(0,0,0,0.3)" />
          <Box x={-2} y={-15} w={20} h={15} d={8} c={c} win={{ rows: 1, cols: 3 }} lit={lit} />
          <path d="M-18,0 L-14,-46 L-10,0 M-17,-14 H-11 M-16,-28 H-12" stroke={c.steel} strokeWidth="1.3" fill="none" />
          <g transform="translate(-14 -50)">
            <g className={down ? undefined : 'wm-spin'} style={{ animationDuration: '3.2s' }}>
              <ellipse rx="10" ry="4" fill={c.steel} />
              <line x1="0" y1="0" x2="0" y2="-6" stroke={c.steel} />
            </g>
          </g>
          <circle cx="-14" cy="-47" r="1.8" fill={down ? c.off : TONE.bad} className={down ? undefined : 'wm-blink'} />
        </g>
      );
    case 'team':
    default:
      return (
        <g>
          <ellipse cx="0" cy="2" rx="30" ry="7" fill="rgba(0,0,0,0.22)" />
          <ellipse cx="0" cy="0" rx="27" ry="6" fill={mix('#4a433b', '#22242a', night)} />
          <Meeple x={-15} y={-2} s={0.9} tint={tint} down={down} delay={0.05} />
          <Meeple x={15} y={-2} s={0.9} tint={tint} down={down} delay={0.12} />
          <Meeple x={0} y={3} s={1.05} tint={tint} down={down} />
          {strained && (
            <g className="wm-bob">
              <path d="M7,-32 q2,-4 3,-6 q1,2 3,6 a3,3 0 0 1 -6,0 z" fill={TONE.info} opacity="0.9" />
            </g>
          )}
        </g>
      );
  }
});

/* ── issue bubble (SimCity) ──────────────────────────────────────────── */
export function Bubble({ g, st, focus, ghost, size = 1, eta }) {
  const tone = signalTone(g, st);
  const color = TONE[tone];
  const hidden = st?.hidden;
  const resolved = st?.status === 'resolved';
  const landed = st?.status === 'landed';
  const missed = st?.status === 'missed';
  const I = hidden ? HelpCircle : landed ? Flame : resolved ? Check : missed ? X : KIND[g.kind]?.I ?? AlertTriangle;
  const w = 30;
  if (resolved || missed) {
    return (
      <g transform={`scale(${size})`} className="wm-pop">
        <circle cy="-12" r="10" fill={missed ? '#3a3631' : '#163a2a'} stroke={missed ? 'rgba(237,232,221,0.3)' : TONE.good} strokeWidth="1.6" />
        <I x={-6} y={-18} width={12} height={12} color={missed ? 'rgba(237,232,221,0.55)' : TONE.good} strokeWidth={3} />
      </g>
    );
  }
  return (
    <g transform={`scale(${size * (focus ? 1.18 : 1)})`}>
      {focus && <circle cy="-15" r="25" fill="none" stroke="#fff1cf" strokeWidth="1.6" className="mb-ping" />}
      <g className={landed ? undefined : 'wm-bob'}>
        <path
          d={`M${-w / 2},-28 h${w} a5,5 0 0 1 5,5 v15 a5,5 0 0 1 -5,5 h${-w / 2 + 6} l-6,7 l-6,-7 h${-w / 2 + 6} a5,5 0 0 1 -5,-5 v-15 a5,5 0 0 1 5,-5 z`}
          fill={landed ? '#ff5b1f' : '#ece6d8'}
          stroke={hidden ? 'rgba(237,232,221,0.7)' : color}
          strokeWidth={focus ? 2.4 : 1.8}
          strokeDasharray={hidden ? '3 3' : undefined}
          opacity={hidden ? 0.88 : 1}
        />
        <I x={-8} y={-23.5} width={16} height={16} color={landed ? '#1a1915' : hidden ? '#6b6559' : color === TONE.gold ? '#a8781a' : color === TONE.info ? '#3b63c4' : color === TONE.warn ? '#b07800' : color} strokeWidth={2.4} />
        {eta != null && eta > 0 && (
          <g transform="translate(18 -27)">
            <circle r="8.5" fill="#0d0d0c" stroke={eta <= 1 ? TONE.bad : TONE.warn} strokeWidth="1.5" />
            <text textAnchor="middle" y="3.6" className="mod-mono" fontSize="10.5" fontWeight="600" fill={eta <= 1 ? TONE.bad : TONE.warn}>
              {eta}
            </text>
          </g>
        )}
        {ghost && (
          <g transform="translate(-19 -27)">
            <circle r="8" fill="#0d0d0c" stroke={TONE.info} strokeWidth="1.5" strokeDasharray="2 2" />
            <Check x={-5} y={-5} width={10} height={10} color={TONE.info} strokeWidth={3} />
          </g>
        )}
      </g>
      {landed && <circle cy="-15" r="18" fill="none" stroke={TONE.bad} strokeWidth="2" className="th-ping" />}
    </g>
  );
}

/* ── a zone-level signal stands on a beacon post ─────────────────────── */
export function Beacon({ g, st, night }) {
  const c = palette(night);
  const tone = signalTone(g, st);
  const color = TONE[tone];
  const hidden = st?.hidden;
  const off = st?.status === 'resolved' || st?.status === 'missed';
  return (
    <g>
      <ellipse cx="0" cy="1" rx="14" ry="4" fill="rgba(0,0,0,0.3)" />
      {hidden && (
        <g className="mb-fog">
          {[
            [-14, -14, 16],
            [10, -18, 18],
            [-2, -30, 20],
            [14, -6, 12],
          ].map(([fx, fy, fr], i) => (
            <circle key={i} cx={fx} cy={fy} r={fr} fill="url(#mb-fog)" />
          ))}
        </g>
      )}
      {!hidden && g.kind === 'blocker' && (
        <g transform="translate(0 -2)">
          <rect x="-16" y="-9" width="32" height="6" fill="#ece6d8" />
          {[-14, -6, 2, 10].map((bx) => (
            <rect key={bx} x={bx} y="-9" width="4" height="6" fill={off ? '#6b655a' : TONE.bad} />
          ))}
          <line x1="-13" y1="-3" x2="-13" y2="2" stroke={c.steel} strokeWidth="1.5" />
          <line x1="13" y1="-3" x2="13" y2="2" stroke={c.steel} strokeWidth="1.5" />
        </g>
      )}
      {!hidden && g.kind === 'warning' && (
        <g transform="translate(14 0)">
          <path d="M-5,0 L-1.6,-14 H1.6 L5,0 Z" fill={off ? '#6b655a' : '#ff8a3c'} />
          <rect x="-3.6" y="-8" width="7.2" height="2.4" fill="#ece6d8" />
          <rect x="-7" y="-1" width="14" height="2" fill="#2a2520" />
        </g>
      )}
      {!hidden && g.kind === 'opportunity' && !off && (
        <g transform="translate(-14 0)">
          <line x1="0" y1="0" x2="0" y2="-24" stroke={c.steel} strokeWidth="1.2" />
          <path d="M0,-24 L12,-20 L0,-16 Z" fill={TONE.gold} className="wm-flag" />
        </g>
      )}
      <line x1="0" y1="0" x2="0" y2="-36" stroke={c.steel} strokeWidth="2" />
      <rect x="-4" y="-3" width="8" height="4" rx="1" fill={c.dark} />
      <circle cy="-37" r="9" fill={off ? 'none' : color} opacity={off ? 0 : 0.18} className={off || hidden ? undefined : 'wm-heat'} style={{ '--h': 0.25 }} />
      <circle cy="-37" r="3.6" fill={off ? c.off : hidden ? '#8b857a' : color} className={!off && (g.severity ?? 1) >= 3 ? 'wm-blink' : undefined} />
    </g>
  );
}

/* ── a token landed on the board: a board-game chip ──────────────────── */
export function Chip({ token, fresh, n = 0 }) {
  const I = glyph(token?.glyph);
  return (
    <g transform={`translate(0 ${-n * 5})`} className={fresh ? 'mb-drop' : undefined}>
      <ellipse cx="0" cy="4.5" rx="12.5" ry="5.5" fill="rgba(0,0,0,0.35)" />
      <ellipse cx="0" cy="3" rx="12" ry="5.2" fill="#a69b85" />
      <rect x="-12" y="-1" width="24" height="4" fill="#a69b85" />
      <ellipse cx="0" cy="-1" rx="12" ry="5.2" fill="#ece6d8" stroke="rgba(26,25,21,0.35)" strokeWidth="0.8" />
      <ellipse cx="0" cy="-1" rx="8.6" ry="3.6" fill="none" stroke="rgba(26,25,21,0.25)" strokeDasharray="2 2" />
      <g transform="translate(0 -1) scale(1 0.62)">
        <I x={-6} y={-6} width={12} height={12} color="#1a1915" strokeWidth={2.6} />
      </g>
    </g>
  );
}

/* ── verb markers that stay on the board after a move ───────────────── */
export function ShieldDome({ r = 34, fresh }) {
  return (
    <g pointerEvents="none" className={fresh ? 'wm-pop' : undefined}>
      <path d={`M${-r},2 A${r},${r * 0.95} 0 0 1 ${r},2`} fill="rgba(143,179,255,0.09)" stroke="#8fb3ff" strokeOpacity="0.75" strokeWidth="1.5" strokeDasharray="5 3" />
      <ellipse cx="0" cy="2" rx={r} ry={r * 0.22} fill="none" stroke="#8fb3ff" strokeOpacity="0.4" />
      <g transform={`translate(${r * 0.72} ${-r * 0.62})`}>
        <circle r="8" fill="#0d0d0c" stroke="#8fb3ff" strokeWidth="1.3" />
        <Shield x={-5} y={-5} width={10} height={10} color="#8fb3ff" strokeWidth={2.6} />
      </g>
    </g>
  );
}

export function VerbBadge({ arch, fresh, extra }) {
  const I = arch === 'raise' ? ChevronsUp : arch === 'cut' ? Scissors : arch === 'hold' ? Hourglass : null;
  if (!I) return null;
  const col = arch === 'cut' ? TONE.bad : arch === 'hold' ? TONE.warn : '#ede8dd';
  return (
    <g pointerEvents="none" className={fresh ? 'wm-pop' : undefined}>
      <circle r="9" fill="#0d0d0c" stroke={col} strokeWidth="1.4" />
      <I x={-5.5} y={-5.5} width={11} height={11} color={col} strokeWidth={2.6} />
      {extra && (
        <text x="12" y="4" className="mod-mono" fontSize="10" fontWeight="600" fill={col} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
          {extra}
        </text>
      )}
    </g>
  );
}

/* ── name plate under an actor ───────────────────────────────────────── */
export function Plate({ y = 18, name, stat, tone, ghost, dim, small }) {
  const toneC = tone === 'bad' ? TONE.bad : tone === 'warn' ? TONE.warn : tone === 'good' ? TONE.good : tone === 'info' ? TONE.info : 'rgba(237,232,221,0.62)';
  return (
    <g pointerEvents="none" opacity={dim ? 0.6 : 1}>
      <text y={y} textAnchor="middle" fontSize={small ? 12 : 13} fontWeight="600" fill="#ede8dd" fillOpacity="0.94" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.82)', strokeWidth: 3.5, fontFamily: 'var(--xp-sans)' }}>
        {name}
      </text>
      {stat && (
        <text y={y + 14} textAnchor="middle" fontSize={small ? 9.5 : 10.5} className="mod-mono" fill={toneC} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.82)', strokeWidth: 3 }}>
          {stat}
          {ghost && <tspan fill={TONE.info}> {ghost}</tspan>}
        </text>
      )}
    </g>
  );
}

export { Windows, Cyl };
