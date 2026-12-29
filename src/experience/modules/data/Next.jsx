// PLATFORM · Data, new Lab version: draw it before you see it.
//
// A dashboard answers questions nobody asked yet. Here one figure fills the
// room and hides its ending: you draw what you think happened in yellow, then
// the truth climbs up in white, point by point, and you hear it rise or fall.
// The gap between the two is the lesson, without a word. The other figures wait
// as tabs. Same output as Surface.jsx (plus the guess).

import { useEffect, useMemo, useRef, useState } from 'react';
import { audioContext, sfx, sfxBus, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import World from '../native/World';
import { STAMPS } from '../native/stamps';
import Figure, { frame } from './Figure';
import './next.css';

const num = (x) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const isLine = (d) => d.display_mode === 'line_chart' && d.series?.length > 3;
const fromOf = (s) => s.length - 1 - Math.max(1, Math.min(s.length - 2, Math.round(s.length * 0.4))); // the last point you are given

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

export default function Next({ pack, onComplete }) {
  const calm = useCalm();
  const points = useMemo(() => (pack.data_points ?? []).filter((d) => !d.hidden || pack.visibility_rule !== 'partial'), [pack]);
  const q = pack.question;
  const star = points.find((d) => d.id === q?.look && isLine(d)) ?? points.find(isLine) ?? points[0];
  const cap = useCaption([pack.context, isLine(star) && 'Gambar lanjutan garisnya.'].filter(Boolean));
  const [on, setOn] = useState(star.id);
  const [open, setOpen] = useState(() => (isLine(star) ? {} : { [star.id]: true }));
  const [said, setSaid] = useState(null);
  const guess = useRef(null);
  const sent = useRef(false);
  const d = points.find((p) => p.id === on);
  const line = isLine(d);
  const geo = useRef(null);
  const pen = useRef(false);
  const [drawing, setDrawing] = useState(false);
  const [all, setAll] = useState({}); // what you drew, per figure
  const [ran, setRan] = useState({}); // how far the truth is pinned, per figure
  const [at, setAt] = useState(null);
  const ready = !!open[star.id];

  const opened = (g, real, span) => {
    setOpen((o) => ({ ...o, [d.id]: true }));
    if (g == null) return;
    const off = g - real;
    guess.current = { data_id: d.id, value: Math.round(g * 10) / 10, actual: real };
    const near = Math.abs(off) < span * 0.12;
    setTimeout(() => {
      near ? sfx.take(4) : sfx.loss();
      cap.tell(near ? 'Hampir tepat.' : off > 0 ? 'Kenyataannya lebih rendah dari dugaanmu.' : 'Kenyataannya lebih tinggi dari dugaanmu.', { tone: near ? 'good' : undefined });
    }, calm ? 60 : 1100);
  };
  const pick = (p) => {
    if (p.id === on) return;
    setOn(p.id);
    setAt(null);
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

  /* one line: the known part, yours, the truth */
  const s = d.series;
  const from = line ? fromOf(s) : 0;
  const run = line ? ran[on] ?? from : 0;
  const isOpen = !!open[on];
  const span = useMemo(() => { if (!line) return null; const v = s.map((p) => p.value), lo = Math.min(...v), hi = Math.max(...v); return { lo, hi, k: (x) => (x - lo) / (hi - lo || 1) }; }, [line, s]);
  const guessed = all[on];
  const mine = useMemo(() => (line ? [[from, s[from].value], ...Object.keys(guessed ?? {}).map(Number).sort((a, b) => a - b).map((i) => [i, guessed[i]])] : []), [line, s, from, guessed]);
  const full = line && guessed?.[s.length - 1] != null;
  useEffect(() => {
    if (!line || !isOpen || run >= s.length - 1) return undefined;
    if (calm) { setRan((r) => ({ ...r, [on]: s.length - 1 })); return undefined; }
    const t = setTimeout(() => { setRan((r) => ({ ...r, [on]: run + 1 })); note(0.2 + span.k(s[run + 1].value) * 0.6, 0.24); haptic(5); }, run === from ? 180 : 260);
    return () => clearTimeout(t);
  }, [line, isOpen, run, calm, on, s, from, span]);

  const put = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = geo.current.read(e.clientX - r.left, e.clientY - r.top);
    if (!p) return;
    if (isOpen) {
      const j = Math.max(0, Math.min(s.length - 1, p.i));
      if (j !== at) { setAt(j); note(0.2 + span.k(s[j].value) * 0.6); cap.tell(`${s[j].label}: ${num(s[j].value)} ${d.unit ?? ''}`); }
      return;
    }
    if (p.i <= from) return;
    const k = Math.min(s.length - 1, p.i);
    setAll((o) => {
      const next = { ...o[on], [k]: p.v };
      // a quick finger skips points: fill the way there
      let a = from;
      for (let j = k - 1; j > from; j--) if (next[j] != null) { a = j; break; }
      const va = a === from ? s[from].value : next[a];
      for (let j = a + 1; j < k; j++) next[j] = va + ((p.v - va) * (j - a)) / (k - a);
      return { ...o, [on]: next };
    });
    if (Math.random() < 0.3) sfx.tick();
  };
  const lift = () => {
    pen.current = false;
    setDrawing(false);
    setAt(null);
    if (line && !isOpen && full) opened(guessed[s.length - 1], s.at(-1).value, span.hi - span.lo);
  };
  const gap = line && isOpen && mine.length > 1 && run === s.length - 1;
  const [asked, setAsked] = useState(false); // the question waits until the last pin is in
  useEffect(() => {
    if (!ready || asked) return undefined;
    const t = setTimeout(() => setAsked(true), calm ? 0 : guess.current ? 1500 : 300);
    return () => clearTimeout(t);
  }, [ready, asked, calm]);
  const show = at ?? (isOpen ? run : from);

  return (
    <World room={['#2F55E6', '#2443BF', '#101C5C']} title={asked && q ? q.ask : pack.title} about={pack.context} cap={cap} className="dd" still
      aboveDock={points.length > 1 && (
        <div className="dd-tabs" style={{ '--n': points.length }}>
          {points.map((p) => <button key={p.id} type="button" onClick={() => pick(p)} data-on={p.id === on || undefined} data-tone={p.state_label} aria-label={`${p.title}: ${p.value ?? ''}`}><span>{p.title}</span></button>)}
        </div>
      )}
      foot={!ready
        ? <button type="button" className="wd-plain dd-skip" onClick={() => { setOn(star.id); setOpen((o) => ({ ...o, [star.id]: true })); }}>Langsung lihat</button>
        : !asked ? <div style={{ height: 46 }} />
          : q ? (
            <div className="wd-opts dd-ask">
              {q.options.map((o) => (
                <button key={o.id} type="button" disabled={said != null} onClick={() => answer(o.id)} data-right={(said != null && o.id === q.answer) || undefined} data-off={(said != null && o.id !== q.answer) || undefined}>
                  {o.label}{said != null && o.id === q.answer && <svg viewBox="0 0 256 256" role="img" aria-label="Benar"><path d={STAMPS.check} /></svg>}
                </button>
              ))}
            </div>
          ) : <CommitBar ready label="Lanjut" onCommit={() => finish(null)} />}
    >
      {(api) => {
        const g = (geo.current = frame({ w: api.w, h: api.h - api.bottom - api.over }, d, line));
        const v = line && (isOpen || !guessed) ? s[show].value : null;
        return (
          <>
            <Figure g={g} base={api.bottom + api.over} d={d} line={line} open={isOpen} from={from} run={run} mine={mine} gap={gap} drawing={drawing} fresh={line && !guessed} />
            {line && (
              <div className="dd-chart" style={{ bottom: api.bottom + api.over }} role="img" aria-label={`${d.title}: dari ${num(s[0].value)} ke ${isOpen ? num(s.at(-1).value) : 'belum diketahui'} ${d.unit ?? ''}`}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); pen.current = true; if (!isOpen) setDrawing(true); put(e); }} onPointerMove={(e) => pen.current && put(e)} onPointerUp={lift} onPointerCancel={() => { pen.current = false; setDrawing(false); }} />
            )}
            {v != null && <span className="dd-slip wd-name" style={{ left: Math.max(34, Math.min(api.w - 34, g.X(show))), top: g.Y(v) - 17 }}>{num(v)}</span>}
          </>
        );
      }}
    </World>
  );
}
