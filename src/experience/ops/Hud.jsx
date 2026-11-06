import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, Sun, Moon, CloudLightning, Flame, TrendingUp, Battery, Send, Truck, X, ArrowRight } from 'lucide-react';
import { HoldToCommit } from '../decisions/HoldToCommit';
import { sfx } from '../sound';

const fmt = (n, d = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (t, dur) => `${(t / dur) * 100}%`;

/* ------------------------------------------------------------------ */
/* Balance: one needle instead of a wall of numbers                    */
/* ------------------------------------------------------------------ */
export function Balance({ freq, supply, load }) {
  const lo = 49.4;
  const hi = 50.6;
  const ang = ((Math.max(lo, Math.min(hi, freq)) - lo) / (hi - lo)) * 180 - 90;
  const arc = (a0, a1, r) => {
    const p = (a) => [120 + r * Math.cos(((a - 180) * Math.PI) / 180), 108 + r * Math.sin(((a - 180) * Math.PI) / 180)];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
  };
  const band = (f) => ((f - lo) / (hi - lo)) * 180;
  const ok = freq >= 49.8 && freq <= 50.2;
  const warn = freq >= 49.65 && freq < 49.8;
  const col = ok ? '#62ffb6' : warn ? '#ffc24b' : '#ff5b1f';
  const ratio = load > 0 ? supply / load : 1;
  return (
    <div className="flex flex-col items-center select-none" aria-label={`Keseimbangan ${fmt(freq, 2)} hertz`}>
      <svg width="210" height="103" viewBox="0 0 240 118">
        <path d={arc(0, 180, 92)} stroke="rgba(237,232,221,0.08)" strokeWidth="12" fill="none" />
        <path d={arc(0, band(49.65), 92)} stroke="#ff5b1f" strokeOpacity="0.55" strokeWidth="12" fill="none" />
        <path d={arc(band(49.65), band(49.8), 92)} stroke="#ffc24b" strokeOpacity="0.5" strokeWidth="12" fill="none" />
        <path d={arc(band(49.8), band(50.2), 92)} stroke="#62ffb6" strokeOpacity="0.45" strokeWidth="12" fill="none" />
        <path d={arc(band(50.2), 180, 92)} stroke="#ffc24b" strokeOpacity="0.35" strokeWidth="12" fill="none" />
        {Array.from({ length: 13 }, (_, i) => {
          const a = ((i * 15 - 180) * Math.PI) / 180;
          return <line key={i} x1={120 + 78 * Math.cos(a)} y1={108 + 78 * Math.sin(a)} x2={120 + (i % 2 ? 72 : 68) * Math.cos(a)} y2={108 + (i % 2 ? 72 : 68) * Math.sin(a)} stroke="rgba(237,232,221,0.3)" />;
        })}
        <motion.g style={{ originX: '120px', originY: '108px' }} animate={{ rotate: ang }} transition={{ type: 'spring', stiffness: 90, damping: 7, mass: 0.9 }}>
          <path d="M118,108 L120,26 L122,108 Z" fill={col} />
        </motion.g>
        <circle cx="120" cy="108" r="7" fill="#0d0d0c" stroke={col} strokeWidth="2" />
        <text x="22" y="116" fontSize="9" fill="rgba(237,232,221,0.4)" fontFamily="var(--xp-mono)">
          KURANG
        </text>
        <text x="218" y="116" fontSize="9" textAnchor="end" fill="rgba(237,232,221,0.4)" fontFamily="var(--xp-mono)">
          LEBIH
        </text>
      </svg>
      <div className="-mt-6 text-center leading-none">
        <span className="xp-mono text-[22px] font-medium" style={{ color: ok ? 'var(--xp-ink)' : col }}>
          {fmt(freq, 2)}
        </span>
        <span className="xp-mono text-[10px] ml-1" style={{ color: 'var(--xp-ink-3)' }}>
          Hz
        </span>
      </div>
      <div className="mt-1.5 flex items-center gap-2 xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>
        <span>pasokan {fmt(supply)}</span>
        <span className="relative h-1 w-16 rounded-full overflow-hidden" style={{ background: 'rgba(237,232,221,0.1)' }}>
          <span className="absolute inset-y-0 left-0" style={{ width: `${Math.min(100, ratio * 50)}%`, background: ratio >= 0.99 ? '#62ffb6' : '#ff5b1f', transition: 'width 0.4s' }} />
          <span className="absolute inset-y-0 left-1/2 w-px" style={{ background: 'rgba(237,232,221,0.5)' }} />
        </span>
        <span>beban {fmt(load)} MW</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Clock: the sun really sets                                          */
/* ------------------------------------------------------------------ */
export function Clock({ clock, t, duration, night, paused, started, speed, onToggle, onSpeed }) {
  const frac = t / duration;
  const a = Math.PI * (1 - frac);
  const x = 50 + 40 * Math.cos(a);
  const y = 46 - 34 * Math.sin(a);
  return (
    <div className="flex items-center gap-3">
      <svg width="100" height="52" viewBox="0 0 100 52" aria-hidden>
        <path d="M10,46 A40,34 0 0 1 90,46" fill="none" stroke="rgba(237,232,221,0.32)" strokeDasharray="2 4" />
        <path d={`M10,46 A40,34 0 0 1 ${x.toFixed(1)},${y.toFixed(1)}`} fill="none" stroke={night < 0.5 ? '#ffb15e' : '#dfe6ff'} strokeOpacity="0.55" strokeWidth="1.5" />
        <line x1="4" y1="46" x2="96" y2="46" stroke="rgba(237,232,221,0.2)" />
        <circle cx={x} cy={y} r="7" fill={night < 0.5 ? '#ffb15e' : '#dfe6ff'} style={{ transition: 'cx 0.5s, cy 0.5s, fill 2s' }} />
        {night < 0.5 && <circle cx={x} cy={y} r="12" fill="#ffb15e" opacity={0.2 * (1 - night)} />}
      </svg>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          {night < 0.5 ? <Sun className="h-3.5 w-3.5" style={{ color: '#ffb15e' }} /> : <Moon className="h-3.5 w-3.5" style={{ color: '#dfe6ff' }} />}
          <span className="xp-mono text-[22px] font-medium tabular-nums">{clock}</span>
        </div>
        <div className="mt-1 flex items-center gap-1">
          <button className="xp-btn xp-icon-btn h-7 w-7" onClick={onToggle} aria-label={paused ? 'Jalankan waktu (spasi)' : 'Jeda (spasi)'} title="Spasi" style={paused && started ? { borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' } : undefined}>
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
          <div className="flex rounded-full border overflow-hidden" style={{ borderColor: 'var(--xp-line-2)' }} role="radiogroup" aria-label="Kecepatan waktu">
            {[1, 2, 4].map((v, i) => (
              <button key={v} role="radio" aria-checked={speed === v} onClick={() => onSpeed(v)} className="xp-mono text-[10px] h-6 w-7" style={{ background: speed === v ? 'var(--xp-ink)' : 'transparent', color: speed === v ? 'var(--xp-bg)' : 'var(--xp-ink-2)' }} title={`Tombol ${i + 1}`}>
                {v}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Missions({ items }) {
  return (
    <ul className="flex flex-col gap-1 items-end">
      {items.map((o) => (
        <li key={o.label} className="flex items-center gap-2 text-[11.5px] whitespace-nowrap">
          <span style={{ color: o.ok ? 'var(--xp-ink-3)' : 'var(--xp-ink)' }}>{o.label}</span>
          <span className="xp-mono text-[10.5px] w-[72px] text-right" style={{ color: o.ok ? 'var(--xp-ink-2)' : 'var(--xp-signal)' }}>
            {o.value}
          </span>
          <span className="h-2 w-2 rounded-full" style={{ background: o.ok ? 'var(--xp-stable)' : 'var(--xp-signal)', boxShadow: o.ok ? 'none' : '0 0 0 3px rgba(255,91,31,0.2)' }} />
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Horizon: the evening ahead, and the gap you must close              */
/* ------------------------------------------------------------------ */
export function Horizon({ s, forecast, ghost, ghostLabel }) {
  const W = 1000;
  const H = 74;
  const dur = s.duration;
  const all = [...s.hist.map((h) => [h.d, h.cap]), ...forecast.points.map((p) => [p.d, p.cap]), ...(ghost?.points ?? []).map((p) => [p.d, p.cap])].flat();
  const max = Math.max(...all, 1) * 1.06;
  const min = Math.min(...all, max * 0.6) * 0.92;
  const X = (t) => (t / dur) * W;
  const Y = (v) => H - ((v - min) / (max - min)) * H;
  const line = (pts, key) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[key]).toFixed(1)}`).join(' ');
  const gapPath = (pts) => {
    const segs = [];
    let cur = null;
    for (const p of pts) {
      if (p.d > p.cap) {
        cur = cur ?? [];
        cur.push(p);
      } else if (cur) {
        segs.push(cur);
        cur = null;
      }
    }
    if (cur) segs.push(cur);
    return segs.map((seg) => `M${X(seg[0].t)},${Y(seg[0].cap)} ${seg.map((p) => `L${X(p.t)},${Y(p.d)}`).join(' ')} ${[...seg].reverse().map((p) => `L${X(p.t)},${Y(p.cap)}`).join(' ')} Z`).join(' ');
  };
  const past = s.hist.filter((h) => h.t <= s.t).map((h) => ({ t: h.t, d: h.d, cap: h.cap, sv: h.sv }));
  const pastShort = past.filter((p) => p.sv < p.d * 0.985);
  const fg = forecast.firstGap;
  const ghostGap = ghost?.firstGap;
  return (
    <div className="relative h-full min-w-0">
      <div className="absolute inset-x-0 top-0 flex justify-between xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-4)' }}>
        <span>18.00</span>
        <span>19.00</span>
        <span>20.00</span>
        <span>21.00</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute left-0 right-0 bottom-0 w-full" style={{ height: 'calc(100% - 16px)' }} aria-label="Ramalan beban dan kapasitas sampai 21.00">
        <defs>
          <pattern id="hz-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#ff5b1f" strokeWidth="3" strokeOpacity="0.55" />
          </pattern>
        </defs>
        {[60, 120].map((t) => (
          <line key={t} x1={X(t)} x2={X(t)} y1="0" y2={H} stroke="rgba(237,232,221,0.07)" vectorEffect="non-scaling-stroke" />
        ))}
        {s.stormWarned && <rect x={X(100)} width={X(135) - X(100)} y="0" height={H} fill="rgba(143,179,255,0.08)" />}
        <rect x="0" y="0" width={X(s.t)} height={H} fill="rgba(237,232,221,0.03)" />
        {past.length > 1 && <path d={`${line(past, 'd')} L${X(past.at(-1).t)},${H} L${X(past[0].t)},${H} Z`} fill="rgba(237,232,221,0.07)" />}
        {pastShort.map((p) => (
          <rect key={p.t} x={X(p.t) - 1} width="2.5" y={Y(p.d)} height={Math.max(1, Y(p.sv) - Y(p.d))} fill="#ff5b1f" opacity="0.8" />
        ))}
        {past.length > 1 && <path d={line(past, 'cap')} fill="none" stroke="#62ffb6" strokeOpacity="0.7" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        <path d={gapPath(forecast.points)} fill="url(#hz-hatch)" />
        <path d={line(forecast.points, 'd')} fill="none" stroke="#ede8dd" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={line(forecast.points, 'cap')} fill="none" stroke="#62ffb6" strokeWidth="2" strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
        {ghost && (
          <>
            <path d={line(ghost.points, 'cap')} fill="none" stroke="#8fb3ff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            <path d={line(ghost.points, 'd')} fill="none" stroke="#8fb3ff" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          </>
        )}
        <line x1={X(s.t)} x2={X(s.t)} y1="0" y2={H} stroke="#ede8dd" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* markers */}
      <Marker left={pct(42, dur)} icon={Sun} text="matahari terbenam" />
      <Marker left={pct(90, dur)} icon={TrendingUp} text="puncak beban" />
      {s.heatwave > 1 && <Marker left={pct(52, dur)} icon={Flame} text="panas" tone="bad" compact />}
      {s.stormWarned && <Marker left={pct(100, dur)} icon={CloudLightning} text="badai" tone="info" />}
      <div className="absolute right-0 -bottom-5 xp-mono text-[10px] whitespace-nowrap" style={{ color: ghost ? '#8fb3ff' : fg != null ? 'var(--xp-signal)' : 'var(--xp-stable)' }}>
        {ghost
          ? `${ghostLabel ?? 'Perkiraan'}: ${ghostGap == null ? 'celah tertutup' : ghostGap <= s.t ? 'masih kurang' : `celah mulai ${clockAt(s, ghostGap)}`}`
          : fg == null
            ? 'cukup sampai 21.00'
            : fg <= s.t
              ? 'kurang sekarang'
              : `celah merah mulai ${clockAt(s, fg)}`}
      </div>
      <div className="absolute left-0 -bottom-5 flex items-center gap-3 xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
        <span className="flex items-center gap-1">
          <span className="w-3 border-t border-dashed" style={{ borderColor: '#ede8dd' }} /> beban
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 border-t-2 border-dashed" style={{ borderColor: '#62ffb6' }} /> kapasitas
        </span>
      </div>
    </div>
  );
}

const clockAt = (s, t) => {
  const m = s.startMin + Math.round(t);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
};

function Marker({ left, icon: Icon, text, tone, compact }) {
  const c = tone === 'bad' ? 'var(--xp-signal)' : tone === 'info' ? 'var(--xp-info)' : 'var(--xp-ink-3)';
  return (
    <div className="absolute top-3 -translate-x-1/2 flex items-center gap-1 xp-mono text-[9px] pointer-events-none" style={{ left, color: c }} title={text}>
      <Icon className="h-3 w-3" />
      {!compact && <span className="hidden xl:inline">{text}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Radial: orders live on the thing you touched                        */
/* ------------------------------------------------------------------ */
export function Radial({ at, frameW = 1200, title, lines = [], petals = [], hint, onHover, onPick, onClose }) {
  const [hover, setHover] = useState(null);
  const n = petals.length;
  const R = 78;
  const below = at.y < 130; // near the top edge: petals open downward
  const leftSide = at.x > frameW - 300; // card sits beside the object, away from the edge
  const base = n === 1 ? [-90] : n === 2 ? [-125, -55] : [-148, -90, -32];
  const angles = below ? base.map((a) => -a) : base;
  return (
    <div className="absolute z-20 pointer-events-none" style={{ left: at.x, top: at.y }}>
      <motion.div
        className="absolute pointer-events-auto rounded-[12px] border px-3 py-2 w-[210px]"
        style={{ ...(leftSide ? { right: 62 } : { left: 62 }), top: below ? -10 : -40, background: 'rgba(14,14,13,0.96)', borderColor: 'var(--xp-line-2)', boxShadow: '0 16px 36px rgba(0,0,0,0.55)' }}
        initial={{ opacity: 0, x: leftSide ? 8 : -8 }}
        animate={{ opacity: 1, x: 0 }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="text-[12.5px] font-bold leading-tight" style={{ fontVariationSettings: "'wdth' 85" }}>
            {title}
          </div>
          <button className="-mr-1 -mt-0.5 p-0.5 rounded hover:bg-white/5" onClick={onClose} aria-label="Tutup">
            <X className="h-3 w-3" />
          </button>
        </div>
        {lines.map(([k, v, tone]) => (
          <div key={k} className="flex justify-between gap-3 text-[11px] mt-0.5">
            <span style={{ color: 'var(--xp-ink-3)' }}>{k}</span>
            <span className="xp-mono whitespace-nowrap" style={{ color: tone === 'bad' ? 'var(--xp-signal)' : tone === 'warn' ? 'var(--xp-caution)' : 'var(--xp-ink)' }}>
              {v}
            </span>
          </div>
        ))}
        {(hover != null ? petals[hover]?.preview : hint) && (
          <div className="mt-1.5 pt-1.5 border-t xp-serif italic text-[12px] leading-snug" style={{ borderColor: 'var(--xp-line)', color: hover != null ? '#8fb3ff' : 'var(--xp-ink-2)' }}>
            {hover != null ? petals[hover].preview : hint}
          </div>
        )}
      </motion.div>
      {petals.map((p, i) => {
        const a = (angles[i] * Math.PI) / 180;
        const x = Math.cos(a) * R;
        const y = Math.sin(a) * R;
        return (
          <div key={p.label} className="absolute pointer-events-auto" style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}>
            <motion.button
              type="button"
              className="relative grid place-items-center h-12 w-12 rounded-full border-2"
              style={{
                background: p.on ? '#ede8dd' : 'rgba(14,14,13,0.95)',
                color: p.on ? '#0d0d0c' : p.danger ? '#ff5b1f' : '#ede8dd',
                borderColor: p.danger ? '#ff5b1f' : hover === i ? '#ede8dd' : 'rgba(237,232,221,0.35)',
                opacity: p.disabled ? 0.4 : 1,
                boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
              }}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: p.disabled ? 0.4 : 1, scale: hover === i ? 1.1 : 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24, delay: i * 0.03 }}
              onPointerEnter={() => {
                setHover(i);
                onHover?.(p.action);
                sfx.tick();
              }}
              onPointerLeave={() => {
                setHover(null);
                onHover?.(null);
              }}
              onFocus={() => (setHover(i), onHover?.(p.action))}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => !p.disabled && onPick(p.action)}
              aria-label={`${p.label}. ${p.preview ?? ''}`}
            >
              <p.icon className="h-[19px] w-[19px]" />
            </motion.button>
            <span className="absolute left-1/2 -translate-x-1/2 top-[52px] text-[10.5px] font-semibold whitespace-nowrap px-1.5 rounded pointer-events-none" style={{ background: 'rgba(14,14,13,0.85)' }}>
              {p.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toolbox: things you bring into the world                            */
/* ------------------------------------------------------------------ */
export function Toolbox({ s, onDragStart, onRequest, onHover }) {
  return (
    <div className="flex items-stretch gap-2">
      {s.pool.map((item) => {
        const used = s.used[item.id];
        const Icon = item.kind === 'deploy' ? Battery : Send;
        const req = (s.requests ?? []).find((r) => r.id === item.id);
        return (
          <button
            key={item.id}
            type="button"
            disabled={!!used}
            onPointerDown={(e) => item.kind === 'deploy' && !used && onDragStart(e, item)}
            onClick={() => item.kind === 'request' && !used && onRequest(item)}
            onPointerEnter={() => !used && onHover?.(item.kind === 'deploy' ? { type: 'deploy', item: item.id, to: 'gi2' } : { type: 'request_node', item: item.id })}
            onPointerLeave={() => onHover?.(null)}
            className="xp-paper relative text-left pl-2 pr-3 py-1.5 flex items-center gap-2 touch-none disabled:opacity-60 shrink-0"
            style={{ cursor: used ? 'default' : item.kind === 'deploy' ? 'grab' : 'pointer' }}
          >
            <span className="relative z-[1] grid place-items-center h-8 w-8 rounded-md shrink-0" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="relative z-[1] leading-tight">
              <span className="block text-[11.5px] font-bold whitespace-nowrap">{item.kind === 'deploy' ? 'Baterai 200 MW' : 'Impor dari Bali'}</span>
              <span className="block xp-mono text-[9.5px] whitespace-nowrap" style={{ color: 'var(--xp-paper-ink-3)' }}>
                {used === 'pending' ? `menunggu jawaban · ${req?.left ?? ''} mnt` : used === 'rejected' ? 'ditolak' : used ? 'terpasang' : item.kind === 'deploy' ? 'seret ke gardu' : 'ketuk untuk ajukan'}
              </span>
            </span>
          </button>
        );
      })}
      <div className="hidden lg:flex items-center gap-2 pl-2 pr-3 rounded-[12px] border shrink-0" style={{ borderColor: 'var(--xp-line)' }}>
        <Truck className="h-4 w-4" style={{ color: 'var(--xp-ink-2)' }} />
        <span className="text-[11px] leading-tight" style={{ color: 'var(--xp-ink-2)' }}>
          Seret truk kru
          <br />
          ke gardu
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Coachmarks: first-run, on the real interface                        */
/* ------------------------------------------------------------------ */
export function Coach({ onStart, dispatch }) {
  const tips = [
    { k: 'Jarum keseimbangan', v: 'Pasokan harus sama dengan beban. Jaga jarum di hijau. Ia ada tepat di atas peta.', pos: 'top-[10px] left-[46%]', arrow: 'up' },
    { k: 'Kota', v: 'Jendela yang menyala = listrik sampai. Gelap berarti ada yang kurang.', pos: 'top-[40%] right-[5%]', arrow: 'none' },
    { k: 'Cakrawala', v: 'Di bawah peta: ramalan sampai 21.00. Arsir merah adalah celah yang akan datang — tutup sebelum tiba.', pos: 'bottom-[10px] right-[5%]', arrow: 'down' },
  ];
  return (
    <motion.div className="absolute inset-0 z-30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ background: 'rgba(8,8,7,0.55)' }} />
      {tips.map((t, i) => (
        <motion.div key={t.k} className={`absolute ${t.pos} max-w-[290px] rounded-[12px] border px-3.5 py-2.5 hidden md:block`} style={{ background: 'rgba(14,14,13,0.96)', borderColor: 'var(--xp-line-3)' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.25 }}>
          <div className="xp-kicker" style={{ color: 'var(--xp-ink)' }}>
            {String(i + 1).padStart(2, '0')} · {t.k}
          </div>
          <div className="text-[12.5px] mt-1 leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
            {t.v}
          </div>
        </motion.div>
      ))}
      <div className="absolute inset-0 flex items-center justify-center md:justify-start md:pl-6 pointer-events-none">
      <motion.div className="pointer-events-auto w-[min(420px,92%)] max-h-[96%] overflow-y-auto xp-noscroll rounded-[16px] border p-5 text-center" style={{ background: 'rgba(14,14,13,0.98)', borderColor: 'var(--xp-line-2)' }} initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.9 }}>
        <div className="xp-kicker">Dunia dijeda</div>
        <p className="xp-serif text-[17px] leading-snug mt-2">{dispatch}</p>
        <ul className="md:hidden mt-3 space-y-1.5 text-left text-[12px]" style={{ color: 'var(--xp-ink-2)' }}>
          {tips.map((t) => (
            <li key={t.k}>
              <span className="font-semibold" style={{ color: 'var(--xp-ink)' }}>
                {t.k}.
              </span>{' '}
              {t.v}
            </li>
          ))}
        </ul>
        <p className="text-[12px] mt-3" style={{ color: 'var(--xp-ink-3)' }}>
          Ketuk apa pun di peta untuk memberi perintah. Tarik dari gardu untuk membangun saluran.
        </p>
        <button className="xp-btn xp-btn-solid w-full h-12 mt-4 text-[14px]" onClick={onStart} autoFocus>
          <Play className="h-4 w-4" /> Jalankan waktu
        </button>
        <div className="xp-mono text-[10px] mt-2" style={{ color: 'var(--xp-ink-4)' }}>
          spasi = jeda · 1–3 = kecepatan
        </div>
      </motion.div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Crisis interrupt, docked so the world stays visible                 */
/* ------------------------------------------------------------------ */
export function Crisis({ it, onChoose, onHover }) {
  const [pick, setPick] = useState(null);
  const total = 25;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    const iv = setInterval(() => setLeft((l) => Math.max(0, l - 0.1)), 100);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    if (left <= 0) onChoose(pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);
  useEffect(() => {
    onHover?.(pick ? it.options.find((o) => o.id === pick)?.actions : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);
  return (
    <motion.div className="absolute left-2 right-2 bottom-2 z-30" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 24 }} role="alertdialog" aria-label={it.title}>
      <div className="rounded-[16px] border p-4" style={{ background: 'rgba(14,14,13,0.97)', borderColor: 'rgba(255,91,31,0.55)', boxShadow: '0 -20px 60px rgba(0,0,0,0.55)' }}>
        <div className="flex items-center gap-3">
          <span className="xp-chip" style={{ color: 'var(--xp-signal)', borderColor: 'var(--xp-signal)' }}>
            {it.kicker}
          </span>
          <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--xp-line-2)' }}>
            <div className="h-full" style={{ width: `${(left / total) * 100}%`, background: left < 8 ? 'var(--xp-signal)' : 'var(--xp-ink-2)', transition: 'width 0.1s linear' }} />
          </div>
          <span className="xp-mono text-[11px]" style={{ color: 'var(--xp-ink-2)' }}>
            {Math.ceil(left)} dtk
          </span>
        </div>
        <div className="mt-2 grid gap-3 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] items-start">
          <div>
            <h3 className="xp-serif text-[22px] leading-tight">{it.title}</h3>
            <p className="xp-serif text-[13.5px] mt-1 leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
              {it.body}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {it.options.map((o) => (
              <motion.button key={o.id} type="button" onClick={() => (sfx.lift(), setPick(pick === o.id ? null : o.id))} className="xp-paper relative text-left px-3 py-2.5" animate={{ y: pick === o.id ? -5 : 0, opacity: pick && pick !== o.id ? 0.6 : 1 }} style={{ outline: pick === o.id ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3 }}>
                <span className="relative z-[1] block xp-mono text-[9px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {o.kicker}
                </span>
                <span className="relative z-[1] block text-[15px] font-extrabold leading-tight mt-1" style={{ fontVariationSettings: "'wdth' 80" }}>
                  {o.label}
                </span>
                <span className="relative z-[1] block xp-serif text-[12.5px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
                  {pick === o.id && o.hint ? `◆ ${o.hint}` : o.description}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
        <div className="mt-2.5 flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <HoldToCommit ready={!!pick} label="Tahan untuk memerintahkan" hint="Pilih satu perintah — dampaknya tampil di cakrawala" onCommit={() => onChoose(pick)} />
          </div>
          <button className="xp-btn xp-btn-ghost h-11 text-[12.5px]" onClick={() => onChoose(null)}>
            Atur sendiri di peta
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function EndCard({ s, summary, onComplete }) {
  const blackout = s.ended === 'blackout';
  return (
    <motion.div className="absolute inset-0 z-30 grid place-items-center p-4" style={{ background: 'radial-gradient(60% 60% at 50% 50%, rgba(8,8,7,0.55), rgba(8,8,7,0.85))' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div className="w-full max-w-[460px] rounded-[18px] border p-6 text-center" style={{ background: 'rgba(14,14,13,0.97)', borderColor: blackout ? 'var(--xp-signal)' : 'var(--xp-line-2)' }} initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }}>
        <div className="xp-kicker">Pukul {summary.clock}</div>
        <h3 className="xp-serif text-[34px] leading-tight mt-2">{blackout ? 'Kota menjadi gelap.' : summary.servedPct > 97 ? 'Kota tetap menyala.' : 'Kota bertahan, dengan lubang gelap.'}</h3>
        <dl className="mt-5 grid grid-cols-3 gap-3 text-left">
          {[
            ['Frek. terendah', `${fmt(summary.minFreq, 2)} Hz`, summary.minFreq < 49.7],
            ['Energi sampai', `${fmt(summary.servedPct, 1)}%`, summary.servedPct < 95],
            ['Perintah', summary.actions, false],
          ].map(([k, v, bad]) => (
            <div key={k}>
              <dt className="xp-kicker">{k}</dt>
              <dd className="xp-mono text-[16px] mt-0.5" style={{ color: bad ? 'var(--xp-signal)' : 'var(--xp-ink)' }}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
        <button className="xp-btn xp-btn-solid w-full h-12 mt-6 text-[14px]" onClick={onComplete} autoFocus>
          Lihat akibatnya <ArrowRight className="h-4 w-4" />
        </button>
      </motion.div>
    </motion.div>
  );
}

