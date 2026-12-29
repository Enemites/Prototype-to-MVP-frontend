// PLATFORM · what is on the chip and what is on the screens.
//
// A block is drawn like the real part looks under a microscope: a pipeline of
// strips, a few big cores, an array of small ones. As many of its cells light up
// as it is working. A screen shows what its signal does to a picture, so nobody
// has to read a number: dirty is grain, too little is a picture half loaded, too
// late is the ring that everybody has waited for.

import { memo } from 'react';
import Face from '../../native/Face';
import Stamp from '../../native/Stamp';

const CELLS = {
  strip: [0, 1, 2, 3, 4, 5].map((i) => [i * 17, 0, 12, 48]),
  cores: [0, 1, 2, 3].map((i) => [(i % 2) * 51, i < 2 ? 0 : 26, 46, 22]),
  array: Array.from({ length: 18 }, (_, i) => [(i % 6) * 17, Math.floor(i / 6) * 17, 12, 14]),
  plain: [[0, 0, 97, 48]],
};
export const BlockArt = memo(function BlockArt({ art, load = 0, color, rest = '#474b54', off, style }) {
  if (art === 'cooler') return <svg viewBox="0 0 97 48" style={style} aria-hidden>{[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={i * 14.7} width="8" height="38" rx="4" fill="#a9cbe0" />)}<rect y="32" width="97" height="16" rx="5" fill="#a9cbe0" /></svg>;
  const l = CELLS[art] ?? CELLS.plain, on = Math.min(l.length, Math.ceil(load * l.length - 0.05));
  // lit from the middle outwards in reading order: more light, more work
  return <svg viewBox="0 0 97 48" style={style} aria-hidden>{l.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="2.5" fill={i < on && !off ? color : rest} style={{ transition: 'fill .2s' }} />)}</svg>;
});

/* ── pictures: flat, a few calm colours each ───────────────────────── */
const Photo = ({ night }) => (
  <>
    <path d="M0 0H120V120H0Z" fill={night ? '#26334d' : '#ccd5e0'} />
    <circle cx="86" cy="32" r="13" fill={night ? '#dad7ca' : '#fff'} />
    <path d="M-8 96L36 40L84 96Z" fill={night ? '#3b4d70' : '#94a6be'} /><path d="M40 96L78 58L122 96Z" fill={night ? '#31415f' : '#7389a6'} />
    <path d="M0 88C36 76 84 80 120 94V120H0Z" fill={night ? '#1d3a31' : '#4d7565'} />
  </>
);
const Game = ({ late }) => (
  <>
    <path d="M0 0H120V120H0Z" fill="#4a3b66" /><circle cx="60" cy="62" r="40" fill="#5d4d7c" />
    <g className="ps-run" data-late={late || undefined}><path d="M-20 94H180V120H-20Z" fill="#d5d0df" />{[8, 74, 140].map((x) => <path key={x} d={`M${x} 94l9 -17l9 17Z`} fill="#e59a8b" />)}</g>
    <g className="ps-hop" data-late={late || undefined}><rect x="34" y="69" width="24" height="24" rx="6" fill="#fff" /></g>
  </>
);
const Road = ({ late }) => (
  <>
    <path d="M0 0H120V54H0Z" fill="#ccd5e0" /><path d="M0 50H120V120H0Z" fill="#8fa89b" /><path d="M54 50H66L112 120H8Z" fill="#33363d" />
    <g className="ps-road" data-late={late || undefined}><path d="M58.5 56h3l1 9h-5ZM57 72h6l1.6 14h-9.2ZM54.6 94h10.8l2.6 24h-16Z" fill="#fff" /></g>
    <g className="ps-walk" data-late={late || undefined}><circle cx="60" cy="42" r="10" fill="#15171a" /><path d="M46 68Q46 54 60 54Q74 54 74 68V90H46Z" fill="#15171a" /></g>
  </>
);
const Plan = () => (
  <>
    <path d="M0 0H120V120H0Z" fill="#e6e4db" /><path d="M0 74Q40 60 62 78T120 80V104Q90 96 62 102T0 98Z" fill="#b5c5d8" />
    <path d="M22 -4V124M-4 34H124M84 -4V124" stroke="#fff" strokeWidth="10" fill="none" /><path d="M22 112V34H84V22" stroke="#3a5fd9" strokeWidth="6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx="84" cy="20" r="9" fill="#15171a" /><circle cx="84" cy="20" r="3.5" fill="#fff" />
  </>
);
const VIEWS = { photo: Photo, game: Game, road: Road, map: Plan };

/* the grain: always the same specks, more or fewer of them */
const GRAIN = Array.from({ length: 196 }, (_, i) => { const r = Math.abs(Math.sin(i * 91.7 + 4.1) * 43758.5) % 1; return { x: (i % 14) * 8.6, y: Math.floor(i / 14) * 8.6, r, c: ['#15171a', '#fff', '#8b9099', '#5c626b', '#d3d6db'][Math.floor(r * 50) % 5] }; });

export const Screen = memo(function Screen({ n, st, cast, night }) {
  const V = VIEWS[n.view], none = !st || st.wrong === 'none';
  const late = !none && st.speed < 0.985, dirt = none ? 0 : st.purity >= 0.985 ? 0 : Math.min(0.85, 0.14 + (1 - st.purity) * 1.35), part = none ? 0 : st.volume;
  return (
    <span className="ps-pic" data-late={late || undefined}>
      {none
        ? <Stamp id="plug" className="ps-plug" />
        : (
          <>
            <span className="ps-img" style={{ clipPath: `inset(0 0 ${((1 - part) * 100).toFixed(1)}% 0)` }}>
              {V ? <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice"><V night={night} late={late} /></svg> : <><i /><Face i={cast} fill="#6e3b30" line="#dccec7" mood={st.ok ? 0.9 : 0} style={{ position: 'absolute', left: '12%', bottom: 0, width: '76%' }} /></>}
              {dirt > 0 && <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">{GRAIN.filter((g) => g.r < dirt).map((g, i) => <rect key={i} x={g.x} y={g.y} width="8.7" height="8.7" fill={g.c} />)}</svg>}
            </span>
            {late && <svg viewBox="0 0 40 40" className="ps-wait"><circle cx="20" cy="20" r="19" fill="#15171a" /><path d="M20 9a11 11 0 1 1 -11 11" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" /></svg>}
          </>
        )}
    </span>
  );
});
