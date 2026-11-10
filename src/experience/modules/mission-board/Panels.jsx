// PLATFORM · instruments around the board (same family as the live shell):
//   top     the ask (a cream order pinned to the table) · one needle · missions
//   bottom  the tray of tokens (cream chips) · the turn track (beats, moves,
//           what lands when) — the board's horizon
//   on it   the inspector: only the actions this object allows, as cream cards

import { motion } from 'framer-motion';
import { X, Undo2, Pin, Crosshair, Hand, Shield, ChevronsUp, Scissors, Move, Hourglass, ScanSearch, PlusCircle, Ban, BadgeCheck, Maximize2, Route, ArrowRight } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { archOf, VERBS, deltaChips, legal, actionsOn, defOf, typeOf, zoneOf, apply, endTurn } from './engine';
import { KIND, SIDE_LABEL, signalTone } from './Figures';
import { TONE } from './Diorama';

export const VERB_ICON = {
  assign_token: Hand,
  reinforce: PlusCircle,
  validate: BadgeCheck,
  scale: Maximize2,
  protect: Shield,
  block: Ban,
  escalate: ChevronsUp,
  cut: Scissors,
  move: Move,
  reroute: Route,
  route: Route,
  hold: Hourglass,
  reveal: ScanSearch,
  inspect: ScanSearch,
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ */
/* The ask: a cream order pinned to the table                          */
/* ------------------------------------------------------------------ */
export function AskNote({ ask, target, zone, answered, onShow, compact }) {
  if (!ask) return null;
  return (
    <motion.div className="xp-paper relative px-4 pt-3 pb-3 min-w-0" initial={{ rotate: -2.5, y: -6, opacity: 0 }} animate={{ rotate: -0.8, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} style={{ transformOrigin: '20% 0%' }}>
      <span className="absolute -top-2 left-5 z-[2] grid place-items-center h-5 w-5 rounded-full" style={{ background: '#c9573f', boxShadow: '0 2px 4px rgba(0,0,0,0.45)' }} aria-hidden>
        <Pin className="h-3 w-3" style={{ color: '#ece6d8' }} />
      </span>
      <div className="relative z-[1] flex items-center gap-2">
        <span className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: answered ? '#2f8f5f' : '#b5431b' }}>
          {answered ? '✓ Sudah dijawab' : 'Yang diminta sekarang'}
        </span>
      </div>
      <h2 className="relative z-[1] xp-serif text-[18px] sm:text-[19px] leading-tight mt-1" style={{ fontWeight: 500 }}>
        {ask.title}
      </h2>
      {ask.body && (
        <p className={`relative z-[1] xp-serif text-[13.5px] leading-snug mt-1 ${compact ? 'line-clamp-2' : ''}`} style={{ color: 'var(--xp-paper-ink-2)' }}>
          {ask.body}
        </p>
      )}
      {target && (
        <button type="button" onClick={onShow} className="relative z-[1] mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 h-7 text-[11.5px] font-semibold" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
          <Crosshair className="h-3.5 w-3.5" /> {target.label}
          {zone && <span className="xp-mono text-[10px] opacity-70">· {zone.label}</span>}
        </button>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* One needle for the main pressure, with the ghost of a pending move  */
/* ------------------------------------------------------------------ */
export function bandsOf(def) {
  const max = def.max ?? 100;
  const lim = clamp((def.limit ?? max * 0.4) / max);
  if (def.better === 'high')
    return [
      [0, lim * 0.6, TONE.bad, 0.5],
      [lim * 0.6, lim, TONE.warn, 0.45],
      [lim, 1, TONE.good, 0.45],
    ];
  return [
    [0, lim, TONE.good, 0.45],
    [lim, lim + (1 - lim) * 0.5, TONE.warn, 0.45],
    [lim + (1 - lim) * 0.5, 1, TONE.bad, 0.5],
  ];
}
export const toneAt = (def, v) => {
  const p = clamp(v / (def.max ?? 100));
  const b = bandsOf(def).find(([a, z]) => p >= a && p <= z + 1e-9);
  return b?.[2] ?? TONE.ink;
};

export function BoardGauge({ def, value, ghost, end, compact }) {
  const max = def.max ?? 100;
  const W = compact ? 168 : 200;
  const ang = (v) => clamp(v / max) * 180 - 90;
  const arc = (a0, a1, r) => {
    const p = (a) => [120 + r * Math.cos(((a - 180) * Math.PI) / 180), 108 + r * Math.sin(((a - 180) * Math.PI) / 180)];
    const [x0, y0] = p(a0 * 180);
    const [x1, y1] = p(a1 * 180);
    return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
  };
  const color = toneAt(def, value);
  const showGhost = ghost != null && Math.round(ghost) !== Math.round(value);
  const lim = def.limit != null ? clamp(def.limit / max) : null;
  const endA = end != null ? ((clamp(end / max) * 180 - 180) * Math.PI) / 180 : null;
  return (
    <div className="flex flex-col items-center select-none" role="img" aria-label={`${def.label} ${value}${showGhost ? `, bila langkah ini ${ghost}` : ''}${end != null ? `, akhir giliran ${end}` : ''}`}>
      <svg width={W} height={W * 0.49} viewBox="0 0 240 118">
        <path d={arc(0, 1, 92)} stroke="rgba(237,232,221,0.08)" strokeWidth="12" fill="none" />
        {bandsOf(def).map(([a, b, c, o], i) => (
          <path key={i} d={arc(a, b, 92)} stroke={c} strokeOpacity={o} strokeWidth="12" fill="none" />
        ))}
        {Array.from({ length: 13 }, (_, i) => {
          const a = ((i * 15 - 180) * Math.PI) / 180;
          return <line key={i} x1={120 + 78 * Math.cos(a)} y1={108 + 78 * Math.sin(a)} x2={120 + (i % 2 ? 72 : 68) * Math.cos(a)} y2={108 + (i % 2 ? 72 : 68) * Math.sin(a)} stroke="rgba(237,232,221,0.3)" />;
        })}
        {lim != null && (
          <line x1={120 + 100 * Math.cos(((lim * 180 - 180) * Math.PI) / 180)} y1={108 + 100 * Math.sin(((lim * 180 - 180) * Math.PI) / 180)} x2={120 + 84 * Math.cos(((lim * 180 - 180) * Math.PI) / 180)} y2={108 + 84 * Math.sin(((lim * 180 - 180) * Math.PI) / 180)} stroke="#ede8dd" strokeWidth="2.5" />
        )}
        {endA != null && (
          <g transform={`translate(${120 + 108 * Math.cos(endA)} ${108 + 108 * Math.sin(endA)}) rotate(${(endA * 180) / Math.PI + 90})`}>
            <path d="M-5,-6 L5,-6 L0,2 Z" fill={toneAt(def, end)} stroke="#0d0d0c" strokeWidth="1" />
          </g>
        )}
        {showGhost && (
          <motion.g style={{ originX: '120px', originY: '108px' }} initial={{ rotate: ang(value) }} animate={{ rotate: ang(ghost) }} transition={{ type: 'spring', stiffness: 140, damping: 14 }}>
            <path d="M118.5,108 L120,30 L121.5,108 Z" fill={TONE.info} opacity="0.8" />
          </motion.g>
        )}
        <motion.g style={{ originX: '120px', originY: '108px' }} animate={{ rotate: ang(value) }} transition={{ type: 'spring', stiffness: 90, damping: 7, mass: 0.9 }}>
          <path d="M118,108 L120,26 L122,108 Z" fill={color} />
        </motion.g>
        <circle cx="120" cy="108" r="7" fill="#0d0d0c" stroke={color} strokeWidth="2" />
        <text x="20" y="116" fontSize="9" fill="rgba(237,232,221,0.45)" fontFamily="var(--xp-mono)">
          0
        </text>
        <text x="220" y="116" fontSize="9" textAnchor="end" fill="rgba(237,232,221,0.45)" fontFamily="var(--xp-mono)">
          {max}
        </text>
      </svg>
      <div className="-mt-1 text-center leading-none flex items-baseline gap-1.5">
        <span className="xp-mono text-[22px] font-medium" style={{ color }}>
          {Math.round(value)}
        </span>
        {showGhost && (
          <span className="xp-mono text-[13px]" style={{ color: TONE.info }}>
            → {Math.round(ghost)}
          </span>
        )}
      </div>
      <div className="mt-1 xp-mono text-[9.5px] tracking-[0.12em] uppercase whitespace-nowrap" style={{ color: 'var(--xp-ink-3)' }}>
        {def.label}
        {def.limit != null && <span> · batas {def.limit}</span>}
      </div>
    </div>
  );
}

/** A secondary pressure as a slim meter with limit tick, ghost and end marker. */
export function Meter({ def, value, ghost, end }) {
  const max = def.max ?? 100;
  const P = (v) => `${clamp(v / max) * 100}%`;
  const color = toneAt(def, value);
  const showGhost = ghost != null && Math.round(ghost) !== Math.round(value);
  return (
    <div className="min-w-[150px]" aria-label={`${def.label} ${value}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="xp-mono text-[9.5px] tracking-[0.12em] uppercase" style={{ color: 'var(--xp-ink-3)' }}>
          {def.label}
        </span>
        <span className="xp-mono text-[13px]" style={{ color }}>
          {Math.round(value)}
          {showGhost && <span style={{ color: TONE.info }}> → {Math.round(ghost)}</span>}
        </span>
      </div>
      <div className="relative h-[6px] mt-1 rounded-full" style={{ background: 'rgba(237,232,221,0.09)' }}>
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: P(value), background: color, transition: 'width 0.45s cubic-bezier(.2,.8,.2,1)' }} />
        {showGhost && <div className="absolute -inset-y-[3px] rounded" style={{ left: P(Math.min(value, ghost)), width: `calc(${P(Math.max(value, ghost))} - ${P(Math.min(value, ghost))})`, border: `1px dashed ${TONE.info}`, background: 'rgba(143,179,255,0.2)' }} />}
        {def.limit != null && <div className="absolute -top-[4px] -bottom-[4px] w-[2px]" style={{ left: P(def.limit), background: '#ede8dd' }} />}
        {end != null && Math.round(end) !== Math.round(value) && <div className="absolute -top-[9px] h-0 w-0" style={{ left: P(end), transform: 'translateX(-4px)', borderLeft: '4px solid transparent', borderRight: '4px solid transparent', borderTop: `6px solid ${toneAt(def, end)}` }} />}
      </div>
      <div className="mt-1 xp-mono text-[9px]" style={{ color: 'var(--xp-ink-4)' }}>
        {def.better === 'high' ? `min ${def.limit ?? '—'}` : `maks ${def.limit ?? '—'}`}
        {end != null && Math.round(end) !== Math.round(value) && <span style={{ color: toneAt(def, end) }}> · akhir {Math.round(end)}</span>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Turn track: beats, the moves you made, and what lands when          */
/* ------------------------------------------------------------------ */
export function TurnTrack({ pack, s, ghost, ghostAction, onUndo, committed }) {
  const max = s.maxMoves;
  const beats = Array.from({ length: max + 1 }, (_, i) => i);
  const pend = pack.content.signals
    .filter((g) => g.eta != null)
    .map((g) => {
      const st = s.signals[g.id];
      const gs = ghost?.signals[g.id];
      return { g, st, eta: st.eta, ghostEta: gs && gs.eta !== st.eta ? gs.eta : null, ghostGone: gs && st.status === 'open' && gs.status === 'resolved' };
    })
    .filter((x) => x.st.status === 'open' || x.st.status === 'landed' || x.st.status === 'missed');
  const col = (b) => `${(b / (max + 0.7)) * 100}%`;
  return (
    <div className="relative h-full min-w-0 select-none" aria-label="Lintasan giliran">
      <div className="flex items-center justify-between">
        <span className="xp-kicker">Giliran · {Math.min(s.moves.length, max)}/{max} langkah</span>
        {s.moves.length > 0 && !committed && (
          <button type="button" onClick={onUndo} className="xp-btn xp-btn-ghost h-7 px-2 text-[11.5px]" aria-label="Batalkan langkah terakhir">
            <Undo2 className="h-3.5 w-3.5" /> Batalkan
          </button>
        )}
      </div>
      <div className="relative mt-2 h-[96px]">
        {/* the line of time */}
        <div className="absolute left-0 right-0 top-[44px] h-px" style={{ background: 'var(--xp-line-3)' }} />
        <div className="absolute top-[44px] h-px right-0" style={{ left: col(max + 0.35), background: 'repeating-linear-gradient(90deg, var(--xp-line-3) 0 3px, transparent 3px 7px)' }} />
        <div className="absolute top-[36px] bottom-[34px] w-[2px] rounded" style={{ left: col(Math.min(max, s.beat)), background: '#ede8dd', transition: 'left 0.45s cubic-bezier(.2,.8,.2,1)' }} />
        {beats.map((b) => (
          <div key={b} className="absolute top-[40px] -translate-x-1/2" style={{ left: col(b) }}>
            <div className="h-[9px] w-[9px] rounded-full border" style={{ background: b <= s.beat ? '#ede8dd' : '#0d0d0c', borderColor: 'var(--xp-line-3)' }} />
          </div>
        ))}
        <span className="absolute top-[52px] -translate-x-1/2 xp-mono text-[9px] uppercase tracking-[0.1em]" style={{ left: col(0), color: 'var(--xp-ink-4)' }}>
          kini
        </span>
        <span className="absolute top-[52px] right-0 xp-mono text-[9px] uppercase tracking-[0.1em]" style={{ color: 'var(--xp-ink-4)' }}>
          berikut ›
        </span>
        {/* moves above the line */}
        {beats.slice(1).map((b) => {
          const m = s.moves[b - 1];
          const isGhost = !m && ghostAction && b === s.moves.length + 1;
          const I = m ? VERB_ICON[m.verb] ?? Hand : isGhost ? VERB_ICON[ghostAction.verb] ?? Hand : null;
          return (
            <div key={`m${b}`} className="absolute top-0 -translate-x-1/2" style={{ left: col(b) }}>
              {m ? (
                <motion.div initial={{ y: -10, opacity: 0, rotate: -6 }} animate={{ y: 0, opacity: 1, rotate: 0 }} className="xp-paper relative flex items-center gap-1 pl-1 pr-2 h-[30px] max-w-[112px]" title={m.label}>
                  <span className="relative z-[1] grid place-items-center h-[22px] w-[22px] rounded-md flex-none" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
                    <I className="h-3 w-3" />
                  </span>
                  <span className="relative z-[1] text-[10.5px] font-bold leading-[1.05] truncate">{m.label}</span>
                </motion.div>
              ) : isGhost ? (
                <div className="flex items-center gap-1 pl-1 pr-2 h-[30px] max-w-[112px] rounded-[10px] border border-dashed" style={{ borderColor: TONE.info, color: TONE.info, background: 'rgba(143,179,255,0.1)' }}>
                  <I className="h-3.5 w-3.5 flex-none" />
                  <span className="text-[10.5px] font-semibold truncate">{ghostAction.label}</span>
                </div>
              ) : (
                <div className="grid place-items-center h-[30px] w-[54px] rounded-[10px] border border-dashed xp-mono text-[9.5px]" style={{ borderColor: 'var(--xp-line-2)', color: 'var(--xp-ink-4)' }}>
                  {b}
                </div>
              )}
            </div>
          );
        })}
        {/* what lands below the line */}
        {pend.map(({ g, st, eta, ghostEta, ghostGone }) => {
          const I = st.hidden ? KIND.clue.I : KIND[g.kind]?.I ?? Hourglass;
          const tone = TONE[signalTone(g, st)];
          const at = Math.min(max + 0.62, eta);
          const done = st.status !== 'open';
          return (
            <div key={g.id}>
              <div className="absolute top-[64px] -translate-x-1/2 flex flex-col items-center" style={{ left: col(at), opacity: ghostEta != null || ghostGone ? 0.4 : 1, transition: 'left 0.45s' }} title={`${g.label} · ketukan ${eta}`}>
                <span className="grid place-items-center h-[20px] w-[20px] rounded-full" style={{ background: done ? (st.status === 'landed' ? TONE.bad : '#3a3631') : '#ece6d8', border: `1.5px solid ${tone}` }}>
                  <I className="h-3 w-3" style={{ color: done ? '#1a1915' : tone === TONE.warn ? '#b07800' : tone === TONE.gold ? '#a8781a' : tone }} />
                </span>
                <span className="xp-mono text-[9px] mt-0.5 whitespace-nowrap max-w-[96px] truncate" style={{ color: st.status === 'landed' ? TONE.bad : 'var(--xp-ink-3)', textDecoration: ghostGone ? 'line-through' : 'none' }}>
                  {st.status === 'landed' ? 'mendarat' : st.status === 'missed' ? 'lewat' : st.hidden ? '?' : g.label}
                </span>
              </div>
              {ghostEta != null && (
                <div className="absolute top-[64px] -translate-x-1/2 flex flex-col items-center" style={{ left: col(Math.min(max + 0.62, ghostEta)) }}>
                  <span className="grid place-items-center h-[20px] w-[20px] rounded-full border border-dashed" style={{ borderColor: TONE.info, background: 'rgba(143,179,255,0.15)' }}>
                    <I className="h-3 w-3" style={{ color: TONE.info }} />
                  </span>
                  <span className="xp-mono text-[9px] mt-0.5 whitespace-nowrap" style={{ color: TONE.info }}>
                    {ghostEta > max ? 'tertunda' : `ketukan ${ghostEta}`}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tray: tokens you bring onto the board (cream chips)                  */
/* ------------------------------------------------------------------ */
export function Tray({ pack, s, armed, onDown, onKey }) {
  const tokens = pack.content.tokens;
  if (!tokens.length)
    return (
      <div className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
        Tidak ada token — sentuh benda di papan untuk bertindak.
      </div>
    );
  return (
    <div>
      <div className="xp-kicker mb-2">Baki token · seret ke papan</div>
      <div className="flex items-stretch gap-2 overflow-x-auto xp-noscroll pb-1 -mb-1 pt-1">
        {tokens.map((t) => {
          const n = s.tokens[t.id] ?? 0;
          const targets = pack.content.actions.filter((a) => a.token === t.id && legal(pack, s, a).ok).length;
          const disabled = n <= 0 || targets === 0;
          const I = glyph(t.glyph);
          const isArmed = armed === t.id;
          return (
            <motion.button
              key={t.id}
              type="button"
              data-token={t.id}
              disabled={disabled}
              onPointerDown={(e) => !disabled && onDown(e, t)}
              onKeyDown={(e) => onKey(e, t)}
              animate={{ y: isArmed ? -6 : 0, rotate: isArmed ? -2 : 0 }}
              whileHover={disabled ? undefined : { y: isArmed ? -6 : -3 }}
              className="xp-paper relative text-left pl-2 pr-3 py-1.5 flex items-center gap-2 touch-none shrink-0 disabled:opacity-50"
              style={{ cursor: disabled ? 'default' : 'grab', outline: isArmed ? '2px solid #f0c35a' : 'none', outlineOffset: 2 }}
              aria-pressed={isArmed}
              aria-label={`${t.label}, ${n} tersisa. ${disabled ? 'Tidak bisa dipakai sekarang' : 'Seret ke papan, atau tekan Enter lalu pilih sasaran'}`}
            >
              <span className="relative z-[1] grid place-items-center h-9 w-9 rounded-full shrink-0" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)', boxShadow: 'inset 0 0 0 2px rgba(236,230,216,0.25), inset 0 0 0 4px var(--xp-paper-ink)' }}>
                <I className="h-4 w-4" />
              </span>
              <span className="relative z-[1] leading-tight">
                <span className="block text-[12px] font-bold whitespace-nowrap">
                  {t.label} <span className="xp-mono text-[10.5px] font-medium" style={{ color: 'var(--xp-paper-ink-3)' }}>×{n}</span>
                </span>
                <span className="block xp-mono text-[9.5px] whitespace-nowrap" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {n <= 0 ? 'habis' : targets === 0 ? 'tak ada sasaran' : isArmed ? 'pilih sasaran yang menyala' : `${targets} sasaran · ${t.hint ?? 'seret'}`}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Inspector: what this object is, and only the moves it allows         */
/* ------------------------------------------------------------------ */
export function Inspector({ pack, s, id, onClose, onPlay, onGhost, onSelect, mobile, armed }) {
  const t = typeOf(pack, id);
  const def = defOf(pack, id);
  if (!def) return null;
  const c = pack.content;
  const zoneId = zoneOf(pack, s, id);
  const zone = c.zones.find((z) => z.id === zoneId);
  const acts = actionsOn(pack, id);
  let sub = '';
  let body = null;
  if (t === 'signal') {
    const st = s.signals[id];
    const kind = KIND[def.kind]?.label ?? def.kind;
    sub = `${st.hidden ? 'belum terbaca' : kind} · ${zone?.label ?? ''}`;
    const left = st.eta != null ? Math.max(0, st.eta - s.beat) : null;
    body = (
      <>
        <p className="xp-serif text-[13.5px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
          {st.hidden ? 'Ada sesuatu di sini yang belum terbaca. Baca dulu untuk melihat apa — dan apa yang bisa dilakukan.' : def.detail}
        </p>
        {st.status === 'open' && left != null && !st.hidden && (
          <div className="rounded-md px-2.5 py-2 text-[12px] leading-snug" style={{ background: 'rgba(255,194,75,0.08)', color: TONE.warn }}>
            <Hourglass className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
            {def.kind === 'opportunity' ? 'Lewat' : 'Mendarat'} {left === 0 ? 'sekarang' : `dalam ${left} ketukan`}
            {def.on_land?.delta && (
              <span className="xp-mono">
                {' '}
                · {deltaChips(pack, def.on_land.delta).map((d) => d.text).join(' · ')}
              </span>
            )}
            {def.on_land?.down && <span> · {defOf(pack, def.on_land.down)?.label} lumpuh</span>}
          </div>
        )}
        {st.status !== 'open' && (
          <div className="rounded-md px-2.5 py-2 text-[12px]" style={{ background: st.status === 'resolved' ? 'rgba(98,255,182,0.08)' : 'rgba(255,91,31,0.1)', color: st.status === 'resolved' ? TONE.good : TONE.bad }}>
            {st.status === 'resolved' ? 'Tertangani.' : st.status === 'landed' ? def.on_land?.text ?? 'Sudah mendarat.' : 'Kesempatan lewat.'}
          </div>
        )}
      </>
    );
  } else if (t === 'actor') {
    const a = s.actors[id];
    sub = `${def.role ?? ''}${def.role ? ' · ' : ''}${SIDE_LABEL[def.side] ?? ''} · ${zone?.label ?? ''}`;
    const sigs = c.signals.filter((g) => g.actor_id === id);
    body = (
      <>
        {a.down && (
          <div className="rounded-md px-2.5 py-2 text-[12px]" style={{ background: 'rgba(255,91,31,0.1)', color: TONE.bad }}>
            Lumpuh — tidak bisa diperintah giliran ini.
          </div>
        )}
        {s.shields[id] && (
          <div className="rounded-md px-2.5 py-2 text-[12px]" style={{ background: 'rgba(143,179,255,0.08)', color: TONE.info }}>
            Dilindungi: dampak yang mendarat di sini dibagi dua dan tidak melumpuhkan.
          </div>
        )}
        {sigs.length > 0 && <ObjList pack={pack} s={s} ids={sigs.map((g) => g.id)} onSelect={onSelect} />}
      </>
    );
  } else if (t === 'zone') {
    sub = `zona${def.hint ? ` · ${def.hint}` : ''}`;
    const here = [...c.actors.filter((a) => s.actors[a.id]?.zone === id).map((a) => a.id), ...c.signals.filter((g) => !g.actor_id && g.zone_id === id).map((g) => g.id)];
    body = (
      <>
        {s.shields[id] && (
          <div className="rounded-md px-2.5 py-2 text-[12px]" style={{ background: 'rgba(143,179,255,0.08)', color: TONE.info }}>
            Zona dilindungi: dampak yang mendarat di sini dibagi dua.
          </div>
        )}
        <ObjList pack={pack} s={s} ids={here} onSelect={onSelect} />
      </>
    );
  }
  const playable = acts.filter((a) => !s.used[a.id]);
  const used = acts.filter((a) => s.used[a.id]);
  return (
    <div className="grid gap-3" onPointerDown={(e) => e.stopPropagation()}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-bold leading-tight" style={{ fontVariationSettings: "'wdth' 85" }}>
            {s.signals[id]?.hidden ? 'Belum terbaca' : def.label}
          </div>
          <div className="xp-mono text-[10.5px] mt-1" style={{ color: 'var(--xp-ink-3)' }}>
            {sub}
          </div>
        </div>
        <button className="xp-btn h-8 w-8 p-0 grid place-items-center flex-none" onClick={onClose} aria-label="Tutup">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {body}
      {playable.length > 0 && (
        <div className="grid gap-2" role="group" aria-label="Langkah yang bisa dilakukan">
          {playable.map((a) => (
            <ActionCard key={a.id} pack={pack} s={s} a={a} onPlay={onPlay} onGhost={onGhost} mobile={mobile} armed={armed === a.id} />
          ))}
        </div>
      )}
      {used.length > 0 && (
        <div className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
          Sudah dilakukan: {used.map((a) => a.label).join(' · ')}
        </div>
      )}
      {!acts.length && (
        <p className="text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
          Tidak ada langkah langsung pada benda ini — lihat benda di sekitarnya.
        </p>
      )}
    </div>
  );
}

function ObjList({ pack, s, ids, onSelect }) {
  if (!ids.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {ids.map((oid) => {
        const d = defOf(pack, oid);
        const st = s.signals[oid];
        const tone = st ? TONE[signalTone(d, st)] : 'var(--xp-ink-2)';
        return (
          <button key={oid} type="button" onClick={() => onSelect(oid)} className="xp-chip h-7 normal-case tracking-normal text-[11px]" style={{ color: tone, borderColor: 'var(--xp-line-2)', fontFamily: 'var(--xp-sans)' }}>
            {st ? (st.hidden ? '?' : d.label) : d.label} <ArrowRight className="h-3 w-3" />
          </button>
        );
      })}
    </div>
  );
}

/** What playing this would do, in words the player reads in one glance. */
export function effectsOf(pack, s, a) {
  const c = pack.content;
  const out = [];
  const name = (id) => (s.signals[id]?.hidden && !(a.reveals ?? []).includes(id) ? '?' : defOf(pack, id)?.label ?? id);
  if ((a.resolves ?? []).length) out.push(`menuntaskan ${a.resolves.map(name).join(', ')}`);
  if ((a.reveals ?? []).length) out.push(`membuka ${a.reveals.filter((id) => c.signals.some((g) => g.id === id)).map((id) => defOf(pack, id)?.label ?? id).join(', ') || 'yang tersembunyi'}`);
  if (a.move_to) out.push(`pindah ke ${c.zones.find((z) => z.id === a.move_to)?.label ?? a.move_to}`);
  if (a.delay) out.push(`menunda ${a.delay} ketukan`);
  const arch = archOf(a.verb);
  if (arch === 'shield') out.push('dampak di sini dibagi dua');
  if (a.token) out.push(`pakai 1 ${defOf(pack, a.token)?.label ?? a.token} (sisa ${Math.max(0, (s.tokens[a.token] ?? 0) - 1)})`);
  // what time passing does on this beat
  const nxt = apply(pack, s, a);
  const landed = nxt.events.slice(s.events.length).filter((e) => e.kind === 'land');
  for (const e of landed) out.push(`⚠ waktu maju: ${defOf(pack, e.id)?.label} mendarat`);
  return out;
}

export function ActionCard({ pack, s, a, onPlay, onGhost, mobile, armed }) {
  const ok = legal(pack, s, a);
  const I = VERB_ICON[a.verb] ?? Hand;
  const chips = deltaChips(pack, a.delta);
  const fx = effectsOf(pack, s, a);
  return (
    <motion.button
      type="button"
      disabled={!ok.ok}
      onClick={() => ok.ok && onPlay(a.id)}
      onPointerEnter={() => ok.ok && !mobile && onGhost(a.id)}
      onPointerLeave={() => !mobile && onGhost(null)}
      onFocus={() => ok.ok && onGhost(a.id)}
      onBlur={() => onGhost(null)}
      whileHover={ok.ok ? { y: -2 } : undefined}
      whileTap={ok.ok ? { scale: 0.98 } : undefined}
      className="xp-paper relative text-left pl-2.5 pr-3 py-2.5 flex items-start gap-2.5 disabled:opacity-55"
      data-action={a.id}
      style={armed ? { outline: `2px dashed ${TONE.info}`, outlineOffset: 2 } : undefined}
      aria-label={`${a.label}. ${chips.map((d) => d.text).join(', ')}. ${fx.join(', ')}${ok.ok ? '' : `. ${ok.why}`}`}
    >
      <span className="relative z-[1] grid place-items-center h-9 w-9 rounded-lg shrink-0" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
        <I className="h-4 w-4" />
      </span>
      <span className="relative z-[1] min-w-0 flex-1">
        <span className="block xp-mono text-[9px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
          {VERBS[a.verb]?.word ?? a.verb} · 1 langkah
        </span>
        <span className="block text-[14.5px] font-extrabold leading-tight mt-0.5" style={{ fontVariationSettings: "'wdth' 82" }}>
          {a.label}
        </span>
        {chips.length > 0 && (
          <span className="mt-1.5 flex flex-wrap gap-1">
            {chips.map((d) => (
              <span key={d.id} className="xp-mono text-[10.5px] font-semibold rounded px-1.5 py-[1px]" style={{ background: d.good ? 'rgba(47,143,95,0.14)' : 'rgba(181,67,27,0.12)', color: d.good ? '#1f7a4f' : '#b5431b' }}>
                {d.text}
              </span>
            ))}
          </span>
        )}
        {(fx.length > 0 || !ok.ok) && (
          <span className="block xp-serif text-[12px] leading-snug mt-1" style={{ color: ok.ok ? 'var(--xp-paper-ink-2)' : '#b5431b' }}>
            {ok.ok ? fx.join(' · ') : ok.why}
          </span>
        )}
        {armed && (
          <span className="block xp-mono text-[10px] font-semibold mt-1.5" style={{ color: '#3b63c4' }}>
            Ramalan tampil di papan · ketuk lagi untuk memainkan
          </span>
        )}
      </span>
    </motion.button>
  );
}

export { endTurn };
