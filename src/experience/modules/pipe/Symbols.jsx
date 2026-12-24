// PLATFORM · schematic symbol library for the `schematic` motif.
//
// Content picks a symbol by skin key, exactly like the diorama skins; it can
// never ship artwork. Every symbol is drawn in schematic ink on a dark raised
// plate, with labelled pin stubs that end on the platform's ports (±44), and
// reads the same engine signals as every other skin:
//   util  → output toggles (high lit / low dim), activity
//   level → SRAM bit cells written
//   lit   → output pins: how much of the probe waveform is valid
//   meta (low purity in the cell) → output 'X', flicker   ·  hot → thermal bloom, red ink
// Input pins line up with PINS (the Manhattan router lands each net on one).

import { memo } from 'react';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, t) => {
  const A = hex(a);
  const B = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
// symbols are drawn at 1/SC and scaled up, so their stubs still end on the ports (±44)
const SC = 1.25;
const PORT = 44 / SC;

/** Input pin offsets (y, drawing units) per symbol; `clk` is the pin a clock net lands on. */
const IN = {
  and: { in: [-10, 10] },
  nand: { in: [-10, 10] },
  or: { in: [-10, 10] },
  nor: { in: [-10, 10] },
  xor: { in: [-10, 10] },
  not: { in: [0] },
  buf: { in: [0] },
  dff: { in: [0], clk: 14 },
  register: { in: [0], clk: 14 },
  mux: { in: [-12, 12] },
  alu: { in: [-18, 18] },
  adder: { in: [-18, 18] },
  comparator: { in: [-12, 12] },
  sram_macro: { in: [0] },
  clockgen: { in: [0] },
  ldo: { in: [0] },
  pad_in: { in: [0] },
  pin_in: { in: [0] },
  pad_out: { in: [0] },
  pin_out: { in: [0] },
};
/** The same pins in node units, for the Manhattan router. */
export const PINS = Object.fromEntries(Object.entries(IN).map(([key, v]) => [key, { in: v.in.map((y) => y * SC), ...(v.clk != null ? { clk: v.clk * SC } : null) }]));

/** Footprints [x0, y0, x1, y1] (node units) for hit areas, plates and bubbles. */
const FOOT_RAW = {
  and: [-44, -24, 44, 24],
  nand: [-44, -24, 44, 24],
  or: [-44, -24, 44, 24],
  nor: [-44, -24, 44, 24],
  xor: [-44, -24, 44, 24],
  not: [-44, -22, 44, 22],
  buf: [-44, -22, 44, 22],
  dff: [-44, -28, 44, 30],
  register: [-44, -34, 44, 30],
  mux: [-44, -32, 44, 36],
  alu: [-44, -32, 44, 32],
  adder: [-44, -32, 44, 32],
  comparator: [-44, -26, 44, 26],
  sram_macro: [-44, -32, 44, 32],
  clockgen: [-44, -26, 44, 26],
  ldo: [-44, -22, 44, 38],
  pad_in: [-44, -22, 44, 24],
  pin_in: [-44, -14, 44, 14],
};
export const SYMBOL_FOOT = {
  ...Object.fromEntries(Object.entries(FOOT_RAW).map(([key, f]) => [key, f.map((v) => Math.round(v * SC))])),
  // output pins keep their probe window at node scale
  pad_out: [-44, -30, 136, 26],
  pin_out: [-44, -30, 136, 26],
};
export const SYMBOLS = new Set(Object.keys(IN));

/* ── shapes ──────────────────────────────────────────────────────────── */

const SHAPE = {
  and: 'M-22,-20 H0 A20,20 0 0 1 0,20 H-22 Z',
  or: 'M-24,-20 Q-12,0 -24,20 Q2,20 22,0 Q2,-20 -24,-20 Z',
  not: 'M-18,-17 L12,0 L-18,17 Z',
  buf: 'M-18,-17 L14,0 L-18,17 Z',
  box: 'M-20,-20 H20 V24 H-20 Z',
  mux: 'M-14,-30 L14,-16 L14,16 L-14,30 Z',
  alu: 'M-20,-30 L20,-12 L20,12 L-20,30 L-20,8 L-10,0 L-20,-8 Z',
  cmp: 'M-20,-24 L20,0 L-20,24 Z',
};
// where each symbol's input stubs meet the body, and where its output stub starts
const GATE = {
  and: { body: SHAPE.and, inX: -22, out: 20 },
  nand: { body: SHAPE.and, inX: -22, out: 28, bubble: 24 },
  or: { body: SHAPE.or, inX: -19.5, out: 22 },
  nor: { body: SHAPE.or, inX: -19.5, out: 30, bubble: 26 },
  xor: { body: SHAPE.or, inX: -25.5, out: 22, xor: true },
  not: { body: SHAPE.not, inX: -18, out: 20, bubble: 16 },
  buf: { body: SHAPE.buf, inX: -18, out: 14 },
};

function Plate({ d, k, hot }) {
  return (
    <g>
      <path d={d} fill="rgba(0,0,0,0.45)" transform="translate(3 4)" />
      <path d={d} fill={hot ? k.hotBody : k.body} stroke={k.ink} strokeWidth="1.7" strokeLinejoin="round" />
    </g>
  );
}

/** Input stub from the port column to the body; an unconnected pin ends in an open ring. */
function PinIn({ y, x1, k, label, inside, used = true, bus }) {
  return (
    <g>
      <line x1={-PORT} y1={y} x2={x1} y2={y} stroke={k.ink} strokeOpacity={used ? 0.85 : 0.45} strokeWidth="1.5" />
      {!used && <circle cx={-PORT + 2.5} cy={y} r="2.5" fill={k.bg} stroke={k.ink} strokeOpacity="0.5" strokeWidth="1" />}
      {bus && <path d={`M${(x1 - PORT) / 2 - 3},${y + 4} l6,-8`} stroke={k.ink} strokeWidth="1.1" />}
      {label && (
        <text x={inside ? x1 + 3 : -PORT + 5} y={inside ? y + 2.6 : y - 3.5} className="mod-mono" fontSize={inside ? 7 : 6.5} fill={k.ink} fillOpacity={inside ? 0.85 : 0.6}>
          {label}
        </text>
      )}
    </g>
  );
}

/** Output stub: lit while the cell drives high, dim low, 'X' when metastable. */
function PinOut({ x0, k, s, color, label, inside, bus, steady }) {
  const dur = `${Math.max(0.35, 1.6 - s.util * 1.2).toFixed(2)}s`;
  const toggling = s.active && !s.meta && !steady;
  return (
    <g>
      <line x1={x0} y1="0" x2={PORT} y2="0" stroke={k.ink} strokeOpacity="0.35" strokeWidth="1.6" />
      {s.active && !s.meta && <line x1={x0} y1="0" x2={PORT} y2="0" stroke={color} strokeWidth="2.4" className={toggling ? 'pl-hi' : undefined} style={toggling ? { animationDuration: dur } : undefined} />}
      {s.meta && <line x1={x0} y1="0" x2={PORT} y2="0" stroke="#ffc24b" strokeWidth="2.2" className="wm-flicker" />}
      {bus && <path d={`M${(x0 + PORT) / 2 - 3},4 l6,-8`} stroke={k.ink} strokeWidth="1.1" />}
      {/* logic level at the pin */}
      <g transform={`translate(${PORT - 3.5} -5)`} className="mod-mono" fontSize="8" textAnchor="middle" fontWeight="600">
        {s.meta ? (
          <text fill="#ff5b1f" className="wm-flicker">
            X
          </text>
        ) : toggling ? (
          <>
            <text fill={color} className="pl-hi" style={{ animationDuration: dur }}>
              1
            </text>
            <text fill={k.ink} fillOpacity="0.5" className="pl-lo" style={{ animationDuration: dur }}>
              0
            </text>
          </>
        ) : (
          <text fill={s.active ? color : k.ink} fillOpacity={s.active ? 1 : 0.45}>
            {s.active ? '1' : '0'}
          </text>
        )}
      </g>
      {label && (inside || PORT - x0 > 12) && (
        <text x={inside ? x0 - 3 : x0 + 2} y={inside ? 2.6 : -3.5} textAnchor={inside ? 'end' : 'start'} className="mod-mono" fontSize={inside ? 7 : 6.5} fill={k.ink} fillOpacity={inside ? 0.85 : 0.6}>
          {label}
        </text>
      )}
    </g>
  );
}

function Thermal({ heat = 0, hot, r = 46 }) {
  const h = Math.max(hot ? 0.75 : 0, Math.min(1, (heat - 20) / 80));
  if (h <= 0.02) return null;
  return <circle r={r} fill="url(#pl-heat)" className="wm-heat" style={{ '--h': 0.25 + h * 0.6 }} />;
}

const Wedge = ({ y, k }) => <path d={`M-20,${y - 5} L-13,${y} L-20,${y + 5}`} fill="none" stroke={k.ink} strokeWidth="1.3" />;

/** Probe window on an output pin: the waveform that reaches it, valid share = lit. */
function Probe({ id, k, color, lit, dirty, short, slow, off, tag }) {
  const W = 94;
  const x0 = 38;
  const per = 16;
  const sl = slow ? 4 : 0.01; // late edges lean over
  let d = `M${x0 - per},6`;
  for (let x = x0 - per; x < x0 + W + per; x += per) d += ` L${x + sl},-10 L${x + per / 2},-10 L${x + per / 2 + sl},6 L${x + per},6`;
  const glitch = Array.from({ length: 6 }, (_, i) => `M${x0 + 6 + i * 16},6 l1.5,-9 l1.5,9`).join(' ');
  const status = off || lit < 0.05 ? ['KOSONG', '#ff5b1f'] : slow ? ['TELAT', '#ff5b1f'] : dirty ? ['GLITCH', '#ffc24b'] : short ? ['LEMAH', '#ffc24b'] : ['OK', '#62ffb6'];
  return (
    <g>
      <defs>
        <clipPath id={`sx-p-${id}`}>
          <rect x={x0} y={-24} width={W} height={40} />
        </clipPath>
        <clipPath id={`sx-l-${id}`}>
          <rect x={x0} y={-24} width={W * Math.max(0, Math.min(1, off ? 0 : lit))} height={40} style={{ transition: 'width 0.6s' }} />
        </clipPath>
      </defs>
      <line x1="22" y1="0" x2={x0} y2="0" stroke={k.ink} strokeOpacity="0.4" strokeDasharray="2 2" />
      <rect x={x0} y={-24} width={W} height={40} rx="3" fill={k.screen} stroke={short ? '#ff5b1f' : k.ink} strokeOpacity={short ? 0.7 : 0.35} className={short ? 'xp-breathe' : undefined} />
      <path d={`M${x0},-2 H${x0 + W} M${x0 + W / 2},-24 V16`} stroke={k.ink} strokeOpacity="0.08" />
      <line x1={x0} y1="6" x2={x0 + W} y2="6" stroke={k.ink} strokeOpacity="0.28" strokeWidth="1.2" />
      <g clipPath={`url(#sx-l-${id})`}>
        <g clipPath={`url(#sx-p-${id})`}>
          <path d={d} fill="none" stroke={color} strokeWidth="1.7" className="pl-wave" opacity={0.55 + 0.45 * lit} />
          {dirty && <path d={glitch} fill="none" stroke="#ffc24b" strokeWidth="1.2" className="wm-flicker" />}
        </g>
      </g>
      <text x={x0 + 3} y={-15} className="mod-mono" fontSize="6.5" fill={k.ink} fillOpacity="0.55">
        {tag}
      </text>
      <text x={x0 + W - 3} y={-15} textAnchor="end" className="mod-mono" fontSize="6.5" fontWeight="600" fill={status[1]}>
        {status[0]}
      </text>
    </g>
  );
}

/* ── the symbols ─────────────────────────────────────────────────────── */

export const SymbolSkin = memo(function SymbolSkin({ skin, n, night, util = 0, level = null, lit = 1, color = '#8fb3ff', dirty, short, slow, hot, off, bypassed, heat = 0, pins }) {
  const k = {
    ink: hot ? '#ff8a5c' : mixc('#ede8dd', '#c9c2b4', night),
    body: mixc('#2b2723', '#17171b', night),
    hotBody: mixc('#4a2418', '#2a1612', night),
    bg: mixc('#1f1b18', '#0b0b0d', night),
    screen: mixc('#11161c', '#07090c', night),
    cell: mixc('#3a342d', '#202127', night),
  };
  const pur = n.role === 'source' ? n.purity ?? 1 : n.stock?.pur ?? 1;
  const active = !off && util > 0.03;
  const s = { util, active, meta: active && pur < 0.66 };
  const used = (y) => !pins || pins.has(y * SC);
  const tag = n.tag;
  const op = bypassed ? 0.55 : 1;

  const gate = GATE[skin];
  if (gate) {
    const ins = IN[skin].in;
    return (
      <g opacity={op} transform={`scale(${SC})`}>
        <Thermal heat={heat} hot={hot} r={40} />
        {ins.map((y, i) => (
          <PinIn key={y} y={y} x1={gate.inX} k={k} label={ins.length > 1 ? 'AB'[i] : 'A'} used={used(y)} />
        ))}
        {gate.xor && <path d="M-30,-20 Q-18,0 -30,20" fill="none" stroke={k.ink} strokeWidth="1.7" />}
        <Plate d={gate.body} k={k} hot={hot} />
        {gate.bubble && <circle cx={gate.bubble} cy="0" r="4" fill={k.body} stroke={k.ink} strokeWidth="1.5" />}
        <PinOut x0={gate.out} k={k} s={s} color={color} label="Y" />
        {tag && (
          <text x="-6" y="3" textAnchor="middle" className="mod-mono" fontSize="6.5" fill={k.ink} fillOpacity="0.6">
            {tag}
          </text>
        )}
      </g>
    );
  }

  switch (skin) {
    case 'dff':
    case 'register': {
      const bank = skin === 'register';
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} />
          {bank &&
            [8, 4].map((o) => (
              <path key={o} d={SHAPE.box} fill={k.body} stroke={k.ink} strokeOpacity="0.45" strokeWidth="1.2" transform={`translate(${o} ${-o})`} />
            ))}
          <PinIn y={0} x1={-20} k={k} label="D" inside used={used(0)} bus={bank} />
          <PinIn y={14} x1={-20} k={k} used={used(14)} />
          <Plate d={SHAPE.box} k={k} hot={hot} />
          <Wedge y={14} k={k} />
          <text x="-11" y="16.6" className="mod-mono" fontSize="6" fill={k.ink} fillOpacity="0.75">
            CLK
          </text>
          <text x="0" y="-10" textAnchor="middle" className="mod-mono" fontSize="6.5" fill={k.ink} fillOpacity="0.55">
            {tag ?? (bank ? 'REG[31:0]' : 'DFF')}
          </text>
          <circle cx="23" cy="14" r="2.8" fill={k.body} stroke={k.ink} strokeWidth="1.2" />
          <line x1="26" y1="14" x2="32" y2="14" stroke={k.ink} strokeOpacity="0.5" strokeWidth="1.3" />
          <text x="17" y="16.6" textAnchor="end" className="mod-mono" fontSize="6" fill={k.ink} fillOpacity="0.6">
            QN
          </text>
          <PinOut x0={20} k={k} s={s} color={color} label="Q" inside bus={bank} />
        </g>
      );
    }
    case 'mux':
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} />
          <PinIn y={-12} x1={-14} k={k} label="0" inside used={used(-12)} />
          <PinIn y={12} x1={-14} k={k} label="1" inside used={used(12)} />
          <line x1="0" y1="23" x2="0" y2="34" stroke={k.ink} strokeOpacity="0.7" strokeWidth="1.4" />
          <Plate d={SHAPE.mux} k={k} hot={hot} />
          <text x="3" y="33" className="mod-mono" fontSize="6.5" fill={k.ink} fillOpacity="0.7">
            S
          </text>
          <text x="0" y="3" textAnchor="middle" className="mod-mono" fontSize="6.5" fill={k.ink} fillOpacity="0.55">
            {tag ?? 'MUX'}
          </text>
          <PinOut x0={14} k={k} s={s} color={color} label="Y" />
        </g>
      );
    case 'alu':
    case 'adder':
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} r={50} />
          <PinIn y={-18} x1={-20} k={k} label="A" inside used={used(-18)} bus />
          <PinIn y={18} x1={-20} k={k} label="B" inside used={used(18)} bus />
          <Plate d={SHAPE.alu} k={k} hot={hot} />
          <text x="3" y="3" textAnchor="middle" className="mod-mono" fontSize={skin === 'adder' ? 13 : 8} fontWeight="600" fill={k.ink}>
            {tag ?? (skin === 'adder' ? 'Σ' : 'ALU')}
          </text>
          {skin === 'alu' && (
            <text x="3" y="13" textAnchor="middle" className="mod-mono" fontSize="5.5" fill={active ? color : k.ink} fillOpacity={active ? 0.9 : 0.5}>
              + − & ^
            </text>
          )}
          <PinOut x0={20} k={k} s={s} color={color} label="Y" bus />
        </g>
      );
    case 'comparator':
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} />
          <PinIn y={-12} x1={-20} k={k} used={used(-12)} />
          <PinIn y={12} x1={-20} k={k} used={used(12)} />
          <Plate d={SHAPE.cmp} k={k} hot={hot} />
          <text x="-16" y="-9" className="mod-mono" fontSize="8" fill={k.ink}>
            +
          </text>
          <text x="-16" y="15" className="mod-mono" fontSize="8" fill={k.ink}>
            −
          </text>
          <text x="-6" y="2.6" className="mod-mono" fontSize="5.5" fill={k.ink} fillOpacity="0.6">
            {tag ?? 'A>B'}
          </text>
          <PinOut x0={20} k={k} s={s} color={color} label="Y" />
        </g>
      );
    case 'sram_macro': {
      const lv = Math.max(0, Math.min(1, level ?? 0.5));
      const cols = 8;
      const rows = 6;
      const on = Math.round(lv * cols * rows);
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} r={50} />
          <PinIn y={0} x1={-28} k={k} label="D" inside used={used(0)} bus />
          <Plate d="M-28,-28 H28 V30 H-28 Z" k={k} hot={hot} />
          <text x="-24" y="-19" className="mod-mono" fontSize="6.5" fill={k.ink} fillOpacity="0.75">
            {tag ?? 'SRAM 16K'}
          </text>
          {Array.from({ length: cols * rows }, (_, i) => {
            const r = Math.floor(i / cols);
            const q = i % cols;
            const filled = (rows - 1 - r) * cols + q < on; // written bottom-up
            return <rect key={i} x={-20 + q * 5.2} y={-13 + r * 6.4} width="4" height="4.6" fill={filled ? color : k.cell} opacity={filled ? 0.5 + 0.4 * night : 0.9} />;
          })}
          <PinOut x0={28} k={k} s={s} color={color} label="Q" inside bus />
        </g>
      );
    }
    case 'clockgen': {
      const wave = 'M-18,-2 q2,-7 4,0 t4,0 t4,0 t4,0 t4,0 t4,0';
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} />
          <line x1={-PORT} y1="0" x2="-26" y2="0" stroke={k.ink} strokeOpacity="0.6" strokeWidth="1.4" />
          {/* reference crystal */}
          <g transform={`translate(${-PORT + 4} 0)`} stroke={k.ink} strokeOpacity="0.7" strokeWidth="1.2" fill={k.body}>
            <rect x="-2.5" y="-5" width="5" height="10" />
            <path d="M-5,-6 V6 M5,-6 V6" />
          </g>
          <Plate d="M-26,-22 H26 V22 H-26 Z" k={k} hot={hot} />
          <text x="-22" y="-13" className="mod-mono" fontSize="7" fontWeight="600" fill={k.ink}>
            {tag ?? 'PLL'}
          </text>
          <text x="-22" y="17" className="mod-mono" fontSize="5.5" fill={k.ink} fillOpacity="0.6">
            REF
          </text>
          <path d={wave} fill="none" stroke={active ? color : k.ink} strokeOpacity={active ? 0.9 : 0.4} strokeWidth="1.4" className={s.meta ? 'pl-jitter' : undefined} />
          <circle cx="19" cy="-14" r="2.2" fill={off ? '#2a2c31' : s.meta ? '#ffc24b' : '#62ffb6'} className={active ? 'wm-blink' : undefined} />
          <text x="15" y="-12" textAnchor="end" className="mod-mono" fontSize="5" fill={k.ink} fillOpacity="0.55">
            LOCK
          </text>
          <path d="M8,16 h3 v-6 h3 v6 h3 v-6 h3" fill="none" stroke={active ? color : k.ink} strokeOpacity="0.8" strokeWidth="1" />
          <PinOut x0={26} k={k} s={s} color={color} label="CLK" />
        </g>
      );
    }
    case 'ldo': {
      const rip = Math.max(0, Math.min(1, (0.95 - pur) / 0.4)) * 5;
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} />
          <line x1={-PORT} y1="0" x2="-24" y2="0" stroke={k.ink} strokeOpacity="0.6" strokeWidth="1.4" />
          <line x1="0" y1="18" x2="0" y2="28" stroke={k.ink} strokeOpacity="0.7" strokeWidth="1.4" />
          <path d="M-7,28 H7 M-4.5,31 H4.5 M-2,34 H2" stroke={k.ink} strokeOpacity="0.7" strokeWidth="1.3" />
          <Plate d="M-24,-18 H24 V18 H-24 Z" k={k} hot={hot} />
          <text x="0" y="-7" textAnchor="middle" className="mod-mono" fontSize="7.5" fontWeight="600" fill={k.ink}>
            {tag ?? 'LDO'}
          </text>
          <text x="-21" y="2.6" className="mod-mono" fontSize="5.5" fill={k.ink} fillOpacity="0.6">
            VIN
          </text>
          <text x="21" y="2.6" textAnchor="end" className="mod-mono" fontSize="5.5" fill={k.ink} fillOpacity="0.6">
            VOUT
          </text>
          <path d={rip > 0.3 ? `M-12,10 q1.5,${-rip} 3,0 t3,0 t3,0 t3,0 t3,0 t3,0 t3,0 t3,0` : 'M-12,10 H12'} fill="none" stroke={active ? color : k.ink} strokeOpacity={active ? 0.9 : 0.4} strokeWidth="1.3" />
          <PinOut x0={24} k={k} s={s} color={color} steady />
        </g>
      );
    }
    case 'pad_in':
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Thermal heat={heat} hot={hot} />
          {/* bond pad, ESD clamp to the rails, input buffer */}
          <rect x={-35} y={-8} width="15" height="16" fill="rgba(0,0,0,0.45)" transform="translate(2 3)" />
          <rect x={-35} y={-8} width="15" height="16" fill={k.body} stroke={k.ink} strokeWidth="1.5" />
          <rect x={-32} y={-5} width="9" height="10" fill="none" stroke={k.ink} strokeOpacity="0.5" />
          <line x1="-20" y1="0" x2="-8" y2="0" stroke={k.ink} strokeWidth="1.5" />
          <path d="M-14,0 V-16 M-14,0 V16 M-17.5,-9 h7 l-3.5,-5 z M-17.5,9 h7 l-3.5,5 z M-17,-16 h6 M-17,16 h6" stroke={k.ink} strokeOpacity="0.6" strokeWidth="1" fill="none" />
          <Plate d="M-8,-12 L12,0 L-8,12 Z" k={k} hot={hot} />
          <text x="-27.5" y="17" textAnchor="middle" className="mod-mono" fontSize="5.5" fill={k.ink} fillOpacity="0.6">
            {tag ?? 'PAD'}
          </text>
          <text x="-14" y="-18.5" textAnchor="middle" className="mod-mono" fontSize="5" fill={k.ink} fillOpacity="0.45">
            ESD
          </text>
          <PinOut x0={12} k={k} s={s} color={color} bus />
        </g>
      );
    case 'pin_in':
      return (
        <g opacity={op} transform={`scale(${SC})`}>
          <Plate d="M-33,-9 H2 L12,0 L2,9 H-33 Z" k={k} hot={hot} />
          <text x="-15" y="2.6" textAnchor="middle" className="mod-mono" fontSize="6.5" fill={k.ink}>
            {tag ?? 'IN'}
          </text>
          <PinOut x0={12} k={k} s={s} color={color} />
        </g>
      );
    case 'pad_out':
    case 'pin_out': {
      const pad = skin === 'pad_out';
      const lightOn = !off && lit > 0.05;
      return (
        <g>
          <g transform={`scale(${SC})`}>
            <PinIn y={0} x1={-26} k={k} used={used(0)} bus={pad} />
            {pad ? (
              <>
                <Plate d="M-26,-12 L-4,0 L-26,12 Z" k={k} hot={hot} />
                <line x1="-4" y1="0" x2="2" y2="0" stroke={k.ink} strokeWidth="1.5" />
                <rect x="2" y="-8" width="15" height="16" fill="rgba(0,0,0,0.45)" transform="translate(2 3)" />
                <rect x="2" y="-8" width="15" height="16" fill={k.body} stroke={lightOn ? color : k.ink} strokeWidth="1.5" />
                <rect x="5.5" y="-4.5" width="8" height="9" fill={lightOn ? color : 'none'} fillOpacity={0.25 + 0.5 * lit} stroke={k.ink} strokeOpacity="0.5" />
              </>
            ) : (
              <>
                <Plate d="M-26,-9 H6 L15,0 L6,9 H-26 Z" k={k} hot={hot} />
                <text x="-9" y="2.6" textAnchor="middle" className="mod-mono" fontSize="6" fill={lightOn ? color : k.ink}>
                  OUT
                </text>
              </>
            )}
          </g>
          <Probe id={n.id} k={k} color={color} lit={lit} dirty={dirty} short={short} slow={slow} off={off} tag={tag ?? n.name.split(' ')[1] ?? n.name} />
        </g>
      );
    }
    default:
      return null;
  }
});
