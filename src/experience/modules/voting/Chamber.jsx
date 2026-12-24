// PLATFORM · Voting — the chamber pieces: geometry, the wooden hemicycle,
// the seats (brass medallions with a lean chip) and the ballot boxes (3/4
// illustrated urns whose chip column is the tally). Content never draws here:
// it only names actors and options; colour and glyph are assigned by index.

import { motion } from 'framer-motion';
import { glyph } from '../kit/glyphs';
import { useMouth } from '../../voice/useVoice';
import { whoKey } from '../../voice/cast';
import { Person as Figure } from '../../people/Person';

export const OPT_COLORS = ['#ff8a4c', '#8fb3ff', '#62ffb6', '#ffc24b', '#d59bff', '#ff7aa8'];
const SUITS = ['diamond', 'circle', 'triangle', 'square', 'hexagon', 'octagon'];
export const colorOf = (o) => OPT_COLORS[(o?.index ?? 0) % OPT_COLORS.length];
export const glyphOf = (o) => glyph(o?.glyph ?? SUITS[(o?.index ?? 0) % SUITS.length]);

/** Seat + urn positions. x in % of width, y in px of the stage height. */
export function geometry(nA, nO, compact) {
  const H = compact ? 376 : 462; // room for two-line policy labels under the urns
  const rx = compact ? 38 : 42;
  const a0 = compact ? 1.12 : 1.05;
  const cy = compact ? 0.5 : 0.7;
  const ry = compact ? 0.42 : 0.57;
  const seats = Array.from({ length: nA }, (_, i) => {
    const t = nA === 1 ? 0.5 : i / (nA - 1);
    const th = Math.PI * (a0 + (3 - 2 * a0) * t);
    return { x: 50 + rx * Math.cos(th), y: H * (cy + ry * Math.sin(th)) };
  });
  const span = compact ? Math.min(74, (nO - 1) * 26) : Math.min(62, (nO - 1) * 19);
  const urnW = compact ? (nO > 3 ? 66 : 76) : 100;
  const urnTop = H - (compact ? 118 : 126);
  const urns = Array.from({ length: nO }, (_, j) => ({ x: nO === 1 ? 50 : 50 - span / 2 + (span * j) / (nO - 1), y: urnTop }));
  return { H, seats, urns, urnW, urnTop, colMax: compact ? 58 : 96, rx, cy, ry, a0 };
}

/** The room: floor rug, the wooden hemicycle desk under the seats, the chair's lectern. */
export function Room({ g }) {
  const pts = [];
  for (let k = 0; k <= 40; k++) {
    const th = Math.PI * (g.a0 - 0.03 + (3 - 2 * g.a0 + 0.06) * (k / 40));
    pts.push(`${50 + g.rx * Math.cos(th)},${(g.cy + g.ry * Math.sin(th)) * 100}`);
  }
  const d = `M${pts.join(' L')}`;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <defs>
        <radialGradient id="vot-rug" cx="50%" cy="70%" r="50%">
          <stop offset="0" stopColor="#4a3b2f" stopOpacity="0.85" />
          <stop offset="1" stopColor="#2c2622" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy={g.cy * 100 + 8} rx="40" ry="34" fill="url(#vot-rug)" />
      {/* desk: dark body, wood top, cream edge light */}
      <path d={d} fill="none" stroke="#120e0b" strokeWidth="58" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity="0.55" transform="translate(0 2.2)" />
      <path d={d} fill="none" stroke="#3d2f25" strokeWidth="50" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke="#5b4535" strokeWidth="40" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke="rgba(255,224,170,0.16)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" transform="translate(0 -2.6)" />
      <path d={d} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1" strokeDasharray="1 3" vectorEffect="non-scaling-stroke" transform="translate(0 2.6)" />
    </svg>
  );
}

/** A soft ring around a seat while that actor's voice line plays; it swells
 *  with the mouth (only this span re-renders at the flap rate). */
function SeatVoice({ a }) {
  const m = useMouth(whoKey(a));
  return m >= 0 ? <span className="vot-voice" data-m={m} aria-hidden /> : null;
}

/** Who points where: the one being read, and anyone your vote just moved. */
export function Beams({ list, reduce }) {
  return (
    <svg className="vot-beams" aria-hidden>
      {list.map((b) => (
        <motion.line
          key={b.key}
          x1={`${b.from.x}%`}
          y1={b.from.y}
          x2={`${b.to.x}%`}
          y2={b.to.y}
          stroke={b.color}
          strokeWidth={b.strong ? 6 : 4}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0, opacity: 0.2 }}
          animate={{ pathLength: 1, opacity: b.strong ? 0.95 : 0.6 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        />
      ))}
    </svg>
  );
}

/** One council seat. */
export function Seat({ a, pos, opt, certainty, phase, badge, badgeTone, on, compact, onPick, voted }) {
  const size = compact ? 40 : 54;
  const C = opt ? glyphOf(opt) : null;
  const col = opt ? colorOf(opt) : '#6b645a';
  const ring = 2 * Math.PI * (size / 2 + 4);
  return (
    <motion.button
      type="button"
      className="vot-seat"
      style={{ left: `${pos.x}%`, top: pos.y, x: '-50%', y: '-50%' }}
      data-on={on ? 'true' : 'false'}
      data-absent={a.present ? 'false' : 'true'}
      data-testid={`seat-${a.id}`}
      onClick={onPick}
      aria-label={`${a.name}, ${a.role}. ${a.present ? (opt ? `Condong ke ${opt.label}` : 'Belum terbaca') : 'Tidak hadir'}. Ketuk untuk membaca sikapnya.`}
      animate={badge ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <span className="vot-medal" style={{ width: size, height: size, fontSize: compact ? 12 : 14 }}>
        <svg className="absolute pointer-events-none" style={{ left: -6, top: -6, width: size + 12, height: size + 12 }} aria-hidden>
          <circle cx={size / 2 + 6} cy={size / 2 + 6} r={size / 2 + 4} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="3" />
          {opt && a.present && (
            <motion.circle
              cx={size / 2 + 6}
              cy={size / 2 + 6}
              r={size / 2 + 4}
              fill="none"
              stroke={col}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${ring} ${ring}`}
              initial={false}
              animate={{ strokeDashoffset: ring * (1 - (voted ? 1 : certainty)) }}
              transform={`rotate(-90 ${size / 2 + 6} ${size / 2 + 6})`}
              opacity={voted ? 1 : 0.85}
            />
          )}
        </svg>
        <SeatVoice a={a} />
        {/* the faction in person: a face (or a few) that leans with them */}
        <span className="absolute inset-0 rounded-full overflow-hidden grid place-items-center" aria-hidden>
          <Figure who={a} mood={!a.present ? -0.15 : badgeTone === 'bad' ? -0.45 : on ? 0.35 : 0.1} size={size} round />
        </span>
        {a.present && (
          <motion.span
            key={opt?.id ?? 'none'}
            className="vot-lean"
            style={{ width: compact ? 18 : 22, height: compact ? 18 : 22, background: opt ? col : '#8c8577' }}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
          >
            {C ? <C className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} strokeWidth={2.6} /> : <span className="xp-mono text-[12px] font-bold">?</span>}
          </motion.span>
        )}
        {badge && (
          <span className="vot-badge" style={badgeTone === 'bad' ? { background: '#ff5b1f', color: '#14110e' } : badgeTone === 'info' ? { background: '#8fb3ff', color: '#14110e' } : undefined}>
            {badge}
          </span>
        )}
      </span>
      <span className={`vot-label ${compact ? 'text-[12px] max-w-[78px]' : 'text-[13px] max-w-[120px]'} truncate leading-tight`}>{a.name}</span>
      {!compact && (
        <span className="xp-mono text-[12px] leading-none -mt-0.5 max-w-[124px] truncate" style={{ color: 'rgba(237,232,221,0.55)' }}>
          {a.present ? a.role : 'tidak hadir'}
        </span>
      )}
      {a.weight !== 1 && (
        <span className="xp-mono text-[12px] leading-none px-1.5 py-[2px] rounded" style={{ background: 'rgba(176,141,87,0.25)', color: '#e6c690' }}>
          bobot ×{a.weight}
        </span>
      )}
    </motion.button>
  );
}

/** One ballot box: illustrated urn, the chip column (tally), the ghost (forecast). */
export function Urn({ o, pos, w, score, ghost, unit, label, mine, vetoMine, vetoed, won, lost, hot, compact, onDrop, disabled, reduce, sub }) {
  const col = colorOf(o);
  const G = glyphOf(o);
  const cw = compact ? 22 : 30;
  const h = Math.max(0, score * unit);
  const gh = ghost != null ? Math.max(0, ghost * unit) : 0;
  const top = Math.max(h, gh);
  return (
    <button
      type="button"
      className="vot-urn"
      style={{ left: `${pos.x}%`, top: pos.y, width: w }}
      data-hot={hot ? 'true' : 'false'}
      data-lost={lost ? 'true' : 'false'}
      data-urn={o.id}
      data-testid={`urn-${o.id}`}
      onClick={onDrop}
      disabled={disabled}
      aria-label={`${o.kicker}: ${o.label}. ${label}${mine ? `. Suaramu: ${mine}` : ''}${vetoed ? '. Diveto.' : ''}`}
    >
      {/* chip column (tally) and ghost */}
      <span className="absolute left-0 right-0" style={{ top: compact ? 9 : 12, height: 0 }}>
        {ghost != null && gh > 0 && <span className="vot-col vot-col-ghost" style={{ width: cw + 6, height: gh + 3 }} />}
        <motion.span
          className="vot-col"
          style={{
            width: cw,
            background: `repeating-linear-gradient(to top, ${col} 0 ${compact ? 5 : 6}px, rgba(0,0,0,0.35) ${compact ? 5 : 6}px ${compact ? 6 : 7}px)`,
            boxShadow: `0 0 ${won ? 22 : 0}px ${col}`,
          }}
          initial={false}
          animate={{ height: h }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 20 }}
        />
        <motion.span
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-center"
          style={{ bottom: 6, color: ghost != null && !score ? '#8fb3ff' : '#f3ecdf', fontSize: compact ? 11 : 13, fontWeight: 600 }}
          initial={false}
          animate={{ y: -top }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22 }}
        >
          <span className="vot-label" style={{ WebkitTextStrokeWidth: 3 }}>
            {sub}
          </span>
        </motion.span>
      </span>
      {/* the box */}
      <svg viewBox="0 0 100 62" className="vot-box w-full overflow-visible" aria-hidden style={{ transition: 'filter .2s' }}>
        <ellipse cx="50" cy="60" rx="46" ry="5" fill="rgba(0,0,0,0.45)" />
        <path d="M6 15 L50 4 L94 15 L50 26 Z" fill={won ? '#7a5d45' : '#5d4838'} />
        <path d="M37 13.6 L50 10.4 L63 13.6 L50 16.8 Z" fill="#0d0a08" />
        <path d="M6 15 L50 26 L50 60 L6 49 Z" fill="#3f3127" />
        <path d="M94 15 L50 26 L50 60 L94 49 Z" fill="#2c221b" />
        <path d="M6 31 L50 42 L50 47 L6 36 Z" fill={col} opacity="0.9" />
        <path d="M94 31 L50 42 L50 47 L94 36 Z" fill={col} opacity="0.6" />
        <path d="M6 15 L50 26 L94 15" fill="none" stroke="rgba(255,226,180,0.28)" strokeWidth="1" />
        <circle cx="28" cy="40" r="7.5" fill="#191512" stroke="#b08d57" strokeWidth="1.5" />
      </svg>
      <span className="absolute grid place-items-center" style={{ left: '28%', top: w * 0.4, transform: 'translate(-50%, -50%)', width: compact ? 9 : 12, height: compact ? 9 : 12, color: col }}>
        <G className="h-full w-full" strokeWidth={2.6} />
      </span>
      {/* your token on the box */}
      {mine && (
        <motion.span
          className="vot-chip absolute"
          style={{ right: compact ? 2 : 6, top: compact ? 18 : 26, width: compact ? 22 : 26, height: compact ? 22 : 26, background: '#f3ecdf', fontSize: compact ? 10 : 11 }}
          initial={reduce ? false : { y: -40, scale: 1.4, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 520, damping: 20 }}
        >
          {mine}
        </motion.span>
      )}
      {(vetoed || vetoMine) && (
        <svg className="vot-x" viewBox="0 0 40 40" aria-hidden>
          <path d="M8 8 L32 32 M32 8 L8 32" stroke={vetoed ? '#ff5b1f' : 'rgba(255,91,31,0.6)'} strokeWidth="6" strokeLinecap="round" />
        </svg>
      )}
      <span className="vot-tag" style={{ width: compact ? w + 16 : w + 24 }}>
        <span className={`block font-extrabold leading-[1.12] ${compact ? 'text-[13px]' : 'text-[14.5px]'} line-clamp-3`} style={{ fontVariationSettings: "'wdth' 76" }}>
          {o.label}
        </span>
      </span>
    </button>
  );
}
