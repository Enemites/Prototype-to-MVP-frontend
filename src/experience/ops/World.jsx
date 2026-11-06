import { memo, useMemo } from 'react';
import { linkCurve, samples, district, bezierAt } from './geometry';

/* Colors that drift from dusk to night. */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};
const LIGHT = '#ffd27d';
const fmt = (n) => Math.round(n).toLocaleString('id-ID');

/* ------------------------------------------------------------------ */
/* Terrain                                                             */
/* ------------------------------------------------------------------ */
const COAST = (() => {
  const pts = [];
  for (let y = -10; y <= 710; y += 20) pts.push([118 + Math.sin(y / 46) * 16 + Math.sin(y / 17) * 5, y]);
  return pts;
})();
const COAST_D = `M-1200,-600 L${COAST[0][0].toFixed(1)},-600 ${COAST.map(([x, y]) => `L${x.toFixed(1)},${y}`).join(' ')} L${COAST.at(-1)[0].toFixed(1)},1300 L-1200,1300 Z`;
const RIVER_D = 'M612,152 C590,220 520,250 460,300 S300,360 230,390 S150,410 120,420';

export const MapBase = memo(function MapBase({ night, reservoir = 1, hydroFlow = 0 }) {
  const ground = mix('#2c2622', '#0f1217', night);
  const sea = mix('#3a2c27', '#0a111d', night);
  const water = mix('#4b3f3d', '#132036', night);
  const lakeScale = 0.45 + 0.55 * reservoir;
  return (
    <g>
      <rect x="-1200" y="-600" width="3800" height="1900" fill={ground} />
      {/* low sun from the west */}
      <radialGradient id="ops-sun" cx="0" cy="0.35" r="0.8">
        <stop offset="0" stopColor="#ff9a4a" stopOpacity={0.32 * (1 - night)} />
        <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
      </radialGradient>
      <rect x="-1200" y="-600" width="3800" height="1900" fill="url(#ops-sun)" />
      {/* contours around the highlands */}
      {[0, 1, 2, 3].map((i) => (
        <ellipse key={i} cx={575} cy={70} rx={150 + i * 46} ry={70 + i * 26} fill="none" stroke="rgba(237,232,221,0.045)" transform={`rotate(${-8 + i * 3} 575 70)`} />
      ))}
      {[0, 1, 2].map((i) => (
        <ellipse key={`s${i}`} cx={420} cy={600} rx={120 + i * 40} ry={60 + i * 22} fill="none" stroke="rgba(237,232,221,0.035)" />
      ))}
      {/* sea */}
      <path d={COAST_D} fill={sea} />
      <path d={COAST_D} fill="none" stroke="rgba(237,232,221,0.14)" strokeWidth="1.5" />
      {[90, 210, 330, 470, 600].map((y, i) => (
        <path key={y} d={`M${30 + (i % 2) * 20},${y} q12,-6 24,0 t24,0`} fill="none" stroke="rgba(237,232,221,0.35)" strokeWidth="1" className="xp-wave" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      <text x="48" y="360" fontSize="11" letterSpacing="5" fill="rgba(237,232,221,0.22)" fontFamily="var(--xp-mono)" transform="rotate(-90 48 360)">
        SELAT SUNDA
      </text>
      {/* reservoir and river */}
      <g transform={`translate(610 140) scale(${lakeScale}) translate(-610 -140)`} style={{ transition: 'transform 1.2s ease' }}>
        <path d="M612,140 C560,138 498,118 486,86 C474,52 520,30 572,34 C628,38 676,52 680,86 C684,116 650,138 612,140 Z" fill={water} stroke="rgba(237,232,221,0.12)" />
      </g>
      <path d={RIVER_D} fill="none" stroke={water} strokeWidth="9" strokeLinecap="round" />
      {hydroFlow > 0.02 && <path d={RIVER_D} fill="none" stroke="rgba(190,215,255,0.5)" strokeWidth="2" className="xp-river" style={{ animationDuration: `${Math.max(0.8, 4 - hydroFlow * 3)}s` }} />}
      <text x="560" y="78" fontSize="10" letterSpacing="3" textAnchor="middle" fill="rgba(237,232,221,0.28)" fontFamily="var(--xp-mono)">
        WADUK {Math.round(reservoir * 100)}%
      </text>
      {/* roads for the crews */}
      {[
        'M905,540 L790,496',
        'M905,540 C870,420 800,330 760,281',
        'M790,470 L760,255',
      ].map((d) => (
        <g key={d}>
          <path d={d} fill="none" stroke="rgba(237,232,221,0.06)" strokeWidth="9" strokeLinecap="round" />
          <path d={d} fill="none" stroke="rgba(237,232,221,0.14)" strokeWidth="1" strokeDasharray="5 7" />
        </g>
      ))}
    </g>
  );
});

/* ------------------------------------------------------------------ */
/* Links: cables with pylons and travelling energy                     */
/* ------------------------------------------------------------------ */
export function Link({ q, a, b, night, t, selected, hovered, onDown, onHover }) {
  const c = useMemo(() => linkCurve(a, b), [a.x, a.y, b.x, b.y]); // eslint-disable-line react-hooks/exhaustive-deps
  const pylons = useMemo(() => samples(c, 58).slice(1, -1), [c]);
  const util = Math.abs(q.flow) / (q.cap || 1);
  const hot = q.heat > 55 || util > 1;
  const live = q.active && !q.building && Math.abs(q.flow) > 1;
  const color = hot ? '#ff5b1f' : util > 0.85 ? '#ffc24b' : mix('#e9e2d2', '#bcd6ff', night);
  const width = 1.6 + Math.min(1, Math.abs(q.flow) / 520) * 3.2;
  const dur = Math.max(0.35, 2.2 - 1.8 * Math.min(1, util));
  const mid = bezierAt(c, 0.5);
  const progress = q.building ? 1 - q.building / (q.total || 12) : 1;
  return (
    <g onPointerEnter={() => onHover?.(q.id)} onPointerLeave={() => onHover?.(null)}>
      <path d={c.d} fill="none" stroke="transparent" strokeWidth="22" style={{ cursor: 'pointer', touchAction: 'none' }} onPointerDown={onDown} />
      <path d={c.d} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={width + 3} transform="translate(0 3)" pointerEvents="none" />
      {q.overclock && q.active && <path d={c.d} fill="none" stroke="#ffc24b" strokeOpacity="0.28" strokeWidth={width + 9} strokeLinecap="round" className="xp-breathe" pointerEvents="none" />}
      <path
        d={c.d}
        fill="none"
        stroke={q.tripped ? '#ff5b1f' : selected ? 'var(--xp-ink)' : hovered ? 'rgba(237,232,221,0.5)' : 'rgba(237,232,221,0.22)'}
        strokeWidth={q.tie ? 1.6 : 2}
        strokeDasharray={q.building || !q.active ? '6 7' : undefined}
        className={q.tripped ? 'xp-flicker' : undefined}
        pointerEvents="none"
      />
      {pylons.map((p, i) => (
        <rect key={i} x={p.x - 2.5} y={p.y - 2.5} width="5" height="5" transform={`rotate(45 ${p.x} ${p.y})`} fill={mix('#6b655b', '#3b3f48', night)} pointerEvents="none" />
      ))}
      {q.building > 0 && (
        <>
          <path d={c.d} fill="none" stroke="#62ffb6" strokeWidth="2.5" strokeDasharray={`${c.len * 1.05 * progress} ${c.len * 2}`} pointerEvents="none" />
          {(() => {
            const w = bezierAt(c, Math.max(0.02, progress));
            return <circle cx={w.x} cy={w.y} r="4" fill="#62ffb6" className="xp-breathe" />;
          })()}
        </>
      )}
      {live && (
        <>
          {night > 0.2 && <path d={c.d} fill="none" stroke={color} strokeOpacity={0.35 * night} strokeWidth={width + 5} filter="url(#ops-blur)" pointerEvents="none" />}
          <path
            d={c.d}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            strokeDasharray="2 20"
            className={`xp-flow ${q.flow < 0 ? 'xp-flow-rev' : ''} ${q.inStorm ? 'xp-flicker' : ''}`}
            style={{ animationDuration: `${dur}s`, strokeDasharray: '2 20' }}
            pointerEvents="none"
          />
        </>
      )}
      {hot && live && (
        <g transform={`translate(${mid.x} ${mid.y})`} pointerEvents="none">
          <path d="M-6,-2 L-1,1 L-3,4 L6,-2 L1,-1 L3,-5 Z" fill="#ffd27d" className="xp-sparkle" />
        </g>
      )}
      {q.struck != null && t - q.struck < 3 && (
        <g transform={`translate(${mid.x} ${mid.y})`} pointerEvents="none">
          <circle r="22" fill="#cfe0ff" opacity="0.35" className="xp-ping" />
        </g>
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Entities                                                            */
/* ------------------------------------------------------------------ */
function Label({ y = 0, name, stat, tone, night }) {
  return (
    <g pointerEvents="none">
      <text y={y} textAnchor="middle" fontSize="15" fontWeight="600" fill={mix('#ede8dd', '#ede8dd', night)} fillOpacity="0.85" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.75)', strokeWidth: 3 }}>
        {name}
      </text>
      {stat && (
        <text y={y + 17} textAnchor="middle" fontSize="12.5" fontFamily="var(--xp-mono)" fill={tone === 'bad' ? '#ff5b1f' : tone === 'warn' ? '#ffc24b' : 'rgba(237,232,221,0.6)'} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.75)', strokeWidth: 3 }}>
          {stat}
        </text>
      )}
    </g>
  );
}

function Ring({ r, frac, color, width = 3, opacity = 1 }) {
  const c = 2 * Math.PI * r;
  return <circle r={r} fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={width} strokeDasharray={`${Math.max(0, Math.min(1, frac)) * c} ${c}`} transform="rotate(-90)" strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.5s' }} />;
}

const Smoke = ({ x, y, o, n = 3 }) =>
  Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={y} r="5" fill="#b9b2a4" className="xp-smoke" style={{ '--o': o, animationDelay: `${(i * 3.6) / n}s` }} />);

const SCALE = { coal: 1.3, gas: 1.3, hydro: 1.25, solar: 1.2, battery: 1.25, substation: 1.15, filter: 1.25, depot: 1.1, interconnect: 1.2 };

export function Entity(props) {
  const k = SCALE[props.n.skin];
  if (!k) return <EntityInner {...props} />;
  return (
    <g transform={`translate(${props.n.x} ${props.n.y}) scale(${k}) translate(${-props.n.x} ${-props.n.y})`}>
      <EntityInner {...props} />
    </g>
  );
}

function EntityInner({ n, t, night, selected, target, onDown }) {
  const common = { onPointerDown: onDown, style: { cursor: 'pointer', touchAction: 'none' } };
  const ring = selected || target;
  const ringColor = selected ? '#ede8dd' : '#62ffb6';
  const util = n.cap ? (n.out ?? 0) / n.cap : 0;
  const offline = n.status === 'offline';
  const busy = n.status === 'starting' || n.status === 'calibrating';

  switch (n.skin) {
    case 'coal':
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          {ring && <rect x="-52" y="-48" width="104" height="84" rx="12" fill="none" stroke={ringColor} strokeDasharray={target && !selected ? '5 5' : undefined} />}
          <rect x="-40" y="-14" width="58" height="34" rx="3" fill={mix('#4a4239', '#262626', night)} stroke="rgba(237,232,221,0.25)" />
          <rect x="-34" y="-8" width="46" height="5" fill={night > 0.3 ? LIGHT : '#6d6559'} opacity={0.4 + util * 0.6} />
          <rect x="22" y="-36" width="8" height="56" fill={mix('#5a5146', '#2c2d30', night)} />
          <rect x="33" y="-30" width="8" height="50" fill={mix('#5a5146', '#2c2d30', night)} />
          {util > 0.05 && (
            <>
              <Smoke x={26} y={-38} o={0.25 + util * 0.45} />
              <Smoke x={37} y={-32} o={0.2 + util * 0.4} />
            </>
          )}
          <Label y={40} name={n.label} stat={`${fmt(n.out)} / ${fmt(n.cap)} MW`} tone={n.cap < 900 ? 'warn' : null} night={night} />
        </g>
      );
    case 'gas': {
      const spinning = n.status === 'online' && n.out > 1;
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common} opacity={offline ? 0.75 : 1}>
          {ring && <circle r="46" fill="none" stroke={ringColor} strokeDasharray={target && !selected ? '5 5' : undefined} />}
          <rect x="-34" y="-20" width="44" height="40" rx="4" fill={mix('#3e3832', '#1f2024', night)} stroke="rgba(237,232,221,0.25)" />
          <g transform="translate(18 0)">
            <circle r="17" fill={mix('#2b2723', '#15161a', night)} stroke={spinning ? '#ffc24b' : 'rgba(237,232,221,0.3)'} />
            <g className={spinning || busy ? 'xp-spin' : undefined} style={{ animationDuration: busy ? '2.4s' : `${Math.max(0.35, 1.6 - util * 1.2)}s` }}>
              {[0, 120, 240].map((r) => (
                <path key={r} d="M0,0 C4,-5 6,-12 2,-14 C-1,-10 -2,-5 0,0 Z" fill={spinning ? '#ede8dd' : 'rgba(237,232,221,0.45)'} transform={`rotate(${r})`} />
              ))}
            </g>
            {busy && <Ring r={22} frac={1 - n.left / (n.total || 8)} color="#ffc24b" width={2.5} />}
          </g>
          {spinning && <Smoke x={-22} y={-24} o={0.15 + util * 0.25} n={2} />}
          <Label y={38} name={n.label} stat={busy ? `menyala dalam ${n.left} mnt` : offline ? 'mati · siaga' : `${fmt(n.out)} / ${fmt(n.cap)} MW`} tone={busy ? 'warn' : null} night={night} />
        </g>
      );
    }
    case 'hydro':
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          {ring && <circle r="40" fill="none" stroke={ringColor} />}
          <rect x="-26" y="-6" width="52" height="12" rx="3" fill={mix('#6f675b', '#3a3d44', night)} transform="rotate(-24)" />
          <rect x="-8" y="8" width="20" height="14" rx="2" fill={mix('#3e3832', '#1f2024', night)} stroke="rgba(237,232,221,0.25)" />
          {night > 0.3 && <rect x="-4" y="12" width="12" height="3" fill={LIGHT} opacity={0.4 + util * 0.5} />}
          <Label y={-22} name={n.label} stat={n.reservoir <= 0 ? 'waduk kosong' : `${fmt(n.out)} MW${n.conserve ? ' · hemat' : ''}`} tone={n.reservoir / n.reservoirMax < 0.25 ? 'bad' : n.reservoir / n.reservoirMax < 0.45 ? 'warn' : null} night={night} />
        </g>
      );
    case 'solar': {
      const f = n.cap ? n.out / n.cap : 0;
      const panel = mix('#232a36', '#a9bce6', Math.min(1, f * 1.1));
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          {ring && <rect x="-70" y="-46" width="140" height="92" rx="12" fill="none" stroke={ringColor} />}
          <clipPath id="ops-solar-clip">
            <rect x="-58" y="-34" width="116" height="62" />
          </clipPath>
          <g transform="skewX(-12)">
            {Array.from({ length: 24 }, (_, i) => (
              <rect key={i} x={-54 + (i % 6) * 18} y={-32 + Math.floor(i / 6) * 15} width="15" height="11" rx="1" fill={panel} stroke="rgba(0,0,0,0.35)" style={{ transition: 'fill 1.5s' }} />
            ))}
          </g>
          {f > 0.15 && (
            <g clipPath="url(#ops-solar-clip)">
              <g transform="skewX(-20)">
                <rect x="-40" y="-40" width="18" height="80" fill="white" opacity="0.22" className="xp-glint" />
              </g>
            </g>
          )}
          <Label y={44} name={n.label} stat={f > 0.01 ? `${fmt(n.out)} MW · matahari ${Math.round(f * 100)}%` : 'matahari terbenam'} night={night} />
        </g>
      );
    }
    case 'battery': {
      const e = n.energyMax ? n.energy / n.energyMax : 0;
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          {ring && <rect x="-36" y="-26" width="72" height="52" rx="10" fill="none" stroke={ringColor} />}
          {[0, 1, 2].map((i) => (
            <rect key={i} x={-27 + i * 19} y="-12" width="15" height="24" rx="2" fill={mix('#3a4652', '#1d2632', night)} stroke={n.out > 1 ? '#62ffb6' : 'rgba(237,232,221,0.3)'} />
          ))}
          <rect x="-27" y="16" width="53" height="3" rx="1.5" fill="rgba(237,232,221,0.12)" />
          <rect x="-27" y="16" width={53 * e} height="3" rx="1.5" fill={e < 0.2 ? '#ff5b1f' : '#8fb3ff'} />
          {busy && <Ring r={30} frac={1 - n.left / (n.total || 10)} color="#62ffb6" width={2} />}
          <Label y={36} name={n.label} stat={busy ? `kalibrasi ${n.left} mnt` : `${fmt(n.out)} MW · ${Math.round(e * 100)}%`} tone={busy ? 'warn' : e < 0.2 ? 'bad' : null} night={night} />
        </g>
      );
    }
    case 'interconnect':
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          <circle r="14" fill="#1b2433" stroke="#8fb3ff" />
          <path d="M-6,0 L6,0 M2,-4 L6,0 L2,4" stroke="#8fb3ff" strokeWidth="1.6" fill="none" transform="rotate(180)" />
          <Label y={30} name="Impor Bali" stat={`${fmt(n.out)} MW`} night={night} />
        </g>
      );
    case 'substation': {
      const load = n.cap ? n.load / n.cap : 0;
      const tripped = n.status === 'tripped';
      const h = n.heat / 100;
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          {h > 0.35 && !tripped && <circle r={58} fill="url(#ops-heat)" className="xp-heat" style={{ '--h': Math.min(1, h) }} />}
          {ring && <circle r="52" fill="none" stroke={ringColor} strokeWidth="1.5" strokeDasharray={target && !selected ? '5 5' : undefined} />}
          <circle r="42" fill="none" stroke="rgba(237,232,221,0.1)" strokeWidth="4" />
          <Ring r={42} frac={load} color={load > 0.92 ? '#ff5b1f' : load > 0.84 ? '#ffc24b' : '#ede8dd'} width={4} opacity={tripped ? 0.2 : 0.9} />
          <rect x="-24" y="-24" width="48" height="48" rx="8" fill={tripped ? '#3a1810' : mix('#3b3530', '#1c1d21', night)} stroke="rgba(237,232,221,0.3)" />
          {[
            [-11, -11],
            [11, -11],
            [-11, 11],
            [11, 11],
          ].map(([x, y]) => (
            <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
              <rect x="-6" y="-6" width="12" height="12" rx="2" fill={tripped ? '#2a120c' : mix('#6b6359', '#2f333b', night)} />
              {!tripped && night > 0.25 && <circle r="1.6" fill={LIGHT} opacity={0.5 + load * 0.5} />}
            </g>
          ))}
          {tripped && (
            <>
              <path d="M-14,-14 L14,14 M14,-14 L-14,14" stroke="#ff5b1f" strokeWidth="3" strokeLinecap="round" />
              <g className="xp-sparkle">
                <path d="M18,-22 l5,7 l-4,0 l5,8" stroke="#ffd27d" strokeWidth="1.6" fill="none" />
              </g>
              <Smoke x={0} y={-20} o={0.5} n={3} />
            </>
          )}
          <Label y={62} name={n.label} stat={tripped ? 'PADAM · butuh kru' : `${Math.round(load * 100)}% · ${Math.round(n.heat)}°`} tone={tripped || n.heat > 70 ? 'bad' : n.heat > 45 || load > 0.9 ? 'warn' : null} night={night} />
        </g>
      );
    }
    case 'filter':
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common} opacity={n.bypassed ? 0.45 : 1}>
          {ring && <circle r="40" fill="none" stroke={ringColor} />}
          <polygon points="0,-26 22,-13 22,13 0,26 -22,13 -22,-13" fill={mix('#28303e', '#141a26', night)} stroke="#8fb3ff" strokeOpacity="0.7" />
          <path d="M-12,0 q4,-9 8,0 t8,0 t8,0" stroke="#8fb3ff" strokeWidth="1.8" fill="none" transform="translate(-2 0)" />
          <Label y={44} name={n.label} stat={n.bypassed ? 'dilewati · kualitas 86%' : 'daya bersih'} tone={n.bypassed ? 'warn' : null} night={night} />
        </g>
      );
    case 'depot':
      return (
        <g transform={`translate(${n.x} ${n.y})`} {...common}>
          <rect x="-46" y="-10" width="92" height="40" rx="6" fill="none" stroke="rgba(237,232,221,0.18)" strokeDasharray="4 4" />
          <Label y={48} name={n.label} night={night} />
        </g>
      );
    default:
      return <District n={n} t={t} night={night} common={common} ring={ring} ringColor={ringColor} target={target} selected={selected} />;
  }
}

/* Districts: the clearest signal in the game — lights on, or not. */
function District({ n, t, night, common, ring, ringColor }) {
  const seed = { housing: 11, industry: 23, hospital: 5, datacenter: 41 }[n.skin] ?? 7;
  const buildings = useMemo(() => district(n.skin, 0, 0, seed), [n.skin, seed]);
  const frac = n.demand > 0 ? Math.min(1, n.served / n.demand) : 1;
  const short = frac < 0.98;
  const sector = ((t * 14) % 360) * (Math.PI / 180);
  const dirty = n.purityReq && n.purity < n.purityReq;
  const lit = (b) => {
    if (n.shed) {
      let d = b.a - sector;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (d > 0 && d < Math.PI * 0.7) return false;
    }
    return b.k <= frac + 0.001;
  };
  const litCount = buildings.filter(lit).length;
  const glow = (litCount / Math.max(1, buildings.length)) * (0.12 + 0.55 * night);
  const R = n.skin === 'housing' ? 140 : n.skin === 'industry' ? 120 : 70;
  const labelY = n.skin === 'housing' ? 112 : n.skin === 'industry' ? 64 : n.skin === 'hospital' ? 64 : 50;
  const stat = `${fmt(n.served)} / ${fmt(n.demand)} MW${n.shed ? ' · bergilir' : ''}${n.dr === 'active' ? ' · hemat' : ''}`;
  return (
    <g transform={`translate(${n.x} ${n.y})`} {...common}>
      <circle r={R} fill={`url(#ops-glow)`} opacity={glow} style={{ transition: 'opacity 0.8s' }} pointerEvents="none" />
      {ring && <circle r={R * 0.82} fill="none" stroke={ringColor} strokeDasharray="5 6" />}
      {short && <circle r={R * 0.86} fill="none" stroke="#ff5b1f" strokeOpacity="0.5" className="xp-breathe" />}
      <circle r={R * 0.8} fill="transparent" />
      {buildings.map((b, i) => {
        const on = lit(b);
        const off = mix('#3a352f', '#16181d', night);
        if (n.skin === 'industry')
          return (
            <g key={i} transform={`translate(${b.x} ${b.y})`}>
              <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} fill={off} stroke="rgba(237,232,221,0.18)" />
              <path d={`M${-b.w / 2},${-b.h / 2} l6,-7 l0,7 l6,-7 l0,7 l6,-7 l0,7 l6,-7 l0,7 l6,-7 l0,7`} fill="none" stroke="rgba(237,232,221,0.3)" />
              <rect x={-b.w / 2 + 4} y={-2} width={b.w - 8} height="4" className="xp-house" fill={on ? LIGHT : off} opacity={on ? 0.4 + night * 0.6 : 1} />
              {on && n.dr !== 'active' && i % 3 === 0 && <Smoke x={b.w / 2 - 6} y={-b.h / 2 - 10} o={0.3} n={2} />}
            </g>
          );
        if (n.skin === 'datacenter')
          return (
            <g key={i} transform={`translate(${b.x} ${b.y})`}>
              <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} rx="2" fill={off} stroke="rgba(237,232,221,0.2)" />
              {Array.from({ length: 12 }, (_, j) => (
                <circle key={j} cx={-6 + (j % 3) * 6} cy={-20 + Math.floor(j / 3) * 13} r="1.6" fill={!on ? '#2a2c31' : dirty ? '#ffc24b' : '#62ffb6'} className={on ? 'xp-blink' : undefined} style={{ animationDelay: `${(j * 0.37 + i) % 1.4}s` }} />
              ))}
            </g>
          );
        if (n.skin === 'hospital')
          return (
            <g key={i} transform={`translate(${b.x} ${b.y})`}>
              <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} rx="2" className="xp-house" fill={on ? mix('#ffe2a8', LIGHT, night) : off} opacity={on ? 0.45 + night * 0.55 : 1} stroke="rgba(237,232,221,0.25)" />
              {b.main && <path d="M-4,-10 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6 z" fill={short ? '#ff5b1f' : '#1a1915'} className={short ? 'xp-flicker' : undefined} />}
            </g>
          );
        return <rect key={i} x={b.x - b.w / 2} y={b.y - b.h / 2} width={b.w} height={b.h} rx="1" className="xp-house" fill={on ? LIGHT : off} opacity={on ? 0.35 + night * 0.65 : 1} />;
      })}
      <Label y={labelY} name={n.label} stat={dirty ? `kualitas daya ${Math.round(n.purity * 100)}%` : stat} tone={short ? 'bad' : dirty || n.shed ? 'warn' : null} night={night} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Crews and weather                                                   */
/* ------------------------------------------------------------------ */
export function Crew({ u, night, speedMs, selected, onDown }) {
  const deg = ((u.heading ?? 0) * 180) / Math.PI;
  return (
    <g style={{ transform: `translate(${u.x}px, ${u.y}px)`, transition: `transform ${speedMs}ms linear`, cursor: 'grab', touchAction: 'none' }} onPointerDown={onDown}>
      <circle r="18" fill="transparent" />
      {selected && <circle r="18" fill="none" stroke="#ede8dd" strokeDasharray="3 3" />}
      <g transform={`rotate(${deg})`}>
        {night > 0.2 && <path d="M10,-4 L46,-14 L46,14 L10,4 Z" fill="#fff4cf" opacity={0.18 * night} />}
        <rect x="-11" y="-6" width="15" height="12" rx="2" fill="#ece6d8" />
        <rect x="4" y="-6" width="7" height="12" rx="2" fill="#c9c1ae" />
        <rect x="-9" y="-8" width="11" height="2" rx="1" fill="#ffc24b" className={u.queue.length || u.task ? 'xp-blink' : undefined} />
      </g>
      {u.task && (
        <>
          <Ring r={20} frac={1 - u.task.left / u.task.total} color="#62ffb6" width={2.5} />
          <path d="M14,-18 l3,5 l-3,0 l3,5" stroke="#ffd27d" strokeWidth="1.5" fill="none" className="xp-sparkle" />
        </>
      )}
      <text y="-14" textAnchor="middle" fontSize="9" fontFamily="var(--xp-mono)" fill="#ede8dd" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.8)', strokeWidth: 3 }}>
        {u.label}
      </text>
    </g>
  );
}

export function Storm({ st }) {
  if (!st) return null;
  return (
    <g pointerEvents="none" style={{ transform: `translate(${st.x}px, ${st.y}px)`, transition: 'transform 0.6s linear' }}>
      <circle r={st.r} fill="url(#ops-storm)" />
      <g clipPath="url(#ops-storm-clip)">
        <g className="xp-rain">
          {Array.from({ length: 70 }, (_, i) => {
            const x = ((i * 53) % (st.r * 2)) - st.r;
            const y = ((i * 37) % (st.r * 2)) - st.r;
            return <line key={i} x1={x} y1={y} x2={x - 4} y2={y + 12} stroke="#c9d8f2" strokeOpacity="0.5" strokeWidth="1.2" />;
          })}
        </g>
      </g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${-40 + i * 45},${-70 + i * 20} l-14,34 l12,0 l-16,38`} stroke="#eaf2ff" strokeWidth="3" fill="none" className="xp-bolt" style={{ animationDelay: `${i * 1.3}s`, filter: 'drop-shadow(0 0 6px #cfe0ff)' }} />
      ))}
      <circle r={st.r} fill="#dfe8ff" className="xp-bolt" style={{ animationDelay: '0.1s', opacity: 0 }} fillOpacity="0.12" />
      <text y={-st.r + 22} textAnchor="middle" fontSize="13" letterSpacing="3" fill="#dfe8ff" fontFamily="var(--xp-mono)" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.7)', strokeWidth: 3 }}>
        BADAI PETIR
      </text>
    </g>
  );
}

export const Defs = () => (
  <defs>
    <filter id="ops-blur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" />
    </filter>
    <radialGradient id="ops-glow">
      <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.9" />
      <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="ops-heat">
      <stop offset="0.35" stopColor="#ff5b1f" stopOpacity="0.55" />
      <stop offset="1" stopColor="#ff5b1f" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="ops-storm">
      <stop offset="0" stopColor="#5b6b86" stopOpacity="0.55" />
      <stop offset="0.65" stopColor="#3b4860" stopOpacity="0.4" />
      <stop offset="1" stopColor="#3b4860" stopOpacity="0" />
    </radialGradient>
    <clipPath id="ops-storm-clip">
      <circle r="140" />
    </clipPath>
  </defs>
);
