// PLATFORM · Bot Council, new Lab version: stand next to whom you agree with.
//
// Four opinions in a list have to be read and compared. Four people in a room
// do not: you walk up to one and they speak, the others show on their faces what
// they think of it, and the rings show what it would cost. Two who could meet
// halfway leave a spot between them. A second touch on somebody makes them go
// on: the argument, the proof, the weak spot. Same model and output as Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { DoorOpen, HeartHandshake, Hourglass } from 'lucide-react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { Figurine } from '../../people/Figurine';
import { Person } from '../../people/Person';
import { Caption, Native, Rings, useBox, useCalm, useCaption } from '../native/kit';
import { normalize, outputOf } from './model';
import './next.css';

const YOU = { id: 'you', name: 'Kamu', presents: 'm' };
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
  const people = useMemo(() => seat(m), [m]);
  const [spot, setSpot] = useState(null); // advisor id · synthesis id · 'reject_all' · 'defer'
  const [done, setDone] = useState(false);
  const [box, { w, h }] = useBox();
  const st = useRef({ inspected: [], left: [], asked: {} });

  const n = people.length;
  const tall = Math.min(0.46, Math.max(0.3, h / 1000), (w / n) / 175);
  const at = useMemo(() => {
    const o = {};
    people.forEach((a, i) => {
      const u = n > 1 ? i / (n - 1) : 0.5;
      const c = (u - 0.5) * 2;
      o[a.id] = { x: w * (0.5 + c * (0.5 - 0.5 / n - 0.005)), y: h * (0.5 + c * c * 0.13), s: tall * (0.92 + c * c * 0.12) };
    });
    for (const s of m.syntheses) {
      const [p, q] = s.pair.map((id) => o[id]);
      o[s.id] = { x: (p.x + q.x) / 2, y: Math.max(p.y, q.y) + h * 0.13 };
    }
    // two meeting points never share a place
    const ss = m.syntheses.map((s) => o[s.id]);
    ss.forEach((p, i) => ss.slice(0, i).forEach((q) => { if (Math.abs(p.x - q.x) < 74) p.y = q.y + h * 0.14; }));
    // nor sit on a door
    ss.forEach((p) => { if (p.x < 104 || p.x > w - 104) p.y = Math.min(p.y, h - 88); });
    o.reject_all = { x: Math.max(44, w * 0.1), y: h * 0.93 };
    o.defer = { x: w - Math.max(44, w * 0.1), y: h * 0.93 };
    return o;
  }, [people, n, w, h, tall, m]);

  const adv = m.advisors.find((a) => a.id === spot);
  const syn = m.syntheses.find((s) => s.id === spot);
  const claims = adv?.claims ?? syn?.claims ?? null;
  const max = useMemo(() => Object.fromEntries(m.metrics.map((x) => [x.id, Math.max(1, ...m.advisors.map((a) => Math.abs(a.claims[x.id] ?? 0)))])), [m]);
  const items = useMemo(() => m.metrics.map((x) => ({ id: x.id, label: x.label, health: 0.5, danger: null, now: 'sekarang' })), [m]);
  const ghost = claims && Object.fromEntries(m.metrics.map((x) => [x.id, 0.5 + ((claims[x.id] ?? 0) * x.better * 0.42) / max[x.id]]));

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

  /* drag yourself across the floor: the nearest place takes you */
  const drag = useRef(false);
  const places = [...people.map((a) => a.id), ...m.syntheses.map((s) => s.id), ...['reject_all', 'defer'].filter((d) => m.rules.allowed.has(d))];
  const near = (e) => {
    const r = box.current.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const id = places.map((p) => [Math.hypot(at[p].x - x, (at[p].y - (people.some((a) => a.id === p) ? 40 : 0) - y) * 0.8), p]).sort((a, b) => a[0] - b[0])[0];
    if (id && id[0] < 90 && id[1] !== spot) goto(id[1]);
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
  const me = spot && at[spot] ? (adv ? { x: at[spot].x + (at[spot].x > w / 2 ? -1 : 1) * 40 * (tall / 0.3), y: at[spot].y + 24 } : { x: at[spot].x, y: at[spot].y + 6 }) : { x: w / 2, y: h * 0.93 };

  return (
    <Native title={m.title} cap={cap} about={m.prompt} className="rm" foot={<CommitBar ready={!!spot && !done} hint="Hampiri seseorang" label={label} onCommit={commit} />}>
      <Rings items={items} ghost={ghost} cap={cap} />
      <Caption cap={cap} face={cap.who && <Person who={cap.who} size={46} round talking={!done} mood={cap.tone === 'bad' ? -0.5 : 0.3} />}
        right={cap.track && <em className="rm-track" title={`Benar ${cap.track.right} dari ${cap.track.total}`} aria-label={`Benar ${cap.track.right} dari ${cap.track.total}`}>{Array.from({ length: Math.min(8, cap.track.total) }, (_, i) => <i key={i} data-on={i < Math.round((cap.track.right / cap.track.total) * Math.min(8, cap.track.total)) || undefined} />)}</em>} />
      <div className="rm-box" ref={box} onPointerMove={(e) => drag.current && near(e)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        {w > 0 && h > 0 && (
          <>
            <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
              <defs>
                <radialGradient id="rm-floor" cx="0.5" cy="0.42" r="0.62"><stop offset="0" stopColor="#8a6748" /><stop offset="0.6" stopColor="#4f3928" /><stop offset="1" stopColor="#211913" /></radialGradient>
                <linearGradient id="rm-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e1b1a" /><stop offset="1" stopColor="#3a3029" /></linearGradient>
                <radialGradient id="rm-light"><stop offset="0" stopColor="#ffe9c0" stopOpacity="0.5" /><stop offset="1" stopColor="#ffe9c0" stopOpacity="0" /></radialGradient>
                <clipPath id="rm-clip"><rect width={w} height={h} rx="20" /></clipPath>
              </defs>
              <g clipPath="url(#rm-clip)">
                <rect width={w} height={h} fill="url(#rm-wall)" />
                {[0.14, 0.38, 0.62, 0.86].map((u) => <g key={u}><rect x={w * u - w * 0.08} y={h * 0.04} width={w * 0.16} height={h * 0.25} rx="3" fill="#26343f" /><path d={`M${w * u},${h * 0.04} v${h * 0.25} M${w * u - w * 0.08},${h * 0.165} h${w * 0.16}`} stroke="#3a3029" strokeWidth="3" /></g>)}
                <rect y={h * 0.34} width={w} height={h * 0.66} fill="url(#rm-floor)" />
                <rect y={h * 0.335} width={w} height="4" fill="#17120f" />
                <ellipse cx={w / 2} cy={h * 0.74} rx={w * 0.47} ry={h * 0.24} fill="#6f2f26" /><ellipse cx={w / 2} cy={h * 0.74} rx={w * 0.43} ry={h * 0.21} fill="none" stroke="#c79a5b" strokeWidth="2" opacity="0.6" />
                {spot && at[spot] && <ellipse cx={at[spot].x} cy={at[spot].y - 8} rx="92" ry="44" fill="url(#rm-light)" />}
                {/* a place between two people who could meet halfway */}
                {m.syntheses.map((s) => (
                  <g key={s.id} className="rm-mid" data-on={spot === s.id || undefined}>
                    {s.pair.map((p) => <path key={p} d={`M${at[p].x},${at[p].y} L${at[s.id].x},${at[s.id].y}`} stroke="#f0d7a6" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" opacity="0.6" />)}
                    <ellipse cx={at[s.id].x} cy={at[s.id].y} rx="27" ry="15" fill="rgba(20,14,11,0.55)" stroke="#f0d7a6" strokeWidth="2" />
                    {spot !== s.id && <HeartHandshake x={at[s.id].x - 11} y={at[s.id].y - 12} width="22" height="22" color="#f0d7a6" strokeWidth={2} />}
                  </g>
                ))}
                {people.map((a) => {
                  const p = at[a.id];
                  const same = claims ? dot(claims, a.claims, m.metrics) : 0;
                  const mine = spot === a.id || syn?.pair.includes(a.id);
                  const mood = mine ? 0.9 : claims ? same * 0.8 : spot ? -0.5 : 0.1;
                  return (
                    <g key={a.id} transform={`translate(${p.x} ${p.y}) scale(${p.s})`} opacity={!spot || mine || same > 0 ? 1 : 0.8}>
                      {mine && <ellipse rx="66" ry="17" fill="none" stroke="#62ffb6" strokeWidth="7" />}
                      <Figurine who={a} mood={mood} pose={mine ? (done ? 'cheer' : 'talk') : claims && same < -0.15 ? 'crossed' : claims && same < 0.3 ? 'shrug' : 'idle'} flip={p.x > w / 2} />
                    </g>
                  );
                })}
                <motion.g initial={false} animate={{ x: me.x, y: me.y }} transition={calm ? { duration: 0 } : { type: 'spring', stiffness: 210, damping: 24 }}>
                  <ellipse rx="21" ry="8" fill="rgba(255,246,228,0.18)" stroke="#fff6e4" strokeWidth="2.5" />
                  <g transform={`scale(${tall * 0.82})`}><Figurine who={YOU} mood={0.4} pose="idle" /></g>
                </motion.g>
              </g>
            </svg>
            {people.map((a) => (
              <button key={a.id} type="button" className="rm-who" data-on={spot === a.id || syn?.pair.includes(a.id) || undefined} style={{ left: at[a.id].x, top: at[a.id].y, width: w / n - 2, height: 340 * at[a.id].s * 0.82 + 26, transform: `translate(-50%, calc(-100% + 24px))` }} onClick={() => goto(a.id)} disabled={done} aria-label={`${a.name}, ${a.role}. ${a.stance}`}>
                <span>{a.name}</span>
              </button>
            ))}
            {m.syntheses.map((s) => <button key={s.id} type="button" className="rm-spot" style={{ left: at[s.id].x, top: at[s.id].y }} onClick={() => goto(s.id)} disabled={done} aria-label={`Jalan tengah: ${s.label}`} />)}
            {[['reject_all', DoorOpen, 'Tolak semua'], ['defer', Hourglass, 'Tunda']].map(([id, I, t]) => m.rules.allowed.has(id) && (
              <button key={id} type="button" className="rm-exit" data-side={id} data-on={spot === id || undefined} onClick={() => goto(id)} disabled={done}><I aria-hidden />{t}</button>
            ))}
            {!done && <span className="rm-me" style={{ left: me.x, top: me.y }} onPointerDown={(e) => { drag.current = true; box.current.setPointerCapture?.(e.pointerId); }} aria-hidden />}
          </>
        )}
      </div>
    </Native>
  );
}
