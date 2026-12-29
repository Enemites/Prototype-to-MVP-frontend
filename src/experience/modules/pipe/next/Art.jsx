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
export const BlockArt = memo(function BlockArt({ art, load = 0, color, off, style }) {
  if (art === 'cooler') return <svg viewBox="0 0 97 48" style={style} aria-hidden>{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${i * 14.5} 0 h9 v34 h-9 Z`} fill="#3FB6E8" />)}<path d="M0 34 H97 V48 H0 Z" fill="#1B82B4" /></svg>;
  const l = CELLS[art] ?? CELLS.plain, on = Math.min(l.length, Math.ceil(load * l.length - 0.05));
  // lit from the middle outwards in reading order: more light, more work
  return <svg viewBox="0 0 97 48" style={style} aria-hidden>{l.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="2.5" fill={off ? '#A9A4BD' : i < on ? color : '#D5CFE4'} style={{ transition: 'fill .2s' }} />)}</svg>;
});

/* ── pictures ──────────────────────────────────────────────────────── */
const Photo = ({ night }) => (
  <>
    <path d="M0 0H120V120H0Z" fill={night ? '#27306F' : '#8AD4F2'} />
    {night ? <><circle cx="88" cy="28" r="13" fill="#FBF3D2" /><circle cx="82" cy="25" r="11" fill="#27306F" /></> : <circle cx="88" cy="28" r="14" fill="#fff" />}
    <path d="M-6 92 L38 40 L82 92Z" fill={night ? '#5A5FA8' : '#F2F0F7'} /><path d="M38 40 L82 92 H38Z" fill={night ? '#444989' : '#B9BEDD'} />
    <path d="M0 84 Q40 70 120 90 V120 H0Z" fill={night ? '#17564A' : '#2FAE74'} /><path d="M60 79 Q90 82 120 90 V120 H60Z" fill={night ? '#11443A' : '#218C5C'} />
    <path d="M78 98 V74 L92 62 L106 74 V98Z" fill="#fff" /><path d="M92 62 L106 74 V98 H92Z" fill="#CFCADF" /><path d="M73 77 L92 59 L111 77 L106 79 L92 67 L78 79Z" fill="#E1492F" /><path d="M88 98 V84 H96 V98Z" fill={night ? '#FFD98A' : '#3A3158'} />
  </>
);
const Game = ({ late }) => (
  <>
    <path d="M0 0H120V120H0Z" fill="#3B2A8C" /><path d="M0 78 L22 52 L40 70 L66 38 L96 74 L120 56 V120 H0Z" fill="#4E3BB0" />
    <g className="ps-run" data-late={late || undefined}><path d="M-20 94 H180 V120 H-20Z" fill="#2FBF8A" /><path d="M-20 94 H180 V100 H-20Z" fill="#8CF0C4" />{[8, 74, 140].map((x) => <path key={x} d={`M${x} 94 l9 -17 l9 17Z`} fill="#FF6A59" />)}</g>
    <g className="ps-hop" data-late={late || undefined}><path d="M34 68 h24 v24 h-24Z" fill="#fff" /><path d="M46 68 h12 v24 h-12Z" fill="#CFC8EE" /><path d="M39 75 h4 v7 h-4Z M49 75 h4 v7 h-4Z" fill="#1B1830" /></g>
  </>
);
const Road = ({ late }) => (
  <>
    <path d="M0 0H120V54H0Z" fill="#9ADCF5" /><path d="M0 50H120V120H0Z" fill="#54B374" /><path d="M54 50 H66 L112 120 H8Z" fill="#4B4763" /><path d="M60 50 H66 L112 120 H60Z" fill="#3B3752" />
    <g className="ps-road" data-late={late || undefined}><path d="M58.5 56 h3 l1 9 h-5Z M57 72 h6 l1.6 14 h-9.2Z M54.6 94 h10.8 l2.6 24 h-16Z" fill="#fff" /></g>
    <g className="ps-walk" data-late={late || undefined}><circle cx="60" cy="47" r="6" fill="#C98A5E" /><path d="M52 55 h16 l2 20 h-6 l-1 14 h-6 l-1 -14 h-6Z" fill="#F0402F" /><path d="M60 55 h8 l2 20 h-6 l-1 14 h-3Z" fill="#B92A1D" /></g>
  </>
);
const Plan = () => (
  <>
    <path d="M0 0H120V120H0Z" fill="#E4EFD9" /><path d="M0 74 Q40 60 62 78 T120 80 V104 Q90 96 62 102 T0 98Z" fill="#7FCDEB" />
    <path d="M22 -4 V124 M-4 34 H124 M84 -4 V124" stroke="#fff" strokeWidth="11" fill="none" /><path d="M22 112 V34 H84 V20" stroke="#2C4FC9" strokeWidth="7" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M84 24 Q68 8 84 -8 Q100 8 84 24Z" fill="#F0402F" transform="translate(0 14)" />
  </>
);
const VIEWS = { photo: Photo, game: Game, road: Road, map: Plan };

/* the grain: always the same specks, more or fewer of them */
const GRAIN = Array.from({ length: 196 }, (_, i) => { const r = Math.abs(Math.sin(i * 91.7 + 4.1) * 43758.5) % 1; return { x: (i % 14) * 8.6, y: Math.floor(i / 14) * 8.6, r, c: ['#1B1830', '#fff', '#8B84A8', '#F0402F', '#3B6BE0'][Math.floor(r * 50) % 5] }; });

export const Screen = memo(function Screen({ n, st, cast, night }) {
  const V = VIEWS[n.view], none = !st || st.wrong === 'none';
  const late = !none && st.speed < 0.985, dirt = none ? 0 : st.purity >= 0.985 ? 0 : Math.min(0.85, 0.14 + (1 - st.purity) * 1.35), part = none ? 0 : st.volume;
  return (
    <span className="ps-pic" data-late={late || undefined}>
      {none
        ? <Stamp id="plug" lit="#B5AEC9" dim="#A098B8" className="ps-plug" />
        : (
          <>
            <span className="ps-img" style={{ clipPath: `inset(0 0 ${((1 - part) * 100).toFixed(1)}% 0)` }}>
              {V ? <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice"><V night={night} late={late} /></svg> : <><i style={{ background: n.view === 'call' ? '#F7B267' : '#8AD4F2' }} /><Face i={cast} coat="#17806A" mood={st.ok ? 0.9 : 0} talk={st.ok} style={{ position: 'absolute', left: '10%', bottom: 0, width: '80%' }} /></>}
              {dirt > 0 && <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">{GRAIN.filter((g) => g.r < dirt).map((g, i) => <rect key={i} x={g.x} y={g.y} width="8.7" height="8.7" fill={g.c} />)}</svg>}
            </span>
            {late && <svg viewBox="0 0 40 40" className="ps-wait"><circle cx="20" cy="20" r="19" fill="#1B1830" /><path d="M20 8 a12 12 0 1 1 -12 12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /></svg>}
          </>
        )}
    </span>
  );
});
