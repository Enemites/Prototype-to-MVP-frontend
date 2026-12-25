// PLATFORM · the parts the Lab's new surfaces share.
//
// One idea runs through all of them: content can be long, short, good or bad,
// and the player must never have to read all of it to know what is going on.
//   · State is an object you see (a ring that empties, a plank that bends).
//   · Words come one sentence at a time, always in the same place (Caption).
//   · Touch shows what would happen. A second touch, or a push, does it.
// Nothing here knows a domain: it only gets labels, numbers and directions.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity, Banknote, BatteryMedium, Bug, Building2, CheckCheck, Clock, Cpu, CreditCard, Fuel, Gauge, HeartHandshake, HeartPulse, Hourglass, MapPin,
  Moon, Package, ShieldAlert, Smile, Snowflake, Star, Target, Truck, UserRound, Users, Zap,
} from 'lucide-react';
import { sfx, haptic } from '../../sound';
import { useReadAloud, useSayOnShow } from '../../voice/useVoice';
import './native.css';

/* ── pictures for metrics: guessed from the word, never asked of content ── */
const PICTURE = [
  [/umur|sisa waktu/i, Hourglass],  [/bayar|transaksi/i, CreditCard], [/muat|waktu|menunggu|tunggu|lama|tiba|jam\b|tenggat|tepat/i, Clock], [/risiko|bahaya|ancam|terhadang/i, ShieldAlert],
  [/lelah|capek|lembur/i, Moon], [/dingin|suhu|beku/i, Snowflake], [/percaya|dukungan|hubungan/i, HeartHandshake], [/tenang|moral|puas|senang/i, Smile],
  [/cepat|laju|tempo/i, Gauge], [/fokus|target|cakupan/i, Target], [/biaya|kas|uang|anggaran|modal|untung|rugi|pengeluaran|rp/i, Banknote], [/bbm|solar|bensin/i, Fuel],
  [/truk|armada|konvoi|kirim/i, Truck], [/nyawa|sehat|pasien|gawat/i, HeartPulse], [/perawat|tim|warga|orang|pendaftar|karyawan/i, Users], [/pelanggan|pembeli|pengguna/i, UserRound],
  [/stabil|lancar|layanan/i, Activity], [/daya|listrik|energi/i, Zap], [/tenaga|baterai/i, BatteryMedium], [/bug|galat|cacat/i, Bug], [/server|sistem|data/i, Cpu],
  [/muatan|stok|barang|palet/i, Package], [/kota|gedung|cabang|kantor/i, Building2], [/wilayah|zona|rute|jalan/i, MapPin], [/kualitas|mutu|nilai|nama baik/i, Star], [/selesai|terpenuhi|lulus/i, CheckCheck],
];
export const pictureOf = (label) => PICTURE.find(([rx]) => rx.test(label ?? ''))?.[1] ?? null;

/* ── health: every metric as "how much room is left", whatever its direction ── */
export function healthOf(v, x = v.value) {
  const span = v.max - v.min || 1;
  const k = Math.max(0, Math.min(1, (x - v.min) / span));
  return v.invert ? 1 - k : k;
}
export function dangerOf(v) {
  const edge = v.danger?.below ?? v.danger?.above;
  return edge == null ? null : healthOf(v, edge);
}

/* ── sentences: any text, cut to pieces a glance can hold ──────────── */
const ROOM = 84;
/** Even pieces, broken at a comma when one is near, so no last word is left alone. */
function pieces(s) {
  const n = Math.ceil(s.length / ROOM);
  if (n < 2) return s ? [s] : [];
  let cut = ROOM;
  let best = Infinity;
  for (let i = s.indexOf(' '); i > 0 && i <= ROOM; i = s.indexOf(' ', i + 1)) {
    const off = Math.abs(i - s.length / n) - (/[,;:]/.test(s[i - 1]) ? 20 : 0);
    if (off < best) { best = off; cut = i; }
  }
  return [s.slice(0, cut), ...pieces(s.slice(cut).trim())];
}
export const sentences = (text) => String(text ?? '').split(/(?<=[.!?])\s+/).flatMap((s) => pieces(s.trim()));
const readingTime = (s) => 750 + s.length * 42;

/**
 * The one place words appear. tell(text, { by, tone, id }) replaces what is
 * there; a long text plays sentence by sentence and rests on its last one.
 */
export function useCaption(first) {
  const [line, setLine] = useState(() => ({ list: [first].flat().flatMap(sentences), at: 0, k: 0 }));
  const k = useRef(0);
  const tell = useCallback((text, o = {}) => {
    const list = Array.isArray(text) ? text.flatMap(sentences) : sentences(text);
    setLine((was) => (list.length === was.list.length && list.every((s, i) => s === was.list[i]) && o.by === was.by ? was : { list, at: 0, k: ++k.current, ...o }));
  }, []);
  const next = useCallback(() => setLine((l) => (l.at < l.list.length - 1 ? { ...l, at: l.at + 1 } : l)), []);
  const text = line.list[line.at] ?? '';
  const more = line.at < line.list.length - 1;
  useEffect(() => {
    if (!more || line.still) return undefined;
    const t = setTimeout(next, readingTime(text));
    return () => clearTimeout(t);
  }, [text, more, next, line.still]);
  return { ...line, text, more, tell, next };
}

export function Caption({ cap, face, right }) {
  useReadAloud([cap.text]);
  return (
    <button type="button" className="nv-cap" data-tone={cap.tone} data-by={cap.by || face ? '' : undefined} onClick={cap.next} aria-live="polite" data-testid="caption">
      {face && <span className="nv-cap-face" aria-hidden>{face}</span>}
      <span className="nv-cap-text">
        {cap.by && <small>{cap.by}{right}</small>}
        <motion.span key={`${cap.k}-${cap.at}`} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          {cap.text}
        </motion.span>
      </span>
      {cap.list.length > 1 && (
        <i className="nv-cap-dots" aria-hidden>
          {cap.list.map((s, i) => <u key={i} data-on={i <= cap.at || undefined} />)}
        </i>
      )}
    </button>
  );
}

/* ── the frame: question on top, one scene, one hand-reach strip ───── */
export function Native({ title, children, foot, cap, about, className = '', tint }) {
  const box = useRef(null);
  // what follows the decision slides over the scene; the scene keeps its size
  const [tall, setTall] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    let w = el.clientWidth;
    const read = () => {
      if (el.clientWidth !== w) { w = el.clientWidth; setTall(0); }
      setTall((t) => Math.max(t, el.clientHeight));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useSayOnShow(typeof title === 'string' ? title : '', { by: 'narrator', pri: 2, delay: 350 });
  return (
    <div ref={box} className={`nv ${className}`} data-tint={tint}>
      <div className="nv-in" style={{ height: tall || '100%' }}>
        <h1 className="nv-q">
          <button type="button" onClick={() => about && cap?.tell([title, about])} aria-label={`${title}. Ketuk untuk mendengar latarnya lagi.`}>{title}</button>
        </h1>
        {children}
        {foot && <div className="nv-foot">{foot}</div>}
      </div>
    </div>
  );
}

/** Size of a box in px, kept up to date. */
export function useBox() {
  const ref = useRef(null);
  const [size, set] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const read = () => set((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

/* ── rings: the state of the world, read like a health bar ─────────── */
const R = 25;
const arc = (from, to) => ({ strokeDasharray: `${Math.max(0, to - from) * 100} 200`, strokeDashoffset: -from * 100 });

/**
 * items: { id, label, health, danger, now } · ghost: { id: health } while
 * something is being looked at. The part that would go or come lights up.
 */
export function Rings({ items, ghost, cap, words }) {
  const last = useRef({});
  const [hit, setHit] = useState({});
  useEffect(() => {
    const moved = items.filter((m) => last.current[m.id] != null && Math.abs(last.current[m.id] - m.health) > 0.004);
    const change = Object.fromEntries(moved.map((m) => [m.id, m.health > last.current[m.id] ? 'up' : 'down']));
    last.current = Object.fromEntries(items.map((m) => [m.id, m.health]));
    if (!moved.length) return undefined;
    setHit(change);
    const ups = Object.values(change).filter((c) => c === 'up').length;
    const ts = moved.map((m, i) => setTimeout(() => (change[m.id] === 'up' ? sfx.gain(i) : sfx.loss()), i * 85));
    if (ups < moved.length) haptic(14);
    const t = setTimeout(() => setHit({}), 700);
    return () => { clearTimeout(t); ts.forEach(clearTimeout); };
  }, [items]);
  return (
    <div className="nv-rings" style={{ '--n': items.length }}>
      {items.map((m) => {
        const to = ghost?.[m.id];
        const d = to == null ? 0 : to - m.health;
        const lo = d ? Math.min(m.health, to) : m.health;
        const hi = d ? Math.max(m.health, to) : m.health;
        const end = to ?? m.health;
        const bad = m.danger != null && end <= m.danger + 0.001;
        const Icon = pictureOf(m.label);
        return (
          <button key={m.id} type="button" className="nv-ring" data-bad={bad || undefined} data-d={d > 0.004 ? 'up' : d < -0.004 ? 'down' : undefined} data-hit={hit[m.id]} onClick={() => cap?.tell(words?.(m.id, to) ?? m.label)}
            aria-label={`${m.label}: ${m.now ?? `${Math.round(m.health * 100)}%`}${bad ? ', dalam bahaya' : ''}`}>
            <svg viewBox="0 0 64 64" aria-hidden>
              <g transform="rotate(-90 32 32)" fill="none" strokeWidth="8">
                <circle cx="32" cy="32" r={R} className="nv-track" />
                <circle cx="32" cy="32" r={R} pathLength="100" className="nv-fill" style={arc(0, lo)} />
                <circle cx="32" cy="32" r={R} pathLength="100" className="nv-diff" style={{ ...arc(lo, hi), opacity: Math.abs(d) > 0.004 ? 1 : 0 }} />
                {m.danger != null && <circle cx="32" cy="32" r={R} pathLength="100" className="nv-edge" style={arc(m.danger - 0.012, m.danger + 0.012)} />}
              </g>
              {Icon ? <Icon x={21} y={21} width={22} height={22} strokeWidth={2.1} /> : <text x="32" y="39" textAnchor="middle" className="nv-letter">{(m.label.split(/\s+/).at(-1) ?? '?')[0].toUpperCase()}</text>}
            </svg>
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The same metrics in the same order, as dots on a choice: big = a lot, colour = direction. */
export function Print({ order, deltas, scale, room }) {
  return (
    <span className="nv-print" style={{ width: room ? Math.min(room, order.length * 20) : undefined }} aria-hidden>
      {order.map((v) => {
        const d = deltas[v.id] ?? 0;
        const k = Math.min(1, Math.abs(d) / (scale[v.id] || 1));
        return <i key={v.id} data-d={!d ? undefined : (v.invert ? d < 0 : d > 0) ? 'up' : 'down'} style={{ '--k': d ? 0.42 + k * 0.58 : 0.2 }} />;
      })}
    </span>
  );
}

export const useCalm = () => !!useReducedMotion();
