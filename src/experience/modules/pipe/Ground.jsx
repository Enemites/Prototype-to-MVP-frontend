// PLATFORM · the ground the plant stands on.
//
// Derived from the auto-layout (columns → yards), never drawn by content:
// a pack only picks a `motif` (terrain | blueprint | circuit | board |
// schematic) and may name the three zones. Columns become yards, a service
// road runs underneath with traffic, water runs along the edge, and the light
// follows the clock.
// `board` (or the legacy `circuit` + `die`) becomes an integration board
// (BoardGround): columns become blocks on the board, the road becomes the
// shared rails. `schematic` is drawn by Schematic.jsx (an IC layout canvas).

import { memo, useMemo } from 'react';
import { mix, palette, LIGHT } from './Skins';
import { COL, PADX } from './layout';

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROUND = {
  terrain: ['#2c2622', '#0f1217'],
  circuit: ['#22262b', '#0c0f13'],
  blueprint: ['#272522', '#0f1115'],
};

export function zoneName(pack, i, layers) {
  const z = pack.zones ?? {};
  if (i === 0) return z.source ?? 'SUMBER';
  if (i === layers - 1) return z.sink ?? 'TUJUAN';
  if (Array.isArray(z.middle)) return z.middle[Math.min(i - 1, z.middle.length - 1)];
  return z.middle ? (layers > 3 ? `${z.middle} ${i}` : z.middle) : `TAHAP ${i}`;
}

/**
 * Which world a pack is drawn as: 'plant' (yards), 'board' (integration
 * board: motif `board`, or `circuit` that names a `board` / legacy `die`)
 * or 'schematic' (symbols on an IC layout canvas).
 */
export function lookOf(pack) {
  const m = pack?.motif;
  if (m === 'schematic') return 'schematic';
  if (m === 'board' || (m === 'circuit' && (pack.board || pack.die))) return 'board';
  return 'plant';
}

export const Ground = memo(function Ground(props) {
  // a board pack gets the integration board; every other pack keeps the yards
  return lookOf(props.pack) === 'board' ? <BoardGround {...props} /> : <YardGround {...props} />;
});

function YardGround({ W, H, layers, motif = 'blueprint', night, pack, seed = 7, padX = 0, padY = 0 }) {
  const c = palette(night);
  const base = GROUND[motif] ?? GROUND.blueprint;
  const ground = mix(base[0], base[1], night);
  // road and water sit at the visible bottom, however tall the field is
  const bottom = H + padY;
  const roadY = H - 46 + Math.min(padY, 20);
  const x0w = -padX - 40;
  const x1w = W + padX + 40;
  const deco = useMemo(() => {
    const r = mulberry(seed * 17 + 3);
    const tufts = Array.from({ length: 70 }, () => ({ x: r() * W, y: 40 + r() * (H - 80), a: r() * 3, k: r() }));
    const trees = [];
    if (motif === 'terrain') {
      // a few woods on the edges, never inside a yard
      const centers = [
        [24, 70 + r() * 80],
        [30, H * 0.55 + r() * 60],
        [W - 26, 60 + r() * 90],
        [W - 30, H * 0.6 + r() * 50],
        [W * (0.3 + r() * 0.15), 8],
        [W * (0.62 + r() * 0.15), 7],
      ];
      for (const [cx, cy] of centers)
        for (let i = 0; i < 9; i++) trees.push({ x: cx + (r() - 0.5) * 50, y: cy < 30 ? cy + (r() - 0.5) * 8 : cy + (r() - 0.5) * 60, r: cy < 30 ? 3 + r() * 4 : 4 + r() * 5, k: r() });
    }
    const traces = motif === 'circuit' ? Array.from({ length: 16 }, (_, i) => ({ x: (i * 173 + 40) % W, h: 60 + ((i * 37) % 140), up: i % 2 })) : [];
    return { tufts, trees, traces };
  }, [W, H, motif, seed]);
  const road = `M${x0w},${roadY} L${x1w},${roadY}`;
  const river = `M${x0w},${bottom - 8} C${W * 0.2},${bottom - 24} ${W * 0.35},${bottom - 2} ${W * 0.55},${bottom - 16} S${W * 0.85},${bottom - 4} ${x1w},${bottom - 18}`;
  return (
    <g pointerEvents="none">
      <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill={ground} style={{ transition: 'fill 2s' }} />
      {motif === 'terrain' && <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill="url(#pl-sun)" opacity={0.3 * (1 - night)} />}
      {motif === 'circuit' && (
        <g stroke="#8fb3ff" strokeOpacity={0.05 + night * 0.03} fill="none">
          {deco.traces.map((tr, i) => (
            <path key={i} d={`M${tr.x},${tr.up ? 0 : H} V${tr.up ? tr.h : H - tr.h} l30,${tr.up ? 30 : -30} H${tr.x + 130}`} />
          ))}
        </g>
      )}
      {motif === 'blueprint' && (
        <g stroke="rgba(237,232,221,0.035)">
          {Array.from({ length: Math.ceil(W / 60) }, (_, i) => (
            <line key={`v${i}`} x1={i * 60} y1={0} x2={i * 60} y2={H} />
          ))}
          {Array.from({ length: Math.ceil(H / 60) }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 60} x2={W} y2={i * 60} />
          ))}
        </g>
      )}
      {/* texture */}
      {deco.tufts.map((q, i) => (
        <path key={i} d={`M${q.x},${q.y} l2,-3 M${q.x + 3},${q.y} l1,-4`} stroke={motif === 'terrain' ? mix('#6b6a4a', '#2a2e2a', night) : 'rgba(237,232,221,0.25)'} strokeOpacity={0.12 + q.k * 0.18} strokeWidth="1" />
      ))}
      {/* yards: one per column */}
      {Array.from({ length: layers }, (_, i) => {
        const x = PADX + i * COL;
        const last = i === layers - 1;
        const x0 = last ? x - 64 : x - (i === 0 ? 106 : 92);
        const x1 = last ? x + 150 : x + 88;
        return (
          <g key={i}>
            <rect x={x0} y={40} width={x1 - x0} height={H - 98} rx="22" fill={last ? 'rgba(255,210,125,0.025)' : 'rgba(237,232,221,0.028)'} stroke="rgba(237,232,221,0.06)" strokeDasharray="5 6" />
            <text x={(x0 + x1) / 2} y={30} textAnchor="middle" className="mod-mono" fontSize="10" letterSpacing="3" fill="rgba(237,232,221,0.32)">
              {zoneName(pack, i, layers).toUpperCase()}
            </text>
          </g>
        );
      })}
      {/* water along the bottom edge */}
      {motif !== 'circuit' && (
        <g>
          <path d={river} stroke={c.water} strokeWidth="20" fill="none" opacity="0.85" />
          <path d={river} stroke={c.waterHi} strokeWidth="2" fill="none" className="wm-river" opacity="0.6" />
        </g>
      )}
      {/* service road with lamps and traffic */}
      <path d={road} stroke="rgba(0,0,0,0.3)" strokeWidth="14" />
      <path d={road} stroke="rgba(237,232,221,0.16)" strokeWidth="1" strokeDasharray="8 10" />
      {Array.from({ length: Math.ceil((W + 2 * padX) / 140) }, (_, i) => (
        <g key={`l${i}`} transform={`translate(${-padX + 60 + i * 140} ${roadY - 9})`}>
          <line x1="0" y1="0" x2="0" y2="-10" stroke={c.steel} strokeWidth="1" />
          {night > 0.3 && <circle cy="-10" r="10" fill="#ffd27d" opacity={0.12 * night} />}
          <circle cy="-10" r="1.6" fill={night > 0.3 ? '#ffd27d' : c.steel} />
        </g>
      ))}
      {[0, 1, 2].map((i) => {
        const y = roadY + (i % 2 ? 3.5 : -3.5);
        const path = i % 2 ? `M${x1w},${y} L${x0w},${y}` : `M${x0w},${y} L${x1w},${y}`;
        return (
          <g key={`car${i}`}>
            <animateMotion dur={`${16 + i * 5}s`} repeatCount="indefinite" path={path} begin={`${-i * 6}s`} />
            <g transform={i % 2 ? 'scale(-1 1)' : undefined}>
              {night > 0.2 && <path d="M6,-3 L30,-8 L30,8 L6,3 Z" fill="#fff4cf" opacity={0.2 * night} />}
              <rect x="-8" y="-3.5" width="14" height="7" rx="2" fill={i === 1 ? '#c9573f' : mix('#ece6d8', '#9a968c', night)} />
              <rect x="1" y="-3" width="4" height="6" rx="1" fill="rgba(0,0,0,0.35)" />
            </g>
          </g>
        );
      })}
      {/* trees */}
      {deco.trees.map((t, i) => (
        <g key={`t${i}`}>
          <ellipse cx={t.x + 2} cy={t.y + t.r * 0.7} rx={t.r} ry={t.r * 0.45} fill="rgba(0,0,0,0.25)" />
          <circle cx={t.x} cy={t.y} r={t.r} fill={mix(t.k > 0.5 ? '#3d5034' : '#46593a', '#141a17', night)} />
          <circle cx={t.x - t.r * 0.3} cy={t.y - t.r * 0.3} r={t.r * 0.4} fill={mix('#5f7448', '#1d251f', night)} />
        </g>
      ))}
    </g>
  );
}

/* ── integration board: blocks wired on a board ──────────────────────────
   Columns 0…n−2 are block areas on the inner plate (cell rows, via fences,
   dummy fill); the last column sits on the board past the plate edge, where
   the endpoints live. Pads ring the plate, the service road becomes two
   shared rails with packets, and the light follows the clock. The silkscreen
   comes from `pack.board` (legacy alias `pack.die`): name, process (or tag),
   rev, and optional rail labels. */
function BoardGround({ W, H, layers, night, pack, seed = 7, padX = 0, padY = 0 }) {
  const die = pack.board ?? pack.die ?? {};
  const rails = die.rails ?? ['VDD_CORE 0,75 V', 'VSS'];
  const board = mix('#26211b', '#0d0e10', night);
  const silicon = mix('#3a3129', '#17181d', night);
  const copper = mix('#c4864a', '#7c5130', night);
  const gold = mix('#d8b15a', '#7a6538', night);
  const silk = `rgba(237,232,221,${(0.5 - night * 0.12).toFixed(2)})`;
  const x0w = -padX - 40;
  const x1w = W + padX + 40;
  const roadY = H - 46 + Math.min(padY, 20);
  const dx0 = PADX - 128;
  const dx1 = layers > 1 ? PADX + (layers - 2) * COL + 112 : W - 24;
  const dy0 = 12;
  const dy1 = H - 54;
  const yards = Array.from({ length: layers }, (_, i) => {
    const x = PADX + i * COL;
    const last = i === layers - 1;
    return { i, last, x0: last ? x - 64 : x - (i === 0 ? 106 : 92), x1: last ? x + 150 : x + 88 };
  });
  const deco = useMemo(() => {
    const r = mulberry(seed * 31 + 5);
    const pads = [];
    for (let x = dx0 + 20; x < dx1 - 16; x += 24) pads.push(x);
    const vias = [];
    yards.slice(0, -1).forEach((y, i) => {
      const next = yards[i + 1];
      for (let yy = 52; yy < dy1 - 16; yy += 22) {
        vias.push({ x: y.x1 + 9, y: yy });
        if (!next.last) vias.push({ x: next.x0 - 9, y: yy + 11 });
      }
    });
    const fill = Array.from({ length: 70 }, () => ({ x: dx0 + 12 + r() * (dx1 - dx0 - 24), y: dy0 + 34 + r() * (dy1 - dy0 - 60), w: 3 + r() * 9, k: r() }));
    const stitch = [];
    for (let x = -padX + 30; x < W + padX; x += 72) stitch.push(x);
    return { pads, vias, fill, stitch };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H, layers, seed, padX]);
  const name = [die.name, die.process ?? die.tag, die.rev && `REV ${die.rev}`].filter(Boolean).join(' · ');
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id="pl-die-mask" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.6" fill="rgba(237,232,221,0.05)" />
          <circle cx="5" cy="4.8" r="0.45" fill="rgba(0,0,0,0.25)" />
        </pattern>
        <pattern id="pl-die-pour" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="#c4864a" strokeOpacity="0.09" strokeWidth="3.2" />
        </pattern>
        <pattern id="pl-die-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24,0 H0 V24" fill="none" stroke="rgba(237,232,221,0.045)" strokeWidth="0.8" />
          <path d="M0,12 H24" stroke="rgba(237,232,221,0.018)" strokeWidth="0.8" />
        </pattern>
        <pattern id="pl-die-rows" width="8" height="6" patternUnits="userSpaceOnUse">
          <path d="M0,0 H8" stroke="rgba(237,232,221,0.035)" strokeWidth="1" />
          <rect x="1" y="2" width="3" height="2" fill="rgba(196,134,74,0.05)" />
        </pattern>
      </defs>
      {/* package substrate: solder mask, copper pour hatch */}
      <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill={board} style={{ transition: 'fill 2s' }} />
      <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill="url(#pl-die-mask)" />
      <rect x={x0w} y={-2000} width={x1w - x0w} height={H + 4000} fill="url(#pl-die-pour)" />
      {/* bond wires from the pad ring out to the package */}
      <g stroke={gold} strokeWidth="0.9" fill="none" opacity="0.7">
        {deco.pads.map((x, i) => (
          <path key={`w${i}`} d={`M${x + 4},${dy0 + 3} q2,-14 ${i % 2 ? 6 : -6},-26 M${x + 4},${dy1 - 3} Q${x + 6},${roadY - 12} ${x + 4},${roadY - 2}`} />
        ))}
      </g>
      {/* the die */}
      <rect x={dx0 - 6} y={dy0 - 6} width={dx1 - dx0 + 12} height={dy1 - dy0 + 12} rx="3" fill="rgba(0,0,0,0.35)" transform="translate(4 5)" />
      <rect x={dx0} y={dy0} width={dx1 - dx0} height={dy1 - dy0} rx="2" fill={silicon} style={{ transition: 'fill 2s' }} />
      <rect x={dx0} y={dy0} width={dx1 - dx0} height={dy1 - dy0} fill="url(#pl-die-grid)" />
      <ellipse cx={(dx0 + dx1) / 2} cy={(dy0 + dy1) / 2} rx={(dx1 - dx0) * 0.55} ry={(dy1 - dy0) * 0.6} fill="url(#pl-glow-warm)" opacity={0.07 * (1 - night)} />
      {/* seal ring */}
      <rect x={dx0 + 4} y={dy0 + 4} width={dx1 - dx0 - 8} height={dy1 - dy0 - 8} fill="none" stroke={copper} strokeOpacity="0.45" strokeWidth="2.4" />
      <rect x={dx0 + 9} y={dy0 + 9} width={dx1 - dx0 - 18} height={dy1 - dy0 - 18} fill="none" stroke="rgba(237,232,221,0.12)" strokeDasharray="2 3" />
      {deco.pads.map((x, i) => (
        <g key={`p${i}`}>
          <rect x={x} y={dy0 - 1} width="8" height="7" rx="1" fill={gold} />
          <rect x={x} y={dy1 - 6} width="8" height="7" rx="1" fill={gold} />
        </g>
      ))}
      {/* dummy metal fill */}
      {deco.fill.map((f, i) => (
        <rect key={`f${i}`} x={f.x} y={f.y} width={f.w} height={2.5} fill={copper} opacity={0.05 + f.k * 0.07} />
      ))}
      {/* floorplan: one macro per column; workloads on the board */}
      {yards.map(({ i, last, x0, x1 }) => {
        const label = zoneName(pack, i, layers).toUpperCase();
        const ref = last ? `J${i + 1}` : `U${i + 1}`;
        const tw = (label.length + ref.length + 3) * 8.4 + 14;
        const cx = (x0 + x1) / 2;
        return (
          <g key={i}>
            {last ? (
              <rect x={x0} y={40} width={x1 - x0} height={H - 98} rx="12" fill="rgba(255,210,125,0.02)" stroke={silk} strokeOpacity="0.35" strokeWidth="1" />
            ) : (
              <>
                <rect x={x0} y={40} width={x1 - x0} height={H - 98} rx="4" fill="rgba(237,232,221,0.022)" />
                <rect x={x0} y={40} width={x1 - x0} height={H - 98} rx="4" fill="url(#pl-die-rows)" stroke="rgba(237,232,221,0.08)" strokeDasharray="4 5" />
              </>
            )}
            <rect x={cx - tw / 2} y={20} width={tw} height={15} rx="2" fill={last ? board : silicon} stroke={silk} strokeOpacity="0.55" strokeWidth="0.8" />
            <text x={cx} y={31} textAnchor="middle" className="mod-mono" fontSize="10" letterSpacing="3" fill={silk}>
              {`${ref} · ${label}`}
            </text>
            {/* courtyard corner marks */}
            <path d={`M${x0 + 2},${52} v-10 h10 M${x1 - 12},${40 + 2} h10 v10 M${x0 + 2},${H - 70} v10 h10 M${x1 - 12},${H - 60} h10 v-10`} stroke={silk} strokeOpacity="0.4" fill="none" />
          </g>
        );
      })}
      {/* via fences along the macro edges */}
      {deco.vias.map((v, i) => (
        <g key={`v${i}`}>
          <circle cx={v.x} cy={v.y} r="2.6" fill={copper} opacity="0.55" />
          <circle cx={v.x} cy={v.y} r="1" fill="#120f0c" />
        </g>
      ))}
      {/* silkscreen: part number and an alignment fiducial */}
      {name && (
        <text x={dx0 + 18} y={dy1 - 16} className="mod-mono" fontSize="10" letterSpacing="2" fill={silk}>
          {name}
        </text>
      )}
      <g transform={`translate(${dx1 - 22} ${dy1 - 20})`} stroke={silk} fill="none">
        <circle r="6" />
        <path d="M-9,0 H9 M0,-9 V9" strokeOpacity="0.6" />
      </g>
      {/* power rails (the service road of the die) with current packets */}
      <path d={`M${x0w},${roadY} L${x1w},${roadY}`} stroke={copper} strokeOpacity="0.75" strokeWidth="6" />
      <path d={`M${x0w},${roadY + 11} L${x1w},${roadY + 11}`} stroke={mix('#8a6a4e', '#463626', night)} strokeOpacity="0.8" strokeWidth="6" />
      <text x={Math.max(14, -padX + 14)} y={roadY - 6} className="mod-mono" fontSize="8.5" letterSpacing="1.5" fill={silk}>
        {rails[0]}
      </text>
      <text x={Math.max(14, -padX + 14)} y={roadY + 23} className="mod-mono" fontSize="8.5" letterSpacing="1.5" fill={silk}>
        {rails[1]}
      </text>
      {deco.stitch.map((x, i) => (
        <g key={`s${i}`}>
          {night > 0.3 && <circle cx={x} cy={roadY + 5.5} r="9" fill={LIGHT} opacity={0.08 * night} />}
          <circle cx={x} cy={roadY + 5.5} r="3.2" fill={copper} stroke="rgba(0,0,0,0.4)" strokeWidth="0.6" />
          <circle cx={x} cy={roadY + 5.5} r="1.2" fill={night > 0.3 ? LIGHT : '#120f0c'} />
        </g>
      ))}
      {[0, 1, 2, 3].map((i) => {
        const y = i % 2 ? roadY + 11 : roadY;
        const path = i % 2 ? `M${x1w},${y} L${x0w},${y}` : `M${x0w},${y} L${x1w},${y}`;
        return (
          <g key={`q${i}`}>
            <animateMotion dur={`${9 + i * 3}s`} repeatCount="indefinite" path={path} begin={`${-i * 4}s`} />
            <rect x="-9" y="-1.6" width="18" height="3.2" rx="1.6" fill={i % 2 ? '#8fb3ff' : LIGHT} opacity={0.35 + night * 0.4} />
          </g>
        );
      })}
    </g>
  );
}
