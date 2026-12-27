// PLATFORM · Bot Council, new Lab version: stand next to whom you agree with.
//
// Four opinions in a list have to be read and compared. Four people in a room
// do not: you walk up to one and they speak, the others turn to you or turn their
// backs, and the abacus shows what it would cost. Two who could meet halfway have
// a place on the line between their fields. A second touch on somebody makes them
// go on: the argument, the proof, the weak spot. Same model and output as Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import World from '../native/World';
import { V } from '../native/stage';
import { coatOf } from '../native/doll';
import { normalize, outputOf } from './model';
import { buildScene } from './scene';
import './next.css';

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
  const people = useMemo(() => seat(m).map((a, i) => ({ ...a, coatColor: coatOf(i) })), [m]);
  const [spot, setSpot] = useState(null); // advisor id · synthesis id · 'reject_all' · 'defer'
  const [done, setDone] = useState(false);
  const world = useRef(null);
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
  const state = useMemo(() => ({ spot, mood, done }), [spot, mood, done]);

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

  /* drag yourself across the board: the nearest place takes you */
  const drag = useRef(false);
  const doors = ['reject_all', 'defer'].filter((d) => m.rules.allowed.has(d));
  const places = [...people.map((a) => a.id), ...m.syntheses.map((s) => s.id), ...doors];
  const near = (e) => {
    const { stage, scene } = world.current;
    const r = e.currentTarget.getBoundingClientRect();
    const p = stage.onPlane(e.clientX - r.left, e.clientY - r.top, 0);
    if (!p) return;
    const id = places.map((q) => [Math.hypot(scene.at[q].x - p.x, scene.at[q].z - p.z), q]).sort((a, b) => a[0] - b[0])[0];
    if (id && id[0] < 4.4 && id[1] !== spot) goto(id[1]);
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
    <World make={(stage) => buildScene(stage, { people, syntheses: m.syntheses, allowed: m.rules.allowed })} state={state} items={items} ghost={ghost} title={m.title} about={m.prompt} cap={cap} right={track}
      foot={<CommitBar ready={!!spot && !done} hint="Hampiri seseorang" label={label} onCommit={commit} />}>
      {(api) => {
        world.current = api;
        const { at, TALL } = api.scene;
        const me = api.scene.placeOf(spot);
        const foot = api.px(V(me.x, 0, me.z)), top = api.px(V(me.x, TALL, me.z));
        const box = (id) => { const p = at[id]; const a = api.px(V(p.x - 3, 0, p.z + 3.4)), b = api.px(V(p.x + 3, TALL, p.z)); return { left: (a.left + b.left) / 2, top: (a.top + b.top) / 2, width: Math.min(b.left - a.left, (api.w - 8) / people.length + 6), height: a.top - b.top }; };
        const r = (x, z, d) => { const p = at[x], a = api.px(V(p.x - d, 0, p.z - z)), b = api.px(V(p.x + d, 0, p.z + z)); return { ...api.px(V(p.x, 0, p.z)), width: Math.max(44, b.left - a.left), height: Math.max(44, b.top - a.top) }; };
        return (
          <div style={{ position: 'absolute', inset: 0, bottom: api.bottom, zIndex: 4 }} onPointerMove={(e) => drag.current && near(e)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
            {people.map((a) => <button key={a.id} type="button" className="wd-hit rm-who" style={box(a.id)} onClick={() => goto(a.id)} disabled={done} aria-label={`${a.name}, ${a.role}. ${a.stance}`} />)}
            {m.syntheses.map((s) => <button key={s.id} type="button" className="wd-hit rm-spot" style={{ ...r(s.id, 2, 2), zIndex: 5 }} onClick={() => goto(s.id)} disabled={done} aria-label={`Jalan tengah: ${s.label}`} />)}
            {doors.map((id) => <button key={id} type="button" className="wd-hit rm-exit" style={{ ...r(id, 1.8, 3.7), zIndex: 5 }} onClick={() => goto(id)} disabled={done} aria-label={id === 'defer' ? 'Tunda' : 'Tolak semua'} />)}
            {!done && !adv && <span className="wd-hit rm-me" style={{ left: foot.left, top: (foot.top + top.top) / 2, width: 52, height: foot.top - top.top, zIndex: 6, touchAction: 'none', cursor: 'grab' }}
              onPointerDown={(e) => { drag.current = true; e.currentTarget.parentElement.setPointerCapture?.(e.pointerId); }} aria-hidden />}
          </div>
        );
      }}
    </World>
  );
}
