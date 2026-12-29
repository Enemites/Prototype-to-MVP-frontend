// PLATFORM · Bot Council, new Lab version: stand next to whom you agree with.
//
// Four opinions in a list have to be read and compared. Four faces do not: each
// has a colour, you walk up to one and they speak, the others turn to you or
// turn away, and the rods show what it would cost. Two who could meet halfway
// are tied by a knot in both their colours. A second touch on somebody makes
// them go on: the argument, the proof, the weak spot. Same model and output as
// Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import Face, { deal } from '../native/Face';
import Stamp from '../native/Stamp';
import World from '../native/World';
import { normalize, outputOf } from './model';
import './next.css';

const ROOM = ['#1B1830', '#2B2747', '#1B1830'];
const SIDE = [['#E9543D', '#1B2F52'], ['#1F9D78', '#F3F0E8'], ['#3D66EA', '#17204F'], ['#8E5FD9', '#F3F0E8'], ['#12889D', '#0E2F45'], ['#DB5590', '#3B1D4F']];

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
  const people = useMemo(() => { const l = seat(m), c = deal(l); return l.map((a, i) => ({ ...a, cast: c[i], bg: SIDE[i % SIDE.length][0], coat: SIDE[i % SIDE.length][1] })); }, [m]);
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
    <World room={ROOM} className="rm-w" items={items} ghost={ghost} title={m.title} about={m.prompt} cap={cap} right={track}
      foot={<CommitBar ready={!!spot && !done} hint="Hampiri seseorang" label={label} onCommit={commit} />}>
      {(api) => {
        const g = (geo.current = layout(api, people, m.syntheses, spot, doors.length));
        const mi = people.findIndex((a) => a.id === spot);
        const me = g.places[spot] ?? { x: api.w / 2, y: g.base };
        return (
          <div className="rm" style={{ top: 0, height: api.h - api.bottom }} data-done={done || undefined} onPointerMove={(e) => drag.current && near(e)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
            {people.map((a, i) => {
              const c = g.cols[i], q = mood?.[a.id], on = a.id === spot || !!syn?.pair.includes(a.id);
              const face = on ? g.big : g.small;
              const way = mi >= 0 && !on ? Math.sign(mi - i) : syn && !on ? Math.sign(people.findIndex((x) => x.id === syn.pair[0]) - i) : 0;
              return (
                <button key={a.id} type="button" className="rm-who" data-on={on || undefined} data-thin={c.w < 64 || undefined} style={{ transform: `translateX(${c.x}px)`, width: c.w, top: api.top, height: g.base - api.top, background: a.bg }} onClick={() => goto(a.id)} disabled={done} aria-label={`${a.name}, ${a.role}. ${a.stance}`}>
                  <span className="wd-name rm-name">{a.name}</span>
                  <Face i={a.cast} coat={a.coat} mood={q == null ? 0.1 : on ? 0.8 : q * 0.95} gaze={q == null || on ? 0 : q >= 0 ? way : -way} talk={on && !!adv && !done} style={{ position: 'absolute', bottom: 0, left: '50%', width: face, marginLeft: -face / 2, transform: q != null && !on && q < 0 ? `rotate(${-way * 5}deg)` : undefined }} />
                </button>
              );
            })}
            {g.knots.map((k) => {
              const [a, b] = k.ends, on = spot === k.id;
              return (
                <button key={k.id} type="button" className="rm-knot" data-on={on || undefined} style={{ transform: `translate(${k.x - 27}px, ${k.y - 27}px)`, '--a': a.bg, '--b': b.bg, '--l': `${Math.max(0, k.span - 34)}px` }} onClick={() => goto(k.id)} disabled={done} aria-label={`Jalan tengah: ${m.syntheses.find((s) => s.id === k.id).label}`}><Stamp id="handshake" lit="#fff" dim={null} /></button>
              );
            })}
            <div className="rm-doors" style={{ top: g.base, height: g.strip }}>
              {doors.map((id) => <button key={id} type="button" className="rm-door" data-on={spot === id || undefined} onClick={() => goto(id)} disabled={done}>{id === 'defer' ? 'Tunda' : 'Tolak semua'}</button>)}
            </div>
            <svg className="rm-me" viewBox="0 0 100 88" style={{ transform: `translate(${me.x - 37}px, ${me.y - 65}px)`, cursor: 'grab', touchAction: 'none' }} data-hint={!spot || undefined} aria-hidden
              onPointerDown={(e) => { if (done) return; drag.current = true; e.currentTarget.parentElement.setPointerCapture?.(e.pointerId); }}>
              <path d="M4 88 Q6 58 38 54 L38 46 H62 V54 Q94 58 96 88 Z" fill="#FFC629" /><path d="M50 46 H62 V54 Q94 58 96 88 H50 Z" fill="#EBA70C" />
              <path d="M27 28 Q27 2 50 2 Q73 2 73 28 V38 Q70 52 50 52 Q30 52 27 38 Z" fill="#FFC629" /><path d="M50 2 Q73 2 73 28 V38 Q70 52 50 52 Z" fill="#EBA70C" />
            </svg>
          </div>
        );
      }}
    </World>
  );
}

/** Columns that open for whoever is speaking; knots where two could meet. */
function layout({ w, h, top, bottom, room }, people, syntheses, spot, doors) {
  const n = people.length, wide = w > 700;
  const strip = doors ? 52 : 0, base = h - bottom - strip, H = base - top;
  const syn = syntheses.find((s) => s.id === spot);
  const open = people.map((a) => a.id === spot || !!syn?.pair.includes(a.id));
  const k = open.filter(Boolean).length;
  const each = k === 1 ? Math.max(1 / n, wide ? 0.32 : 0.44) : k ? Math.max(1 / n, wide ? 0.27 : 0.31) : 0;
  let x = 0;
  const cols = people.map((a, i) => { const cw = w * (k ? (open[i] ? each : (1 - each * k) / Math.max(1, n - k)) : 1 / n); const c = { x, w: cw }; x += cw; return c; });
  if (cols.length) cols[n - 1].w += 1;
  const mid = (i) => cols[i].x + cols[i].w / 2;
  const big = Math.min(H * 0.66, w * (wide ? 0.27 : 0.5), 330), small = Math.min(H * 0.52, Math.max((w / n) * 1.06, wide ? 0 : 152), 270);
  const places = Object.fromEntries(people.map((a, i) => [a.id, { x: mid(i), y: base + 14 }]));
  const knots = syntheses.map((s, j) => {
    const [a, b] = s.pair.map((id) => people.findIndex((p) => p.id === id)).sort((p, q) => p - q);
    const kx = b - a === 1 ? cols[b].x : (mid(a) + mid(b)) / 2;
    const y = top + Math.min(H * 0.24, 92) + (j % 2) * Math.min(60, H * 0.14);
    places[s.id] = { x: Math.max(40, Math.min(w - 40, kx)), y: base + 14 };
    return { id: s.id, x: Math.max(32, Math.min(w - 32, kx)), y, ends: [people[a], people[b]], span: Math.min(mid(b) - kx, kx - mid(a)) };
  });
  places.reject_all = { x: doors > 1 ? w / 4 : w / 2, y: base + 4 };
  places.defer = { x: doors > 1 ? (w * 3) / 4 : w / 2, y: base + 4 };
  return { w, base, strip, cols, knots, places, big, small };
}
