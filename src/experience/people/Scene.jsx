// PLATFORM · a scene: big people in a place that matches the situation.
// Content names the place and who is there (scene: { setting, cast }); the
// platform draws the place (a few warm silhouettes, nothing to read) and the
// people (Figurine), front ones larger. Used where attention should spike
// without adding reading: the dossier, the cut between beats, a beat with
// room for it, the reaction to a decision, the debrief.
//
// <Scene setting="gate" cast={[{ who, pose, mood, x, s, flip, sign }]} />
// x: 0..640 across the stage · s: scale (1 ≈ a figure 2/3 of the height).

import { memo, useId, useMemo } from 'react';
import { Figurine } from './Figurine';
import { lookOf, crowdOf } from './look';
import './people.css';

const W = 640;
const H = 280;
const G = 252; // the floor line
const SCALE = 0.62; // s = 1: a figure about three quarters of the stage height, head and hands inside
const MIN_FRAME = 400; // the tightest the camera gets (one person still stands in a place)
// what the two behind do while the one in front holds the sign or the megaphone
const BACK_POSE = { sign: 'cheer', megaphone: 'cheer', talk: 'idle', phone: 'idle', clipboard: 'idle', point: 'crossed', wave: 'idle', desk: 'idle' };

function Sky({ id, top, bottom }) {
  return (
    <>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={G}>
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      {/* wider and taller than the stage: a wide or tall box shows more sky, never a gap */}
      <rect x={-W} y={-H} width={W * 3} height={G + H} fill={`url(#${id})`} />
    </>
  );
}

const Floor = ({ c = '#1d1916', line = 'rgba(237,232,221,0.08)' }) => (
  <>
    <rect x={-W} y={G} width={W * 3} height={H - G} fill={c} />
    <line x1={-W} y1={G} x2={W * 2} y2={G} stroke={line} />
  </>
);

function Crane({ x, tall = 150 }) {
  const top = G - 60 - tall;
  return (
    <g fill="none" stroke="#3b3a3c" strokeWidth="5">
      <path d={`M${x},${G - 60} L${x},${top} M${x + 40},${G - 60} L${x + 40},${top}`} />
      <path d={`M${x - 30},${top} L${x + 130},${top} M${x},${top + 30} L${x + 40},${top + 30}`} strokeWidth="6" />
      <path d={`M${x},${top + 30} L${x + 40},${top} M${x + 40},${top + 30} L${x},${top}`} strokeWidth="2.5" />
      <rect x={x + 90} y={top + 4} width="18" height="12" fill="#3b3a3c" />
      <path d={`M${x + 99},${top + 16} L${x + 99},${top + 70}`} strokeWidth="1.5" />
      <rect x={x + 92} y={top + 70} width="14" height="9" fill="#a8452c" stroke="none" />
    </g>
  );
}

function Containers({ x, rows = 2, cols = 4 }) {
  const C = ['#8a3f2e', '#2f5f6a', '#a77d33', '#3d4a6b', '#6a5446', '#2d5a47'];
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const col = C[(r * 3 + c * 5 + x) % C.length];
      out.push(
        <g key={`${r}-${c}`}>
          <rect x={x + c * 52} y={G - 60 - (r + 1) * 22} width="50" height="21" fill={col} />
          <path d={`M${x + c * 52 + 6},${G - 60 - (r + 1) * 22 + 3} v15 M${x + c * 52 + 14},${G - 60 - (r + 1) * 22 + 3} v15 M${x + c * 52 + 22},${G - 60 - (r + 1) * 22 + 3} v15`} stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
        </g>
      );
    }
  return <g opacity="0.85">{out}</g>;
}

function Screens({ x, y, cols = 3, rows = 2, alert = 1 }) {
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const red = i === alert;
      const sx = x + c * 112;
      const sy = y + r * 64;
      out.push(
        <g key={i}>
          <rect x={sx} y={sy} width="104" height="56" rx="3" fill="#0f1a1c" stroke="#2b3a3c" strokeWidth="2" />
          <polyline points={[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `${sx + 8 + k * 12},${sy + 40 - ((k * 37 + i * 13) % 26)}`).join(' ')} fill="none" stroke={red ? '#ff5b1f' : '#62ffb6'} strokeWidth="2" opacity="0.85" className={red ? 'pp-screen-blink' : undefined} />
          {red && <rect x={sx + 80} y={sy + 6} width="16" height="6" fill="#ff5b1f" className="pp-screen-blink" />}
        </g>
      );
    }
  return <g>{out}</g>;
}

function CityLights({ x, y, w, h }) {
  const out = [];
  for (let i = 0; i < 46; i++) {
    const cx = x + ((i * 53) % w);
    const cy = y + ((i * 29) % h);
    out.push(<rect key={i} x={cx} y={cy} width="4" height="5" fill={i % 5 === 0 ? '#ffcf7a' : '#e9d9a8'} opacity={0.3 + ((i * 7) % 6) / 10} />);
  }
  return <g>{out}</g>;
}

/** Each place: what is behind the people (back) and in front of them (front). */
const SETTINGS = {
  port: {
    back: (id) => (
      <>
        <Sky id={id} top="#2a1c19" bottom="#5c3424" />
        <circle cx="520" cy="120" r="34" fill="#e8913f" opacity="0.55" />
        <rect x="0" y={G - 70} width={W} height="70" fill="#17282b" />
        <path d={`M0,${G - 52} L${W},${G - 52} M60,${G - 34} L260,${G - 34} M340,${G - 20} L600,${G - 20}`} stroke="rgba(255,190,120,0.18)" strokeWidth="2" />
        <Crane x={40} tall={120} />
        <Crane x={440} tall={140} />
        <Containers x={190} rows={3} cols={4} />
      </>
    ),
    floor: '#2a2522',
  },
  gate: {
    back: (id) => (
      <>
        <Sky id={id} top="#221a17" bottom="#4a2d22" />
        <Crane x={420} tall={110} />
        <Containers x={30} rows={2} cols={3} />
        <g stroke="#4c4844" strokeWidth="1.2" opacity="0.8">
          {Array.from({ length: 33 }, (_, i) => (
            <path key={i} d={`M${i * 20},${G - 110} l20,110 M${i * 20 + 20},${G - 110} l-20,110`} />
          ))}
        </g>
        <rect x="0" y={G - 114} width={W} height="6" fill="#55504a" />
        <rect x="120" y={G - 150} width="12" height="150" fill="#3a3632" />
        <rect x="508" y={G - 150} width="12" height="150" fill="#3a3632" />
        {/* hung low on the fence, behind legs: faces stay clear */}
        <rect x="150" y={G - 96} width="340" height="30" rx="2" fill="#efe6d3" transform={`rotate(-1.5 320 ${G - 81})`} />
        <text x="320" y={G - 74} textAnchor="middle" fontFamily="var(--xp-display, Archivo, sans-serif)" fontWeight="900" fontSize="21" fill="#b5321f" transform={`rotate(-1.5 320 ${G - 81})`}>
          KESELAMATAN DULU, BARU KAPAL
        </text>
      </>
    ),
    floor: '#2a2522',
  },
  control: {
    back: (id) => (
      <>
        <Sky id={id} top="#0e1415" bottom="#18201f" />
        <Screens x={150} y={30} />
        <rect x="40" y="40" width="80" height="120" rx="3" fill="#121819" stroke="#24302f" />
        <rect x="520" y="40" width="80" height="120" rx="3" fill="#121819" stroke="#24302f" />
        <path d="M52,70 h56 M52,90 h40 M52,110 h50 M532,70 h56 M532,90 h30" stroke="#62ffb6" strokeWidth="2" opacity="0.4" />
      </>
    ),
    front: (
      <g>
        <path d={`M20,${G - 40} L620,${G - 40} L640,${G} L0,${G} Z`} fill="#22292a" />
        <rect x="20" y={G - 44} width="600" height="6" fill="#30393a" />
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={60 + i * 40} cy={G - 22} r="3" fill={i % 4 === 1 ? '#ff5b1f' : '#62ffb6'} opacity="0.7" className={i % 4 === 1 ? 'pp-screen-blink' : undefined} />
        ))}
      </g>
    ),
    floor: '#151a1a',
  },
  office: {
    back: (id) => (
      <>
        <Sky id={id} top="#14161c" bottom="#1d1b1f" />
        <rect x="60" y="24" width="250" height="150" fill="#0c1424" stroke="#2c2a2a" strokeWidth="6" />
        <CityLights x={70} y={90} w={232} h={80} />
        <path d="M185,24 v150 M60,100 h250" stroke="#2c2a2a" strokeWidth="5" />
        <rect x="430" y="40" width="140" height="100" rx="4" fill="#26221f" />
        <path d="M444,60 h80 M444,78 h100 M444,96 h60" stroke="#6a6156" strokeWidth="5" />
      </>
    ),
    front: (
      <g>
        <rect x="40" y={G - 46} width="560" height="12" fill="#5a4535" />
        <rect x="60" y={G - 34} width="520" height="34" fill="#3c2d23" />
        <rect x="260" y={G - 78} width="70" height="32" rx="2" fill="#2a2d33" />
        <rect x="262" y={G - 76} width="66" height="26" fill="#8fb3ff" opacity="0.35" />
        <rect x="380" y={G - 54} width="60" height="8" fill="#efe6d3" transform={`rotate(-4 410 ${G - 50})`} />
        <rect x="384" y={G - 60} width="56" height="8" fill="#e2d8c3" transform={`rotate(3 410 ${G - 56})`} />
        <path d={`M500,${G - 46} L500,${G - 96} L520,${G - 104}`} stroke="#b89a5e" strokeWidth="3" fill="none" />
        <path d={`M506,${G - 104} L540,${G - 104} L534,${G - 118} L512,${G - 118} Z`} fill="#3e6b4f" />
        <ellipse cx="523" cy={G - 46} rx="40" ry="6" fill="#ffd27d" opacity="0.18" />
      </g>
    ),
    floor: '#1b1714',
  },
  board: {
    back: (id) => (
      <>
        <Sky id={id} top="#1c1916" bottom="#2a231d" />
        <rect x="200" y="22" width="240" height="120" rx="4" fill="#0f1416" stroke="#3a332c" strokeWidth="4" />
        <polyline points="216,120 256,98 296,108 336,72 376,84 420,46" fill="none" stroke="#62ffb6" strokeWidth="3" opacity="0.8" />
        <path d="M60,30 v190 M580,30 v190" stroke="#2f2822" strokeWidth="18" />
      </>
    ),
    front: (
      <g>
        <path d={`M10,${G - 30} L630,${G - 30} L640,${G} L0,${G} Z`} fill="#4a3628" />
        <rect x="10" y={G - 34} width="620" height="6" fill="#6b513e" />
        {[110, 250, 390, 530].map((x) => (
          <g key={x}>
            <rect x={x - 22} y={G - 40} width="30" height="7" fill="#efe6d3" />
            <rect x={x + 14} y={G - 52} width="9" height="18" rx="2" fill="rgba(200,225,240,0.5)" />
          </g>
        ))}
      </g>
    ),
    floor: '#231c17',
  },
  press: {
    back: (id) => (
      <>
        <Sky id={id} top="#1b1a1d" bottom="#25222a" />
        <rect x="90" y="20" width="460" height="200" fill="#26303f" />
        {Array.from({ length: 24 }, (_, i) => (
          <circle key={i} cx={120 + (i % 8) * 58} cy={50 + Math.floor(i / 8) * 60} r="10" fill="#33415a" />
        ))}
        <circle cx="30" cy="80" r="40" fill="#fff" className="pp-flash" />
        <circle cx="610" cy="60" r="36" fill="#fff" className="pp-flash" style={{ animationDelay: '1.3s' }} />
      </>
    ),
    front: (
      <g>
        <path d={`M270,${G - 120} L370,${G - 120} L360,${G} L280,${G} Z`} fill="#3a2f27" />
        <rect x="270" y={G - 124} width="100" height="8" fill="#5a4838" />
        {[300, 320, 340].map((x, i) => (
          <g key={x}>
            <path d={`M${x},${G - 124} L${x - 6 + i * 6},${G - 160}`} stroke="#222" strokeWidth="3" />
            <rect x={x - 11 + i * 6} y={G - 172} width="10" height="14" rx="4" fill={['#c43a28', '#2a5fa8', '#e2b23a'][i]} />
          </g>
        ))}
        <g fill="#161616">
          <path d={`M40,${G} L60,${G - 70} L80,${G}`} stroke="#161616" strokeWidth="4" fill="none" />
          <rect x="38" y={G - 96} width="46" height="28" rx="4" />
          <path d={`M560,${G} L580,${G - 74} L600,${G}`} stroke="#161616" strokeWidth="4" fill="none" />
          <rect x="556" y={G - 100} width="48" height="28" rx="4" />
        </g>
      </g>
    ),
    floor: '#191719',
  },
  startup: {
    back: (id) => (
      <>
        <Sky id={id} top="#1d1c1a" bottom="#272420" />
        <rect x="160" y="30" width="320" height="140" rx="4" fill="#e9e5dc" opacity="0.9" />
        {[[180, 50, '#ffd166'], [240, 60, '#8fd3ff'], [300, 48, '#ff9f8a'], [190, 110, '#b9f18f'], [360, 100, '#ffd166'], [420, 56, '#8fd3ff']].map(([x, y, c], i) => (
          <rect key={i} x={x} y={y} width="36" height="32" fill={c} transform={`rotate(${(i % 3) - 1} ${x + 18} ${y + 16})`} />
        ))}
        <path d="M260,140 C300,110 330,150 380,120" stroke="#ff5b1f" strokeWidth="4" fill="none" />
        <g transform="translate(560 120)">
          <rect x="-16" y="40" width="32" height="40" rx="4" fill="#6a4a32" />
          <path d="M0,40 C-30,10 -20,-20 0,-4 C20,-20 30,10 0,40" fill="#3f6b45" />
        </g>
      </>
    ),
    floor: '#211d19',
  },
  warehouse: {
    back: (id) => (
      <>
        <Sky id={id} top="#1a1917" bottom="#26231f" />
        {[40, 230, 420].map((x) => (
          <g key={x}>
            <path d={`M${x},20 v220 M${x + 180},20 v220 M${x},90 h180 M${x},160 h180`} stroke="#4b3f33" strokeWidth="6" />
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={x + 10 + k * 42} y={52} width="36" height="34" fill="#a7824f" stroke="#7d5f39" />
            ))}
            {[0, 1, 2].map((k) => (
              <rect key={k} x={x + 20 + k * 52} y={122} width="44" height="34" fill="#9b7748" stroke="#7d5f39" />
            ))}
          </g>
        ))}
      </>
    ),
    floor: '#2a2420',
  },
  street: {
    back: (id) => (
      <>
        <Sky id={id} top="#15161d" bottom="#2a2129" />
        {[[0, 120, 90], [80, 80, 70], [150, 140, 110], [270, 60, 90], [360, 110, 80], [440, 70, 120], [560, 130, 80]].map(([x, h, w], i) => (
          <rect key={i} x={x} y={G - 40 - h - 40} width={w} height={h + 80} fill={i % 2 ? '#1f2026' : '#24252c'} />
        ))}
        <CityLights x={10} y={60} w={620} h={110} />
        <path d={`M100,${G} L100,${G - 140} L130,${G - 150}`} stroke="#4a4744" strokeWidth="4" fill="none" />
        <ellipse cx="132" cy={G - 146} rx="10" ry="5" fill="#ffd27d" opacity="0.8" />
      </>
    ),
    floor: '#1c1b1d',
  },
};
SETTINGS.finance = SETTINGS.office;
SETTINGS.hospital = SETTINGS.street;

/**
 * cast: [{ who, pose, mood, ghost, x, s, flip, sign, talking, react }] — drawn
 * back (small s) to front (large s). `height` is the rendered px height.
 */
export const Scene = memo(function Scene({ setting = 'office', cast = [], height = 220, className = '', label, frame = 'cast' }) {
  const id = useId().replace(/:/g, '');
  const S = SETTINGS[setting] ?? SETTINGS.office;
  // a collective (a union, a board, a team) stands as three: two behind, one in
  // front doing the pose. The same person always looks the same (no index).
  const ordered = useMemo(() => {
    const out = [];
    cast.forEach((c, i) => {
      if (!lookOf(c.who).group) return out.push({ ...c, key: `${i}` });
      const [b1, b2, front] = crowdOf(c.who);
      const s = c.s ?? 1;
      const x = c.x ?? 320;
      const back = { ...c, s: s * 0.88, pose: BACK_POSE[c.pose] ?? c.pose, sign: undefined, talking: false, react: c.react, dim: true };
      out.push({ ...back, key: `${i}a`, look: b1, x: x - 40 * s, who: { ...c.who, id: `${c.who?.id}·a` } });
      out.push({ ...back, key: `${i}b`, look: b2, x: x + 40 * s, who: { ...c.who, id: `${c.who?.id}·b` } });
      out.push({ ...c, key: `${i}`, look: front });
    });
    return out.sort((a, b) => (a.s ?? 1) - (b.s ?? 1));
  }, [cast]);
  // the camera frames the people, not the whole stage: on a narrow phone they
  // stay big; a wide box shows more of the place around them
  const [lo, hi] = useMemo(() => {
    if (frame === 'full' || !ordered.length) return [0, W]; // 'full': the whole stage, so overlays can be placed by x
    let a = Infinity;
    let b = -Infinity;
    for (const c of ordered) {
      const half = 100 * (c.s ?? 1) * SCALE;
      a = Math.min(a, (c.x ?? 320) - half);
      b = Math.max(b, (c.x ?? 320) + half);
    }
    a -= 22;
    b += 22;
    if (b - a < MIN_FRAME) {
      const m = (a + b) / 2;
      a = m - MIN_FRAME / 2;
      b = m + MIN_FRAME / 2;
    }
    return [Math.max(-W / 2, a), Math.min(W * 1.5, b)];
  }, [ordered, frame]);
  return (
    // meet + an oversized backdrop: every figure stays whole (heads never cropped)
    // in a wide desktop strip or a narrow phone, and the place fills the box
    <svg viewBox={`${lo} 0 ${hi - lo} ${H}`} className={`pp pp-scene w-full block overflow-hidden ${className}`} style={{ height, maxWidth: '100%' }} preserveAspectRatio="xMidYMax meet" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {S.back(`${id}-sky`)}
      <Floor c={S.floor} />
      {ordered.map((c) => {
        const s = (c.s ?? 1) * SCALE;
        const back = c.dim || (c.s ?? 1) < 0.85;
        return (
          <g key={c.key} className="pp-place" transform={`translate(${c.x ?? 320} ${G + ((c.s ?? 1) - 1) * 30}) scale(${s})`} style={back ? { filter: 'brightness(0.78) saturate(0.85)' } : undefined}>
            {/* a CSS animation would replace the transform attribute, so it moves an inner group */}
            <g className={c.march ? 'pp-march' : undefined}>
              <Figurine who={c.who} look={c.look} mood={c.mood ?? 0} ghost={c.ghost ?? null} pose={c.pose} sign={c.sign} flip={c.flip} talking={c.talking} react={c.react} />
            </g>
          </g>
        );
      })}
      {S.front}
    </svg>
  );
});

export const SETTING_KEYS = Object.keys(SETTINGS);
