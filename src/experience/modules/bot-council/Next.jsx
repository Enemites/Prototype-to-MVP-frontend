// PLATFORM · Bot Council, new Lab version: stand next to whom you agree with.
//
// Four opinions in a list have to be read and compared. Four heads do not: walk
// up to one and they speak. Whoever agrees turns to them, whoever does not turns
// away, and the line in every head shows how much. The scales show what it would
// cost. Two who could meet halfway have their lines tied together. A second
// touch on somebody makes them go on: the argument, the proof, the weak spot.
// Same model and output as Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import Face, { deal } from '../native/Face';
import World from '../native/World';
import { normalize, outputOf } from './model';
import './next.css';

const PAGE = ['#f4f5f6', '#e8eaed', '#15171a'];
const SIDE = [['#dccec7', '#6e3b30'], ['#cbd5cf', '#2e4f43'], ['#ccd5e0', '#2b4163'], ['#d5d0df', '#4a3b66'], ['#dad7ca', '#5a512f'], ['#d0d6d9', '#33474f']]; // a muted tile, and the same colour deep

const dot = (a, b, ms) => {
  let s = 0, x = 0, y = 0;
  for (const m of ms) { const p = a?.[m.id] ?? 0, q = b?.[m.id] ?? 0; s += p * q; x += p * p; y += q * q; }
  return x && y ? s / Math.sqrt(x * y) : 0;
};
const perms = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])));

/** Who stands beside whom: pairs that can meet halfway first, then like minds. */
function seat(m) {
  const list = m.advisors;
  if (list.length > 6) return list;
  let best = list;
  let top = -1e9;
  for (const p of perms(list)) {
    let s = 0;
    for (let i = 1; i < p.length; i++) s += (m.syntheses.some((q) => q.pair.includes(p[i].id) && q.pair.includes(p[i - 1].id)) ? 4 : 0) + dot(p[i].claims, p[i - 1].claims, m.metrics);
    if (s > top + 1e-9) { top = s; best = p; }
  }
  return best;
}

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const people = useMemo(() => { const l = seat(m), c = deal(l); return l.map((a, i) => ({ ...a, cast: c[i], tile: SIDE[i % SIDE.length][0], deep: SIDE[i % SIDE.length][1] })); }, [m]);
  const [spot, setSpot] = useState(null); // advisor id · synthesis id · 'reject_all' · 'defer'
  const [done, setDone] = useState(false);
  const geo = useRef(null);
  const st = useRef({ inspected: [], left: [], asked: {} });

  const adv = m.advisors.find((a) => a.id === spot);
  const syn = m.syntheses.find((s) => s.id === spot);
  const claims = adv?.claims ?? syn?.claims ?? null;
  const max = useMemo(() => Object.fromEntries(m.metrics.map((x) => [x.id, Math.max(1, ...m.advisors.map((a) => Math.abs(a.claims[x.id] ?? 0)))])), [m]);
  const items = useMemo(() => m.metrics.map((x) => ({ id: x.id, label: x.label, health: 0.5, danger: null, now: 'sekarang' })), [m]);
  const ghost = claims && Object.fromEntries(m.metrics.map((x) => [x.id, 0.5 + ((claims[x.id] ?? 0) * x.better * 0.42) / max[x.id]]));

  const mood = useMemo(() => {
    if (!spot) return null;
    return Object.fromEntries(people.map((a) => [a.id, a.id === spot || syn?.pair.includes(a.id) ? 1 : claims ? dot(claims, a.claims, m.metrics) : -1]));
  }, [spot, people, syn, claims, m]);

  const goto = (id) => {
    if (done) return;
    const s = st.current;
    const a = m.advisors.find((x) => x.id === id);
    if (a) {
      // the first time: what they want. Again: why, the proof, the weak spot.
      const said = [{ t: a.stance }, a.argument && { t: a.argument }, ...a.evidence.map((e) => ({ t: e.text, tone: e.kind === 'weakness' ? 'bad' : undefined })), a.risk && { t: a.risk, tone: 'bad' }].filter(Boolean);
      const k = spot === id ? ((s.asked[id] ?? 0) + 1) % said.length : 0;
      s.asked[id] = k;
      if (!s.inspected.includes(id)) s.inspected.push(id);
      cap.tell(said[k].t, { by: a.name, who: a, tone: said[k].tone, track: a.track, ask: said.length - 1 - k });
      sfx.lift();
    } else {
      const q = m.syntheses.find((x) => x.id === id);
      if (q) q.pair.forEach((p) => !s.inspected.includes(p) && s.inspected.push(p));
      cap.tell(q ? q.stance || q.label : id === 'defer' ? 'Belum hari ini.' : 'Tidak satu pun dari mereka.', q ? { by: q.pair.map((p) => m.advisors.find((x) => x.id === p).name).join(' dan ') } : {});
      sfx.swipe();
    }
    if (spot && spot !== id && m.advisors.some((x) => x.id === spot)) s.left = [...new Set([...s.left, spot])];
    haptic(8);
    setSpot(id);
  };

  /* drag yourself along the row: whoever you stand before takes you */
  const drag = useRef(false);
  const doors = ['reject_all', 'defer'].filter((d) => m.rules.allowed.has(d));
  const near = (e) => {
    const r = e.currentTarget.getBoundingClientRect(), g = geo.current;
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const knot = g.knots.find((k) => Math.hypot(k.x - x, k.y - y) < 34);
    const id = knot?.id ?? (y > g.base ? doors[doors.length > 1 && x > g.w / 2 ? 1 : 0] : people[Math.max(0, g.cols.findIndex((c) => x < c.x + c.w))]?.id);
    if (id && id !== spot) goto(id);
  };

  const commit = () => {
    if (done || !spot) return;
    setDone(true);
    const s = st.current;
    const state = {
      followed: adv ? [adv.id] : syn ? [...syn.pair] : [], rejected: s.left.filter((x) => x !== spot && !syn?.pair.includes(x)), rejectAll: spot === 'reject_all', deferred: spot === 'defer',
      challenged: [], inspected: s.inspected, pinned: [], custom: '',
    };
    const r = adv?.reaction?.followed;
    if (r) cap.tell(r, { by: adv.name, who: adv, tone: 'good' });
    setTimeout(() => onComplete?.(outputOf(m, state)), calm ? 200 : r ? 1300 : 600);
  };

  const label = adv ? `Ikut ${adv.name}` : syn ? 'Ambil jalan tengah' : spot === 'defer' ? 'Tunda' : spot === 'reject_all' ? 'Tolak semua' : '';
  const track = cap.track && <em className="rm-track" aria-label={`Benar ${cap.track.right} dari ${cap.track.total}`}>benar {cap.track.right} dari {cap.track.total}</em>;

  return (
    <World room={PAGE} bare className="rm-w" items={items} ghost={ghost} title={m.title} about={m.prompt} cap={cap} right={track}
      foot={<CommitBar ready={!!spot && !done} hint="Hampiri seseorang" label={label} onCommit={commit} />}>
      {(api) => {
        const g = (geo.current = layout(api, people, m.syntheses, spot, doors.length));
        const mi = people.findIndex((a) => a.id === spot);
        const me = g.places[spot] ?? { x: api.w / 2, y: g.base };
        return (
          <div className="rm" data-done={done || undefined} onPointerMove={(e) => drag.current && near(e)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
            {people.map((a, i) => {
              const c = g.cols[i], q = mood?.[a.id], on = a.id === spot || !!syn?.pair.includes(a.id);
              const face = on ? g.big : g.small(c);
              // towards whoever speaks, or away from them
              const to = syn ? people.findIndex((x) => x.id === (on ? syn.pair.find((p) => p !== a.id) : syn.pair[0])) : mi;
              const side = to >= 0 && to !== i ? Math.sign(to - i) : 0;
              const way = side ? (on || q >= 0 ? side : -side) : i < people.length / 2 ? 1 : -1;
              return (
                <button key={a.id} type="button" className="rm-who" data-on={on || undefined} data-thin={c.w < 70 || undefined} style={{ transform: `translateX(${c.x}px)`, width: c.w, height: g.base, '--t': a.tile, '--d': a.deep }} onClick={() => goto(a.id)} disabled={done} aria-label={`${a.name}, ${a.role}. ${a.stance}`}>
                  <span className="wd-name rm-name">{a.name}</span>
                  <Face i={a.cast} fill={on ? a.tile : a.deep} line={on ? a.deep : a.tile} mood={q == null ? 0.1 : on ? 0.9 : q >= 0 ? 0.1 + q * 0.7 : q < -0.55 ? -1 : -0.45} way={way} talk={on && !!adv && !done} style={{ position: 'absolute', bottom: 0, left: '50%', width: face, marginLeft: -face / 2 + way * Math.min(0, c.w / 2 - 3 - face * 0.41) }} />
                </button>
              );
            })}
            {g.knots.map((k) => (
              <button key={k.id} type="button" className="rm-knot" data-on={spot === k.id || undefined} style={{ left: k.x - k.span, top: k.y - 22, width: k.span * 2 }} onClick={() => goto(k.id)} disabled={done} aria-label={`Jalan tengah: ${m.syntheses.find((s) => s.id === k.id).label}`}>
                <svg viewBox={`${-k.span} -22 ${k.span * 2} 44`} aria-hidden><path d={`M${7 - k.span} 0H-34`} /><path d={`M34 0H${k.span - 7}`} /><rect x="-29" y="-20" width="58" height="40" rx="20" /><path d={KNOT} /></svg>
              </button>
            ))}
            {g.strip > 0 && (
              <div className="rm-doors" style={{ top: g.base + 6, height: g.strip - 6 }}>
                {doors.map((id) => <button key={id} type="button" className="rm-door" data-on={spot === id || undefined} onClick={() => goto(id)} disabled={done}>{id === 'defer' ? 'Tunda' : 'Tolak semua'}</button>)}
              </div>
            )}
            <span className="rm-me" style={{ transform: `translate(${me.x - 29}px, ${me.y - 35}px)` }} data-hint={!spot || undefined} aria-hidden
              onPointerDown={(e) => { if (done) return; drag.current = true; e.currentTarget.parentElement.setPointerCapture?.(e.pointerId); }}><i>Kamu</i></span>
          </div>
        );
      }}
    </World>
  );
}
/* two ends of a line that hold on to each other */
const KNOT = 'M-19 0H-9C-3 0 -4 -9 2 -9C9 -9 9 0 2 0H-2C-9 0 -9 9 -2 9C4 9 3 0 9 0H19';

/** Columns that open for whoever is speaking; knots where two could meet. */
function layout({ w, h }, people, syntheses, spot, doors) {
  const n = people.length, wide = w > 700;
  const strip = doors ? 56 : 0, base = h - strip, H = base, gap = 6;
  const syn = syntheses.find((s) => s.id === spot);
  const open = people.map((a) => a.id === spot || !!syn?.pair.includes(a.id));
  const k = open.filter(Boolean).length;
  const each = k === 1 ? Math.max(1 / n, wide ? 0.32 : 0.44) : k ? Math.max(1 / n, wide ? 0.27 : 0.31) : 0;
  let x = 0;
  const W = w - gap * (n - 1);
  const cols = people.map((a, i) => { const cw = W * (k ? (open[i] ? each : (1 - each * k) / Math.max(1, n - k)) : 1 / n); const c = { x, w: cw }; x += cw + gap; return c; });
  const mid = (i) => cols[i].x + cols[i].w / 2;
  const big = Math.min(H * 0.66, w * (wide ? 0.25 : 0.5), 340), small = (c) => Math.min(H * 0.5, c.w * (wide ? 0.9 : 1.3), 270);
  const places = Object.fromEntries(people.map((a, i) => [a.id, { x: mid(i), y: base }]));
  const knots = syntheses.map((s, j) => {
    const [a, b] = s.pair.map((id) => people.findIndex((p) => p.id === id)).sort((p, q) => p - q);
    const kx = b - a === 1 ? cols[b].x - gap / 2 : (mid(a) + mid(b)) / 2;
    const y = Math.min(H * 0.24, 86) + (j % 2) * Math.min(56, H * 0.14), span = Math.max(36, Math.min(64, mid(b) - kx, kx - mid(a)));
    places[s.id] = { x: Math.max(40, Math.min(w - 40, kx)), y: base };
    return { id: s.id, x: Math.max(span, Math.min(w - span, kx)), y, span };
  });
  places.reject_all = { x: 36, y: h - 25 };
  places.defer = { x: doors > 1 ? w / 2 + 39 : 36, y: h - 25 };
  return { w, base, strip, cols, knots, places, big, small };
}
