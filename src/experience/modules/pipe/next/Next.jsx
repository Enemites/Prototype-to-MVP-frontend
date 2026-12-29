// PLATFORM · Technical Pipe Operation, new Lab version: design a chip.
//
// Pull a wire from what gives a signal, through what works on it, to the screen
// that needs it. Nothing has to be read: dirt travels along the wire and stays
// behind in a block, a busy block lights up and turns red, and the screen itself
// shows what the signal is worth (grain, half a picture, a waiting ring). What a
// finger is about to do is on the screens before it lets go.
//
// The graph is never finished. Its owner lives a day with it, and every moment
// asks for something else: clean, a lot, or in time. Which moments come differs
// from game to game, and some look for the weak spot of this very design. A
// design that already copes is told so. Rules in model.js, content in the pack.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../../sound';
import { CommitBar } from '../../kit/Frame';
import Face, { deal } from '../../native/Face';
import Stamp from '../../native/Stamp';
import { useCalm, useCaption } from '../../native/kit';
import World from '../../native/World';
import { BlockArt } from './Art';
import Floor from './Floor';
import { actionData, allOk, blame, boost, canWire, connect, cut, happen, joyOf, normalize, place, request, solve, start, tick } from './model';
import { crosses, near } from './route';
import './next.css';

const ROOM = ['#F7A8C4', '#EC8AAF', '#5A1438'];
const SLOW = 0.15; // the world while a finger is on the chip
const PATIENCE = 26;
const WRONG = { none: 'belum tersambung.', volume: 'belum terisi penuh.', purity: 'masih kotor.', speed: 'terlambat.' };

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [s, setS] = useState(() => start(m));
  const [spots, setSpots] = useState(() => Object.fromEntries(m.nodes.filter((n) => n.role === 'block').map((n, i) => [n.id, i])));
  const [grab, setGrab] = useState(null); // { via, x, y } a wire in the hand
  const [carry, setCarry] = useState(null); // { id, x, y } a block in the hand
  const [sel, setSel] = useState(null); // { node } | { wire } | { shelf }
  const [slash, setSlash] = useState(null);
  const [no, setNo] = useState(null);
  const [news, setNews] = useState([]);
  const [day, setDay] = useState({ k: -1, state: 'wait', left: 1, res: [], night: false });
  const [done, setDone] = useState(false);
  const cast = useMemo(() => deal([m.owner ?? {}, ...m.nodes.filter((n) => n.role === 'sink').map((n) => ({ presents: n.presents ?? 'f' }))]), [m]);

  const live = useRef(s);
  const geo = useRef(null);
  const now = useRef({ k: -1, state: 'wait', left: 1, full: 1, hold: 0, wait: 0, res: [], acted: false, busy: false, night: false, over: false });
  const put = useCallback((next) => { live.current = next; setS(next); }, []);
  const hotKey = Object.keys(s.hot).filter((k) => s.hot[k] > 0).join(), readyKey = Object.keys(s.ready).filter((k) => s.ready[k] > 0).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const r = useMemo(() => solve(s), [s.wires, s.nodes, s.turbo, hotKey, readyKey]);
  const res = useRef(r);
  res.current = r;
  const who = m.owner?.name ?? 'Pemiliknya';

  /* ── the day ─────────────────────────────────────────────────── */
  const worst = (q) => Object.entries(q.sinks).filter(([, x]) => !x.ok).sort((a, b) => a[1].joy - b[1].joy)[0];
  const complain = (st, q) => {
    const w = worst(q);
    if (!w) return;
    const n = st.nodes[w[0]], kind = w[1].wrong;
    cap.tell([n.words?.[kind] ?? `${n.name} ${WRONG[kind]}`, blame(st, { ...q, sinks: { [w[0]]: w[1] } })?.why].filter(Boolean), { tone: 'bad' });
  };
  const begin = (k) => {
    const e = live.current.day[k], d = now.current;
    if (!e) { Object.assign(d, { state: 'end' }); cap.tell(m.done || 'Selesai.'); setDay((o) => ({ ...o, state: 'end' })); sfx.lights(); return; }
    const { s: next, hit } = happen(m, live.current, res.current, e);
    put(next);
    res.current = solve(next);
    Object.assign(d, { k, state: 'run', full: e.seconds ?? PATIENCE, left: e.seconds ?? PATIENCE, hold: 0, acted: false, night: e.night ?? d.night });
    setDay({ k, state: 'run', left: 1, res: d.res, night: d.night });
    setNews(hit);
    setTimeout(() => setNews([]), 1500);
    cap.tell(k ? e.say : [e.say, m.prompt].filter(Boolean));
    k ? sfx.whoosh() : sfx.up();
  };
  const end = (ok) => {
    const d = now.current;
    d.state = ok ? 'ok' : 'miss';
    d.wait = calm ? 0.9 : 1.5;
    d.res = [...d.res, { ok, seconds: Math.round(d.full - d.left) }];
    setDay((o) => ({ ...o, state: d.state, res: d.res }));
    if (ok) { sfx.gain(d.res.length); haptic([10, 30, 10]); cap.tell(d.acted || !d.k ? 'Pas.' : 'Tidak ada yang perlu diubah. Rancanganmu sudah tahan.', { tone: 'good' }); }
    else { sfx.loss(true); haptic(30); cap.tell(`${who} keburu kesal.`, { tone: 'bad' }); }
  };
  const step = useRef(null);
  step.current = (dt) => {
    const d = now.current;
    if (d.over || d.state === 'end') return; // the day is over: the chip stays as it served
    const w = dt * (d.busy ? SLOW : 1);
    const { s: next, said } = tick(m, live.current, res.current, w);
    put(next);
    for (const e of said) {
      if (e.kind === 'hot') { sfx.alarm(); haptic([20, 30, 20]); cap.tell(`${next.nodes[e.id].name} kepanasan. Kerjanya melambat.`, { tone: 'bad' }); }
      if (e.kind === 'granted' || e.kind === 'denied') { e.kind === 'granted' ? sfx.stamp() : sfx.loss(); cap.tell(e.say || (e.kind === 'granted' ? 'Boleh.' : 'Tidak boleh.'), { by: e.by, tone: e.kind === 'granted' ? 'good' : 'bad' }); }
    }
    if (d.state === 'run') {
      if (!d.busy && allOk(res.current)) { d.hold += dt; if (d.hold > (d.acted ? 0.7 : 1.7)) end(true); }
      else { d.hold = 0; d.left -= w; if (d.left <= 0) end(false); }
      setDay((o) => ({ ...o, left: Math.max(0, d.left / d.full) }));
    } else if (d.state === 'ok' || d.state === 'miss') { d.wait -= dt; if (d.wait <= 0) begin(d.k + 1); }
  };
  useEffect(() => {
    const first = setTimeout(() => { if (now.current.k < 0) begin(0); }, 500);
    let last = performance.now();
    const id = setInterval(() => { const t = performance.now(), dt = Math.min(0.5, (t - last) / 1000); last = t; if (!document.hidden) step.current(dt); }, 160);
    return () => { clearTimeout(first); clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── the hands ───────────────────────────────────────────────── */
  const act = (next, sound) => {
    if (next === live.current) return false;
    put(next);
    now.current.acted = true;
    now.current.hold = 0;
    const q = (res.current = solve(next));
    sfx[sound]?.();
    haptic(9);
    if (now.current.state === 'run') allOk(q) ? cap.tell(next.day[now.current.k].say) : complain(next, q);
    return true;
  };
  const refuse = (id, why) => { sfx.loss(); setNo(id); setTimeout(() => setNo(null), 320); if (why) cap.tell(why, { tone: 'bad' }); };
  const chain = (st, via) => via.slice(1).reduce((q, id, i) => connect(m, q, via[i], id), st);
  const wireTo = (a, b) => { const c = canWire(m, live.current, a, b); if (!c.ok) { refuse(b, c.why || 'Dua ini tidak bisa disambung.'); return; } act(connect(m, live.current, a, b), 'drop'); setSel(null); };
  const land = (sid, x, y) => {
    const g = geo.current;
    if (y > g.y1 - 4) return;
    const w = Object.entries(g.pts).map(([id, p]) => [id, near(p, x, y).d]).filter(([, d]) => d < 30).sort((a, b) => a[1] - b[1])[0]?.[0];
    const spot = g.room(x, y, live.current.wires[w]), { s: next, why } = place(m, live.current, sid, w);
    if (why != null || !spot) { refuse(sid, why || 'Chipnya sudah penuh.'); return; }
    setSpots((o) => ({ ...o, ...spot.shift, [sid]: spot.at }));
    act(next, 'stamp');
    setSel(null);
  };
  const unwire = (id) => { act(cut(live.current, id), 'swipe'); setSel(null); };
  const tap = (id) => {
    const n = live.current.nodes[id], q = res.current.sinks[id];
    if (sel?.node && sel.node !== id && (n.role !== 'source')) { wireTo(sel.node, id); return; }
    if (sel?.node === id) { setSel(null); return; }
    if (n.role !== 'sink') setSel({ node: id });
    sfx.lift();
    if (q && !q.ok) complain(live.current, { ...res.current, sinks: { [id]: q } });
    else cap.tell(n.down ? `${n.name} mati.` : q ? `${n.name} sudah pas.` : n.hint || n.name, { by: n.down || q ? undefined : n.name });
  };
  const at = (e) => { const b = geo.current.el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const g = useRef(null);
  const down = (e) => {
    if (done || g.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [x, y] = at(e), id = geo.current.node(x, y, 1); // a stroke may start in the narrow gap between two blocks
    now.current.busy = true;
    g.current = { id, x, y, px: x, py: y, via: id ? [id] : null, moved: false, told: null };
  };
  const move = (e) => {
    const h = g.current;
    if (!h) return;
    const [x, y] = at(e);
    if (!h.moved && Math.hypot(x - h.x, y - h.y) < 9) return;
    h.moved = true;
    if (!h.id) {
      const p = [h.px, h.py], q = [x, y];
      for (const [id, pts] of Object.entries(geo.current.pts)) if (live.current.wires[id] && crosses(pts, p, q)) unwire(id);
      h.px = x; h.py = y;
      setSlash({ a: [h.x, h.y], b: q });
      return;
    }
    if (live.current.nodes[h.id].role === 'sink' || live.current.nodes[h.id].cools) return;
    const n = geo.current.node(x, y);
    // a screen is where a wire ends: only the one under the finger counts, not one it passed
    if (h.via.length > 1 && n !== h.via.at(-1) && live.current.nodes[h.via.at(-1)].role === 'sink') h.via = h.via.slice(0, -1);
    const last = h.via.at(-1);
    if (n && n !== last) {
      const back = h.via.indexOf(n);
      if (back >= 0) { h.via = h.via.slice(0, back + 1); h.told = null; }
      else {
        const c = canWire(m, chain(live.current, h.via), last, n);
        if (c.ok) { h.via = [...h.via, n]; h.told = null; sfx.tick(); haptic(7); }
        else h.told = { id: n, why: c.why }; // said only if the finger lets go here
      }
    } else h.told = null;
    setSel(null);
    setGrab({ via: h.via, x, y });
  };
  const up = (e) => {
    const h = g.current;
    g.current = null;
    now.current.busy = false;
    setSlash(null);
    setGrab(null);
    if (!h || e.type === 'pointercancel') return;
    if (h.moved) { if (h.told) refuse(h.told.id, h.told.why); else if (h.via?.length > 1) act(chain(live.current, h.via), 'drop'); return; }
    if (h.id) { tap(h.id); return; }
    if (sel?.shelf) { land(sel.shelf, h.x, h.y); return; }
    const w = Object.entries(geo.current.pts).map(([id, p]) => [id, near(p, h.x, h.y)]).filter(([, q]) => q.d < 20).sort((a, b) => a[1].d - b[1].d)[0];
    setSel(w && sel?.wire !== w[0] ? { wire: w[0] } : null);
    if (w) sfx.lift();
  };

  /* the shelf: a block in the hand */
  const sh = useRef(null);
  const take = (b) => {
    if (b.state === 'locked') { act(request(live.current, b.id), 'lift'); cap.tell([b.hint, `Izinnya diminta ke ${b.approval.by}.`].filter(Boolean)); return; }
    if (b.state !== 'free') return;
    setSel(sel?.shelf === b.id ? null : { shelf: b.id });
    sfx.lift();
    cap.tell(s.budget < b.cost ? 'Bahannya tidak cukup. Potong satu jalur dulu.' : b.hint || b.name, { by: b.name });
  };
  const sDown = (e, b) => { if (done) return; e.currentTarget.setPointerCapture?.(e.pointerId); sh.current = { b, x: e.clientX, y: e.clientY, moved: false }; now.current.busy = true; };
  const sMove = (e) => {
    const h = sh.current;
    if (!h) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 9) return;
    if (h.b.state !== 'free' || s.budget < h.b.cost) return;
    if (!h.moved) { sfx.lift(); setSel(null); }
    h.moved = true;
    const [x, y] = at(e);
    setCarry({ id: h.b.id, x, y: y - 26 });
  };
  const sUp = (e) => {
    const h = sh.current;
    sh.current = null;
    now.current.busy = false;
    setCarry(null);
    if (!h || e.type === 'pointercancel') return;
    if (!h.moved) { take(h.b); return; }
    const [x, y] = at(e);
    land(h.b.id, x, y - 26);
  };

  const commit = () => {
    if (done) return;
    now.current.over = true;
    setDone(true);
    sfx.stamp();
    haptic([14, 40, 24]);
    const l = now.current.res;
    const out = { module_type: 'tech_pipe_operation', feature_type: 'flow', action_data: actionData(live.current, { served: l.filter((x) => x.ok).length, total: l.length, moments: l.map((x, i) => ({ said: live.current.day[i].say, served: x.ok, seconds: x.seconds })) }), captured_at: new Date().toISOString() };
    setTimeout(() => onComplete?.(out), calm ? 250 : 950);
  };

  /* what would be, while something is in the hand */
  const planKey = grab ? grab.via.join('>') : carry ? `${carry.id}@${geo.current?.wireAt(carry.x, carry.y) ?? ''}` : '';
  const plan = useMemo(() => {
    if (grab && grab.via.length > 1) return chain(live.current, grab.via);
    if (carry) { const w = geo.current?.wireAt(carry.x, carry.y); return w ? place(m, live.current, carry.id, w).s : null; }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);
  const pr = useMemo(() => plan && solve(plan), [plan]);
  const spend = plan ? s.budget - plan.budget : carry || sel?.shelf ? s.shelf.find((b) => b.id === (carry?.id ?? sel.shelf)).cost : 0;
  const kept = day.res.filter((x) => x.ok).length / Math.max(1, day.res.length);
  const mood = day.state === 'ok' ? 1 : day.state === 'miss' ? -1 : day.state === 'end' ? kept * 2 - 1 : Math.max(-1, joyOf(pr ?? r) * 1.5 - 0.7 - (1 - day.left) * 0.5);
  const guilty = useMemo(() => blame(s, r)?.block, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  const from = grab?.via.at(-1) ?? sel?.node;
  const base = grab && plan ? plan : s;
  const can = from ? Object.fromEntries(Object.keys(s.nodes).filter((id) => id !== from).map((id) => [id, grab?.via.includes(id) || canWire(m, base, from, id).ok])) : null;

  return (
    <World room={s.sun ? ['#FF9E6B', '#EE8350', ROOM[2]] : ROOM} title={m.title} about={m.prompt} cap={cap} className="ps"
      foot={day.state === 'end'
        ? <CommitBar ready={!done} hint="" label={m.finish} onCommit={commit} />
        : (
          <div className="ps-shelf">
            <div className="ps-stock" role="img" aria-label={`Bahan tersisa ${s.budget}`}><b>Bahan</b>{Array.from({ length: Math.max(m.budget, s.budget) }, (_, i) => <i key={i} data-off={i >= s.budget || undefined} data-spend={(i < s.budget && i >= s.budget - spend) || undefined} />)}</div>
            <div className="ps-tray" style={{ '--n': Math.max(1, m.shelf.length) }}>
              {s.shelf.map((b) => (
                <button key={b.id} type="button" className="ps-item" data-state={b.state} data-poor={(b.state === 'free' && s.budget < b.cost) || undefined} data-on={sel?.shelf === b.id || undefined} data-out={carry?.id === b.id || undefined} data-no={no === b.id || undefined} disabled={b.state === 'used' || done}
                  onPointerDown={(e) => sDown(e, b)} onPointerMove={sMove} onPointerUp={sUp} onPointerCancel={sUp} onClick={(e) => e.detail === 0 && take(b)}
                  aria-label={`${b.name}. ${b.hint} Bahan ${b.cost}.${b.state === 'locked' ? ` Perlu izin ${b.approval.by}.` : ''}`}>
                  {b.state !== 'used' && (
                    <>
                      <BlockArt art={b.art} load={0.5} color="#1B1830" off={b.state !== 'free'} style={{ height: 20 }} />
                      <span className="ps-iname">{b.name}</span>
                      <span className="ps-cost">{b.state === 'locked' ? <><Stamp id="lock" lit="#1B1830" dim={null} />Minta izin</> : b.state === 'asked' ? <><Stamp id="hourglass" lit="#56526e" dim={null} />{b.approval.by}</> : b.state === 'denied' ? 'Ditolak' : Array.from({ length: b.cost }, (_, i) => <i key={i} />)}</span>
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}>
      {(api) => (
        <>
          <div className="ps-band">
            <div className="ps-line">
              <Face i={cast[0]} coat="#1F9D78" mood={mood} gaze={0.6} style={{ width: 58 }} />
              <div className="ps-day" role="img" aria-label={`Kejadian ${Math.max(1, day.k + 1)} dari ${s.day.length}`}>
                {s.day.map((_, i) => { const o = day.res[i]; return <span key={i} data-r={o ? (o.ok ? 'ok' : 'miss') : i === day.k ? 'now' : undefined}>{o ? <Stamp id={o.ok ? 'check' : 'ban'} lit="#fff" dim={null} /> : i === day.k && <i data-low={day.left < 0.3 || undefined} style={{ transform: `scaleX(${day.left.toFixed(3)})` }} />}</span>; })}
              </div>
            </div>
          </div>
          <Floor api={api} geo={geo} m={m} s={s} r={r} plan={plan} pr={pr} spots={spots} grab={grab} carry={carry} sel={sel} can={can} no={no} news={news} slash={slash} night={day.night} cast={cast} done={done} cheer={day.state === 'ok'} culprit={day.state === 'run' && !grab && !carry ? guilty : null} teach={day.state === 'run' || day.k < 0}
            on={{ onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up }} tap={tap} cutWire={unwire} speed={(id) => { act(boost(live.current, id), s.turbo[id] ? 'down' : 'charge'); setSel(null); }} />
        </>
      )}
    </World>
  );
}
