// PLATFORM · Data, new Lab version: draw it before you see it.
//
// A dashboard answers questions nobody asked yet. Here one figure owns the
// screen and hides its ending: you draw what you think happened, then the real
// line runs over yours and you hear it rise or fall. The distance between the
// two is the lesson, without a word. Everything else waits as small tiles; touch
// one and it takes the stage. Same output as Surface.jsx (plus the guess).

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUp, Check } from 'lucide-react';
import { audioContext, sfx, sfxBus, haptic } from '../../sound';
import { Caption, Native, pictureOf, useBox, useCalm, useCaption } from '../native/kit';
import './next.css';

const TONE = { stable: 'good', warning: 'warn', critical: 'bad' };
const short = (t) => (String(t).length > 13 ? `${String(t).slice(0, 12)}…` : t);
const num = (x) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const way = (d) => (/^\s*[−-]/.test(d ?? '') ? 'down' : /^\s*\+/.test(d ?? '') ? 'up' : null);

/** One soft note; higher means more. */
function note(k, dur = 0.16) {
  const a = sfx.enabled && audioContext();
  if (!a || a.state === 'suspended') return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = 'triangle';
  o.frequency.value = 220 * 2 ** (k * 1.7);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.055, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus());
  o.start(t);
  o.stop(t + dur + 0.02);
}

function Line({ d, open, onOpen, calm, cap }) {
  const [box, { w, h }] = useBox();
  const s = d.series;
  const hide = Math.max(1, Math.min(s.length - 2, Math.round(s.length * 0.4)));
  const from = s.length - 1 - hide; // the last point you are given
  const [guess, setGuess] = useState({});
  const [run, setRun] = useState(open ? s.length - 1 : from); // how far the truth is drawn
  const [at, setAt] = useState(null);
  const pen = useRef(false);
  const lo = Math.min(...s.map((p) => p.value)), hi = Math.max(...s.map((p) => p.value));
  const pad = (hi - lo || 1) * 0.45;
  const [y0, y1] = [lo - pad, hi + pad];
  const X = (i) => 22 + (i / (s.length - 1)) * (w - 64);
  const Y = (v) => h - 34 - ((v - y0) / (y1 - y0)) * (h - 66);
  const path = (l) => l.map(([i, v], j) => `${j ? 'L' : 'M'}${X(i)},${Y(v)}`).join(' ');
  const drawn = Object.keys(guess).map(Number).sort((a, b) => a - b);
  const mine = [[from, s[from].value], ...drawn.map((i) => [i, guess[i]])];

  const reveal = () => {
    if (open) return;
    onOpen(guess[s.length - 1] ?? null, s.at(-1).value, hi - lo);
  };
  /* the truth runs over the guess, note by note */
  useEffect(() => {
    if (!open || run >= s.length - 1) return undefined;
    if (calm) { setRun(s.length - 1); return undefined; }
    const t = setTimeout(() => { setRun(run + 1); note((s[run + 1].value - y0) / (y1 - y0), 0.24); haptic(5); }, run === from ? 180 : 260);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, run, calm]);

  const put = (e) => {
    const b = box.current.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    const i = Math.round(((x - 22) / (w - 64)) * (s.length - 1));
    if (open) {
      const j = Math.max(0, Math.min(s.length - 1, i));
      if (j !== at) { setAt(j); note((s[j].value - y0) / (y1 - y0)); cap.tell(`${s[j].label}: ${num(s[j].value)} ${d.unit ?? ''}`); }
      return;
    }
    if (i <= from) return;
    const v = Math.max(y0, Math.min(y1, y0 + ((h - 34 - y) / (h - 66)) * (y1 - y0)));
    const k = Math.min(s.length - 1, i);
    setGuess((g) => {
      const next = { ...g, [k]: v };
      // a quick finger skips points: fill the way there
      let a = from;
      for (let j = k - 1; j > from; j--) if (next[j] != null) { a = j; break; }
      const va = a === from ? s[from].value : next[a];
      for (let j = a + 1; j < k; j++) next[j] = va + ((v - va) * (j - a)) / (k - a);
      return next;
    });
    if (Math.random() < 0.3) sfx.tick();
  };
  const full = drawn.at(-1) === s.length - 1;
  const truth = s.slice(0, run + 1).map((p, i) => [i, p.value]);
  const gap = open && mine.length > 1 && run === s.length - 1 ? `${path(mine)} ${s.slice(from).map((p, j) => [from + j, p.value]).reverse().map(([i, v]) => `L${X(i)},${Y(v)}`).join(' ')} Z` : null;
  const show = at != null ? at : open ? run : from;
  return (
    <div className="dd-chart" ref={box} role="img" aria-label={`${d.title}: dari ${num(s[0].value)} ke ${open ? num(s.at(-1).value) : 'belum diketahui'} ${d.unit ?? ''}`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); pen.current = true; put(e); }} onPointerMove={(e) => pen.current && put(e)} onPointerUp={() => { pen.current = false; setAt(null); if (!open && full) reveal(); }} onPointerCancel={() => { pen.current = false; }}>
      {w > 0 && (
        <svg width={w} height={h}>
          <defs>
            <linearGradient id="dd-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0d7a6" stopOpacity="0.34" /><stop offset="1" stopColor="#f0d7a6" stopOpacity="0" /></linearGradient>
            <pattern id="dd-fog" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="rgba(237,232,221,0.05)" /><path d="M0,0 V9" stroke="rgba(237,232,221,0.13)" strokeWidth="2" /></pattern>
          </defs>
          <path d={`${path(truth)} L${X(run)},${h - 34} L${X(0)},${h - 34} Z`} fill="url(#dd-fill)" />
          {!open && <motion.rect x={X(from)} y="8" width={w - X(from) - 8} height={h - 42} rx="12" fill="url(#dd-fog)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />}
          {gap && <motion.path d={gap} fill="rgba(143,179,255,0.24)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />}
          {mine.length > 1 && <path d={path(mine)} fill="none" stroke="#8fb3ff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={open ? '2 9' : undefined} />}
          <path d={path(truth)} fill="none" stroke="#f6ecd6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <g transform={`translate(${X(show)} ${Y(s[show].value)})`}>
            <circle r="13" fill="rgba(246,236,214,0.22)" className={!open && !drawn.length ? 'dd-pulse' : undefined} />
            <circle r="7" fill="#fff6e4" />
            {(open || !drawn.length) && <text x={show > s.length * 0.75 ? 0 : 0} y="-20" textAnchor="middle" className="dd-now">{num(s[show].value)}</text>}
          </g>
          {!open && !drawn.length && <g className="dd-hand" transform={`translate(${X(from)} ${Y(s[from].value)})`}><path d={`M14,0 q${(X(s.length - 1) - X(from)) * 0.25},-34 ${(X(s.length - 1) - X(from)) * 0.5},-4 t${(X(s.length - 1) - X(from)) * 0.42},-8`} fill="none" stroke="#8fb3ff" strokeWidth="5" strokeLinecap="round" pathLength="1" /></g>}
          <text x={X(0) - 8} y={h - 10} className="dd-axis">{short(s[0].label)}</text>
          <text x={w - 14} y={h - 10} textAnchor="end" className="dd-axis">{short(s.at(-1).label)}</text>
        </svg>
      )}
    </div>
  );
}

function Bars({ d }) {
  const max = Math.max(...d.series.map((p) => p.value), 1);
  const list = [...d.series].sort((a, b) => b.value - a.value);
  return (
    <div className="dd-bars">
      {list.map((p, i) => (
        <div key={p.label} data-first={i === 0 || undefined}>
          <b>{num(p.value)}{d.unit === '%' ? '%' : ''}</b>
          <motion.i initial={{ height: 0 }} animate={{ height: `${(p.value / max) * 100}%` }} transition={{ delay: i * 0.12, type: 'spring', stiffness: 260, damping: 24 }} />
          <span>{p.label}</span>
        </div>
      ))}
    </div>
  );
}

function Big({ d }) {
  const w = way(d.delta);
  const I = pictureOf(d.title);
  const Arrow = w === 'up' ? ArrowUp : ArrowDown;
  return (
    <motion.div className="dd-big" data-tone={TONE[d.state_label]} initial={{ scale: 0.86, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }}>
      {I && <I className="dd-big-pic" aria-hidden />}
      <b>{d.value}</b>
      {d.delta && <span>{w && <Arrow aria-hidden />}{d.delta}</span>}
    </motion.div>
  );
}

const Spark = ({ s }) => {
  const lo = Math.min(...s.map((p) => p.value)), hi = Math.max(...s.map((p) => p.value));
  return <svg viewBox="0 0 60 26" aria-hidden><path d={s.map((p, i) => `${i ? 'L' : 'M'}${3 + (i / (s.length - 1)) * 54},${22 - ((p.value - lo) / (hi - lo || 1)) * 18}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
};

export default function Next({ pack, onComplete }) {
  const calm = useCalm();
  const points = useMemo(() => (pack.data_points ?? []).filter((d) => !d.hidden || pack.visibility_rule !== 'partial'), [pack]);
  const q = pack.question;
  const isLine = (d) => d.display_mode === 'line_chart' && d.series?.length > 3;
  const star = points.find((d) => d.id === q?.look && isLine(d)) ?? points.find(isLine) ?? points[0];
  const cap = useCaption([pack.context, isLine(star) && 'Gambar lanjutan garisnya.'].filter(Boolean));
  const [on, setOn] = useState(star.id);
  const [open, setOpen] = useState(() => (isLine(star) ? {} : { [star.id]: true }));
  const [miss, setMiss] = useState(null);
  const [said, setSaid] = useState(null);
  const guess = useRef(null);
  const sent = useRef(false);
  const d = points.find((p) => p.id === on);
  const ready = !!open[star.id];

  const opened = (g, real, span) => {
    setOpen((o) => ({ ...o, [d.id]: true }));
    if (g == null) return;
    const off = g - real;
    guess.current = { data_id: d.id, value: Math.round(g * 10) / 10, actual: real };
    const near = Math.abs(off) < span * 0.12;
    setTimeout(() => {
      setMiss({ off, near });
      near ? sfx.take(4) : sfx.loss();
      cap.tell(near ? 'Hampir tepat.' : off > 0 ? 'Kenyataannya lebih rendah dari dugaanmu.' : 'Kenyataannya lebih tinggi dari dugaanmu.', { tone: near ? 'good' : undefined });
    }, calm ? 60 : 1100);
  };
  const pick = (p) => {
    if (p.id === on) return;
    setOn(p.id);
    if (!isLine(p)) setOpen((o) => ({ ...o, [p.id]: true }));
    sfx.lift();
    cap.tell(p.note ?? ''); // its name is already above it
  };
  const finish = (id) => {
    if (sent.current) return;
    sent.current = true;
    onComplete?.({
      module_type: 'data', feature_type: 'data',
      action_data: { displayed_data_ids: points.map((p) => p.id), display_mode: pack.display_mode ?? (points.length > 1 ? 'custom' : points[0]?.display_mode ?? 'metric'), user_interacted: true, ...(q && { answer: { option_id: id, correct: id === q.answer } }), ...(guess.current && { guess: guess.current }) },
      captured_at: new Date().toISOString(),
    });
  };
  const answer = (id) => {
    if (said != null) return;
    setSaid(id);
    if (q.look && on !== q.look) setOn(q.look);
    id === q.answer ? sfx.take(3) : sfx.loss();
    haptic(id === q.answer ? [10, 24, 14] : 12);
    setTimeout(() => finish(id), 520);
  };
  const Pic = pictureOf(d.title);
  return (
    <Native title={pack.title} cap={cap} about={pack.context} className="dd">
      <div className="dd-name" data-tone={TONE[d.state_label]}>{Pic && <Pic aria-hidden />}<b>{d.title}</b>{d.unit && d.unit !== '%' && <span>{d.unit}</span>}</div>
      <div className="dd-stage" data-near={miss?.near || undefined}>
        {isLine(d) ? <Line key={d.id} d={d} open={!!open[d.id]} onOpen={opened} calm={calm} cap={cap} /> : d.series ? <Bars key={d.id} d={d} /> : <Big key={d.id} d={d} />}
      </div>
      <Caption cap={cap} />
      {points.length > 1 && (
        <div className="dd-tiles" style={{ '--n': points.length }}>
          {points.map((p) => {
            const w = way(p.delta);
            const I = pictureOf(p.title);
            return (
              <button key={p.id} type="button" onClick={() => pick(p)} data-on={p.id === on || undefined} data-tone={TONE[p.state_label]} aria-label={`${p.title}: ${p.value ?? ''}`}>
                {p.series && isLine(p) ? <Spark s={open[p.id] ? p.series : p.series.slice(0, Math.ceil(p.series.length * 0.6))} /> : p.series ? <span className="dd-mini" aria-hidden>{p.series.map((x) => <i key={x.label} style={{ height: `${(x.value / Math.max(...p.series.map((y) => y.value))) * 100}%` }} />)}</span> : I ? <I aria-hidden /> : <b>{p.value}</b>}
                {w && (w === 'up' ? <ArrowUp className="dd-way" aria-hidden /> : <ArrowDown className="dd-way" aria-hidden />)}
              </button>
            );
          })}
        </div>
      )}
      <div className="dd-ask">
        {!ready ? (
          <button type="button" className="dd-skip" onClick={() => { setOn(star.id); setOpen((o) => ({ ...o, [star.id]: true })); }}>Langsung lihat</button>
        ) : q ? (
          <motion.div initial={calm ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: guess.current ? 1.2 : 0.2 }}>
            <h2>{q.ask}</h2>
            <div>
              {q.options.map((o) => (
                <button key={o.id} type="button" className="nv-paper" disabled={said != null} onClick={() => answer(o.id)} data-right={(said != null && o.id === q.answer) || undefined} data-off={(said != null && o.id !== q.answer) || undefined}>
                  {o.label}{said != null && o.id === q.answer && <Check aria-label="Benar" />}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <button type="button" className="xp-btn xp-btn-solid dd-go" onClick={() => finish(null)}>Lanjut <ArrowRight className="h-4 w-4" /></button>
        )}
      </div>
    </Native>
  );
}
