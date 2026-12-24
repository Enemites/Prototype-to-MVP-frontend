// PLATFORM · Spatial Interaction surface.
//
// One rule: send a team to a place and the place becomes yours.
// One gesture: pull a team onto a place (or just tap the place). The land is a
// living miniature; what each choice gives stands on the place itself, the
// colours of the land are the scoreboard, and the bar below says whose turn it
// is. The world moves only while every team is busy, so nothing is missed while
// thinking and nothing is waited for: a move, two seconds of world, the place
// falls, the next question.
//
// The Lab and the realms mount this same component.
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onLive }

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useRuntime } from '../kit/useRuntime';
import { clockLabel } from '../kit/Hud';
import { geographyOf, setupSpatial, tickSpatial, applySpatial, outputOfSpatial, previewRoute } from './engine';
import { fieldOf, oriented } from './world/field';
import { createWorld } from './world/world';
import { Badge, Guide, Pull, Stand } from './Overlay';
import { dangers, headingFor, isBusy, moveTo, movesFor, myTeams } from './moves';
import { useReadAloud, useSayOnShow } from '../../voice/useVoice';
import { voice } from '../../voice/engine';
import { haptic, sfx } from '../../sound';
import './board.css';

const STEP = 110; // ms per world step while everyone is busy
const CALM = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const pct = (v) => Math.round(v * 100);
const PLAIN = new WeakMap();
/** This surface plays with open cards: nothing hides, and an offer that is accepted is accepted. */
const openCards = (pack) => {
  if (!PLAIN.has(pack)) PLAIN.set(pack, { ...pack, fog: false, ops: Object.fromEntries(Object.entries(pack.ops ?? {}).map(([id, o]) => [id, { ...o, chance: 1 }])) });
  return PLAIN.get(pack);
};

/** Measures once, then turns the world to fit the screen. */
export function Board(props) {
  const box = useRef(null);
  const [size, setSize] = useState(null);
  useLayoutEffect(() => {
    const el = box.current;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const tall = useRef(null);
  // the land takes a moment to grow: show the sea first, then build
  const [go, setGo] = useState(false);
  useEffect(() => {
    let b;
    const a = requestAnimationFrame(() => (b = setTimeout(() => setGo(true), 30)));
    return () => {
      cancelAnimationFrame(a);
      clearTimeout(b);
    };
  }, []);
  if (size && tall.current == null) tall.current = size.h > size.w * 0.95;
  return (
    <div ref={box} className="bd">
      {!go && <p className="bd-wait">Menyiapkan peta…</p>}
      {go && size && size.w > 0 && <Field {...props} pack={oriented(openCards(props.pack), tall.current)} size={size} />}
    </div>
  );
}

function Field({ pack, size, onComplete, onFeed, onLive }) {
  const geo = useMemo(() => geographyOf(pack), [pack]);
  const field = useMemo(() => fieldOf(pack, geo), [pack, geo]);
  const [sel, setSel] = useState(null); // the team in hand
  const [aim, setAim] = useState(null); // the place under the finger
  const [drag, setDrag] = useState(false); // a team is being pulled
  const [beat, setBeat] = useState(false); // a place just changed hands: let it land
  const [wins, setWins] = useState([]);
  const [score, setScore] = useState(null); // what the numbers on top show
  const [news, setNews] = useState(null);
  const [said, setSaid] = useState(null); // why a place cannot be reached
  const [rest, setRest] = useState({});
  const seq = useRef(0);
  const streak = useRef(0);
  const last = useRef(null);
  const jobs = useRef({}); // since when a team works, and for how long
  const money = pack.vocab?.resourceUnit ?? '';

  // ── the world tells ───────────────────────────────────────────────────
  const onEvent = useCallback(
    (e, s) => {
      if (!e.text || e.quietFeed || e.contact) return;
      onFeed?.({ text: e.text, tone: e.tone === 'caution' ? 'warn' : e.tone, t: clockLabel(pack.clock, s.t) });
      setNews({ text: e.text, tone: e.tone, id: ++seq.current });
    },
    [onFeed, pack]
  );
  const onState = useCallback(
    (s) => {
      onLive?.({ share: s.share, enemyShare: s.enemyShare, resource: s.res.player, progress: s.t / (s.duration || 1), clock: clockLabel(pack.clock, s.t) });
      const owners = Object.fromEntries(Object.values(s.sites).map((x) => [x.id, x.owner]));
      const was = last.current ?? { owners, share: s.share };
      last.current = { owners, share: s.share };
      const flips = Object.keys(owners).filter((id) => owners[id] !== was.owners[id]);
      const now = { me: s.share, them: s.enemyShare };
      if (!flips.length) return setScore((q) => (q?.wait ? { ...q, next: now } : now));
      const mine = flips.filter((id) => owners[id] === 'player');
      const lost = flips.filter((id) => was.owners[id] === 'player');
      const d = pct(s.share - was.share);
      if (mine.length) {
        sfx.take(streak.current++);
        haptic([12, 30, 18]);
      } else if (lost.length) {
        streak.current = 0;
        sfx.down();
        haptic([30, 40, 30]);
      }
      const id = ++seq.current;
      const main = mine[0] ?? lost[0];
      if (!main) return setScore(now);
      setWins((w) => [...w.slice(-3), { id, site: main, d, good: mine.length > 0 }]);
      setTimeout(() => setWins((w) => w.filter((q) => q.id !== id)), 1500);
      setBeat(id);
      setTimeout(() => setBeat((b) => (b === id ? false : b)), CALM ? 250 : 760);
      // the number on top moves when the flying one reaches it
      setScore((q) => ({ ...(q ?? now), wait: id, next: now }));
      setTimeout(() => setScore((q) => (q?.wait === id ? { ...q.next, bump: mine.length ? 'up' : 'down', id } : q)), CALM ? 0 : 620);
      return undefined;
    },
    [onLive, pack]
  );

  const [hold, setHold] = useState(true);
  const rt = useRuntime({
    init: () => setupSpatial(pack),
    tick: (st) => {
      const n = tickSpatial(pack, st, { cheap: true });
      for (const e of n.events) if (e.capture === 'player' || e.sound === 'lights') e.sound = null; // the board plays its own
      return n;
    },
    apply: (st, a) => applySpatial(pack, st, a),
    onEvent,
    onState,
    hush: () => Boolean(drag),
    hold,
    baseMs: STEP,
    keys: false,
    captioned: true,
  });
  const s = rt.state;
  if (last.current == null) last.current = { owners: Object.fromEntries(Object.values(s.sites).map((x) => [x.id, x.owner])), share: s.share };
  const shown = score ?? { me: s.share, them: s.enemyShare };

  // ── whose turn ────────────────────────────────────────────────────────
  const crisis = rt.interrupt;
  const teams = useMemo(() => myTeams(s), [s]);
  const asks = useMemo(
    () => (s.ended || crisis ? [] : teams.filter((u) => !isBusy(u) && !(rest[u.id] > s.t)).map((u) => ({ u, moves: movesFor(pack, s, u) })).filter((a) => a.moves.length)),
    [pack, s, teams, rest, crisis]
  );
  const turn = useMemo(() => {
    if (sel && s.units[sel] && !s.units[sel].dead) return asks.find((a) => a.u.id === sel) ?? { u: s.units[sel], moves: movesFor(pack, s, s.units[sel]) };
    return [...asks].sort((a, b) => b.moves[0].worth - a.moves[0].worth)[0] ?? null;
  }, [sel, asks, s, pack]);
  const risk = useMemo(() => dangers(s), [s]);
  const asking = Boolean(turn && !beat && !crisis && !s.ended);
  useEffect(() => {
    setHold(Boolean(turn || beat || drag));
  }, [turn, beat, drag]);

  const target = useMemo(() => (aim && turn ? moveTo(pack, s, turn.u, aim) : null), [aim, turn, pack, s]);
  const spare = asking ? s.pool.find((p) => !p.used && s.res.player >= (p.cost ?? 0) + 40) : null;

  // ── the one thing a player does ───────────────────────────────────────
  const begin = () => !rt.started && rt.start();
  const say = (site, text) => {
    const id = ++seq.current;
    setSaid({ id, site, text });
    sfx.tick();
    haptic(20);
    setTimeout(() => setSaid((q) => (q?.id === id ? null : q)), 1400);
  };
  const send = (unitId, siteId, e) => {
    e?.stopPropagation();
    if (e?.clientX) still.current = { x: e.clientX, y: e.clientY };
    if (s.ended || crisis) return;
    let u = s.units[unitId];
    if (!u) {
      // nobody is in hand: the closest team that can
      const able = teams.map((q) => ({ q, m: moveTo(pack, s, q, siteId) })).filter((a) => a.m && !a.m.block);
      u = able.sort((a, b) => a.m.ticks - b.m.ticks)[0]?.q;
      if (!u) return;
    }
    const m = moveTo(pack, s, u, siteId);
    setAim(null);
    setDrag(false);
    if (!m || m.block) return say(siteId, m?.block ?? 'Belum bisa');
    if (!m.afford) return say(siteId, `Butuh ${Math.round(m.cost)} ${money}`.trim());
    begin();
    rt.act({ type: 'order', unit: u.id, steps: m.steps });
    jobs.current[u.id] = { from: s.t, ticks: Math.max(1, m.ticks) };
    setSel(null);
    setNews({ text: m.rel === 'own' ? `${u.name} menjaga ${s.sites[siteId].name}.` : `${u.name} menuju ${s.sites[siteId].name}.`, id: ++seq.current });
    sfx.commit();
    haptic([10, 24, 12]);
    return undefined;
  };
  const wait = () => {
    if (!turn) return;
    begin();
    setRest((r) => ({ ...r, [turn.u.id]: s.t + 10 }));
    setSel(null);
    sfx.tick();
  };
  const hire = () => {
    const mine = Object.values(s.sites).filter((x) => x.owner === 'player');
    const home = mine.find((x) => x.entry) ?? mine[0];
    if (!spare || !home) return;
    begin();
    const next = rt.act({ type: 'deploy', pool: spare.id, site: home.id });
    const born = Object.keys(next.units).find((id) => id.startsWith(`${spare.id}-`));
    if (born) setSel(born);
    sfx.take(1);
    haptic([12, 30, 18]);
  };

  // ── the world ─────────────────────────────────────────────────────────
  const root = useRef(null);
  const canvas = useRef(null);
  const [world, setWorld] = useState(null);
  const [broken, setBroken] = useState(false);
  const narrow = size.w < 640;
  const tall = size.h > size.w * 0.95;
  const top = narrow ? 70 : 72;
  const low = narrow ? 118 : 84;
  useLayoutEffect(() => {
    let w;
    try {
      w = createWorld({ canvas: canvas.current, field, pack, calm: CALM });
    } catch {
      setBroken(true);
      return undefined;
    }
    setWorld(w);
    w.start();
    return () => {
      w.dispose();
      setWorld(null);
    };
  }, [field, pack]);
  useLayoutEffect(() => {
    if (!world) return undefined;
    const side = narrow ? -6 : 14;
    world.resize(size.w, size.h, { top: top + (narrow ? 14 : 2), bottom: low - (narrow ? 14 : -8), left: side, right: side }, tall);
    // sizes on the page follow the land
    let was = 0;
    const read = () => {
      const u = world.scale();
      if (Math.abs(u - was) < 0.002) return;
      was = u;
      root.current?.style.setProperty('--u', u.toFixed(3));
    };
    read();
    return world.onFrame(read);
  }, [world, size.w, size.h, narrow, tall, top, low]);
  useLayoutEffect(() => world?.setState(s), [world, s]);

  const marks = useMemo(() => {
    const out = {};
    for (const u of Object.values(s.units)) {
      if (u.dead || u.side === 'npc' || !u.task || u.at !== u.task.target) continue;
      const x = s.sites[u.at];
      const op = pack.ops?.[u.task.op];
      out[u.at] = { mode: 'work', side: u.side, prog: op?.kind === 'attack' ? Math.max(0, Math.min(1, 1 - x.strength / (x.maxStrength ?? 100))) : Math.min(1, u.task.prog / (u.task.total || 1)) };
    }
    for (const id of Object.keys(risk)) out[id] = { mode: 'danger' };
    if (asking) for (const m of turn.moves) if (!risk[m.site]) out[m.site] = { mode: 'choice' };
    if (crisis?.focus) out[crisis.focus] = { mode: 'danger' };
    if (aim && target && !target.block) out[aim] = { mode: 'aim' };
    return out;
  }, [s, risk, asking, turn, aim, target, crisis, pack]);
  useEffect(() => {
    world?.setMarks(marks, target && !target.block && target.rel !== 'own' ? s.sites[aim].region : null);
  }, [world, marks, target, aim, s]);
  useEffect(() => {
    world?.setHand(asking ? turn.u.id : null);
  }, [world, asking, turn?.u.id]);
  useEffect(() => {
    if (!world) return;
    const list = [];
    for (const u of Object.values(s.units)) {
      if (u.dead || u.side === 'npc' || (u.task && !u.leg)) continue;
      const to = headingFor(u) ?? (u.side === 'enemy' ? u.intent?.target : null);
      const r = to && s.sites[to] ? previewRoute(pack, s, u.id, to) : null;
      if (!r?.segments.length) continue;
      const pts = r.segments.flatMap((g) => g.pts);
      list.push({ id: u.id, side: u.side, key: to, pts, left: lengthOf(pts), soft: u.side === 'enemy' && s.sites[to].owner !== 'player' });
    }
    if (target?.way?.segments.length && !drag) list.push({ id: 'peek', side: 'player', key: `${turn.u.id}${aim}`, pts: target.way.segments.flatMap((g) => g.pts), left: 1e9, soft: true });
    world.setWays(list);
  }, [world, s, target, aim, drag, pack, turn?.u.id]);

  // the camera leans in when the world asks about one place
  const [askH, setAskH] = useState(0);
  useEffect(() => {
    if (!world) return;
    if (crisis && !s.ended && askH) world.look(crisis.focus, 1.45, askH);
    else if (!crisis && askH) {
      world.look(null);
      setAskH(0);
    }
  }, [world, crisis, askH, s.ended]);

  // a new question is never outside the frame
  useEffect(() => {
    if (!world || !asking || world.zoom < 1.02 || drag) return;
    const seen = turn.moves.some((m) => {
      const q = siteAt(m.site, 60);
      const p = world.project(q.x, q.y, q.up);
      return p.x > 30 && p.x < size.w - 30 && p.y > top && p.y < size.h - low;
    });
    if (!seen) world.look(null);
  }, [world, asking, turn?.u.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── hands ─────────────────────────────────────────────────────────────
  // pull a team (or the place it stands on) → an arrow; elsewhere → move the map
  const grab = useRef(null);
  const hands = useRef(new Map());
  const pinch = useRef(0);
  const slid = useRef(false);
  const finger = useRef(null); // where the arrow points while it is on no place
  const still = useRef(null); // where the last order was given: the mouse resting there is not a new wish
  const here = (e) => {
    const r = root.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const snap = (q) => {
    let best = null;
    const reach = Math.max(44, world.scale() * 82);
    for (const x of Object.values(s.sites)) {
      const p = world.project(x.pos.x, x.pos.y, world.places[x.id].pos.y + 26);
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < reach && (!best || d < best.d)) best = { id: x.id, d };
    }
    return best?.id ?? null;
  };
  const hold1 = (e, id) => {
    if (crisis || s.ended || !world) return;
    grab.current = { id, x: e.clientX, y: e.clientY };
  };
  const down = (e) => {
    if (!world) return;
    slid.current = false;
    hands.current.set(e.pointerId, here(e));
    if (hands.current.size === 2) {
      grab.current = null;
      setDrag(false);
      setAim(null);
      const [a, b] = [...hands.current.values()];
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const move = (e) => {
    const q = here(e);
    const was = hands.current.get(e.pointerId);
    if (!was) return;
    const g = grab.current;
    if (hands.current.size === 2) {
      hands.current.set(e.pointerId, q);
      const [a, b] = [...hands.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      world.zoomBy(d / (pinch.current || d), (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.current = d;
      slid.current = true;
      return;
    }
    if (!g) {
      const far = Math.hypot(q.x - was.x, q.y - was.y);
      if (!slid.current && far < 8) return;
      slid.current = true;
      hands.current.set(e.pointerId, q);
      if (world.zoom > 1.01) world.panBy(q.x - was.x, q.y - was.y);
      return;
    }
    if (!g.live && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return;
    if (!g.live) {
      g.live = true;
      slid.current = true;
      try {
        root.current.setPointerCapture(e.pointerId);
      } catch {
        /* best effort */
      }
      setSel(g.id);
      setDrag(true);
      sfx.lift();
      haptic(8);
    }
    finger.current = { ...world.under(q.x, q.y), up: 16 };
    const to = snap(q);
    if (to !== g.to) {
      g.to = to;
      setAim(to);
      if (to) {
        sfx.tick();
        haptic(6);
      }
    }
  };
  const up = (e) => {
    hands.current.delete(e.pointerId);
    const g = grab.current;
    if (hands.current.size) return;
    grab.current = null;
    if (!g?.live) return;
    setDrag(false);
    setAim(null);
    if (g.to && e.type === 'pointerup') send(g.id, g.to, e);
  };
  useEffect(() => {
    const el = root.current;
    const wheel = (e) => {
      e.preventDefault();
      const q = here(e);
      world?.zoomBy(Math.exp(-e.deltaY * 0.0016), q.x, q.y);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [world]);
  const choose = (id) => {
    if (slid.current) return;
    setSel((q) => (q === id ? null : id));
    sfx.lift();
  };

  const teamAt = (id) => {
    const t = world?.teams[id];
    return t?.at ? { x: t.g.position.x, y: t.g.position.z, up: t.at.y + t.lift + 26 } : null;
  };
  const siteAt = (id, more = 0) => {
    const p = world?.places[id];
    return p ? { x: p.pos.x, y: p.pos.z, up: p.pos.y + more } : null;
  };
  const roof = (x) => {
    const p = world.places[x.id];
    return (p.info?.top ?? 40) * p.size * 1.1;
  };
  const fromTurn = useCallback(() => teamAt(turn?.u.id), [world, turn?.u.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const toBest = useCallback(() => siteAt(turn?.moves[0]?.site, 34), [world, turn?.moves[0]?.site]); // eslint-disable-line react-hooks/exhaustive-deps
  const toAim = () => (grab.current?.to ? siteAt(grab.current.to, 34) : finger.current);
  const idle = (u) => !isBusy(u) && asks.some((a) => a.u.id === u.id);
  const peak = Math.max(0.01, ...(turn?.moves ?? []).map((m) => m.gain + m.stake));
  const bound = new Set(teams.map(headingFor).filter(Boolean)); // where my people are going
  const people = Object.values(s.units).filter((u) => !u.dead && u.side !== 'npc');

  // ── the end belongs to the host ───────────────────────────────────────
  useEffect(() => {
    if (!s.ended) return undefined;
    const id = setTimeout(() => onComplete?.(outputOfSpatial(pack, rt.state)), 1100);
    return () => clearTimeout(id);
  }, [s.ended]); // eslint-disable-line react-hooks/exhaustive-deps

  useSayOnShow(pack.mission, { by: 'narrator', pri: 2, delay: 400 });
  useReadAloud([pack.mission]);
  useEffect(() => {
    const c = (pack.script ?? []).filter((e) => e.kind === 'crisis');
    voice.prime([...c.map((e) => e.title), ...c.flatMap((e) => (e.options ?? []).map((o) => o.after))].filter(Boolean));
  }, [pack]);

  const guide = asking && !rt.started && !drag && !sel && world && turn.moves[0];

  return (
    <div ref={root} className="bd-root" data-drag={drag || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} className="bd-canvas" aria-hidden onClick={() => !slid.current && setSel(null)} />
      {/* no 3D on this device: the same places and the same offers, as a list */}
      {broken && (
        <ul className="bd-plain">
          {Object.values(s.sites)
            .map((x) => ({ x, m: asking ? turn.moves.find((q) => q.site === x.id) : null }))
            .sort((a, b) => (b.m?.gain ?? -1) - (a.m?.gain ?? -1))
            .map(({ x, m }) => (
              <li key={x.id}>
                <button type="button" data-site={x.id} data-testid={m ? 'spatial-order' : undefined} data-side={x.owner ?? 'free'} disabled={!m || Boolean(crisis)} aria-label={labelOf(pack, s, x, turn, m, money)} onClick={(e) => send(turn?.u.id, x.id, e)}>
                  <span>{x.name}</span>
                  {m && <b>{m.rel === 'own' ? 'Jaga' : `+${pct(m.gain)}%`}</b>}
                </button>
              </li>
            ))}
        </ul>
      )}

      {world && (
        <>
          {/* places: the whole building is the button, its name stands in front */}
          {Object.values(s.sites)
            .sort((a, b) => a.pos.y - b.pos.y)
            .map((x) => {
              const m = asking ? turn.moves.find((q) => q.site === x.id) : null;
              const mine = teams.find((u) => u.at === x.id && !isBusy(u));
              return (
                <Stand key={x.id} world={world} at={siteAt(x.id)} className="bd-place">
                  <button
                    type="button"
                    className="bd-hit"
                    data-site={x.id}
                    data-testid={m ? 'spatial-order' : undefined}
                    tabIndex={crisis || s.ended ? -1 : 0}
                    aria-label={labelOf(pack, s, x, turn, m, money)}
                    onPointerDown={(e) => mine && hold1(e, mine.id)}
                    onClick={(e) => !slid.current && send(turn?.u.id, x.id, e)}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'mouse' || e.buttons || !turn || aim === x.id) return;
                      if (still.current && Math.hypot(e.clientX - still.current.x, e.clientY - still.current.y) < 14) return;
                      still.current = null;
                      setAim(x.id);
                    }}
                    onPointerLeave={(e) => e.pointerType === 'mouse' && !grab.current?.live && setAim(null)}
                    onFocus={(e) => e.currentTarget.matches(':focus-visible') && turn && setAim(x.id)}
                    onBlur={() => !grab.current?.live && setAim(null)}
                  />
                </Stand>
              );
            })}

          {Object.values(s.sites).map((x) => {
            const quiet = aim !== x.id && !risk[x.id] && crisis?.focus !== x.id && !(asking ? turn.moves.some((q) => q.site === x.id) : bound.has(x.id));
            return (
              <Stand key={x.id} world={world} at={siteAt(x.id)} keep={46} className="bd-tag" data-dim={quiet || undefined} aria-hidden>
                <span className="bd-name" data-side={x.owner ?? 'free'}>
                  {narrow ? twoLines(x.name) : x.name}
                </span>
              </Stand>
            );
          })}

          {/* teams: a shield above each */}
          {people.map((u) => {
            const mine = u.side === 'player';
            const on = asking && turn.u.id === u.id;
            return (
              <Stand key={u.id} world={world} at={() => { const t = world.teams[u.id]; return t?.at ? { x: t.g.position.x, y: t.g.position.z, up: t.at.y + t.lift + t.tall + 4 } : null; }} className="bd-team" data-side={u.side} data-on={on || undefined} data-idle={(mine && !on && idle(u)) || undefined}>
                {mine ? (
                  <button type="button" data-team={u.id} tabIndex={crisis || s.ended ? -1 : 0} aria-pressed={on} aria-label={`${u.name}${isBusy(u) ? ', sedang bertugas' : ''}`} onPointerDown={(e) => hold1(e, u.id)} onClick={() => choose(u.id)}>
                    <Badge glyph={u.glyph} side="player" size={narrow ? 30 : 34} />
                  </button>
                ) : (
                  <Badge glyph={u.glyph} side={u.side} size={narrow ? 23 : 27} />
                )}
                {u.strength < 70 && <i className="bd-hp" style={{ '--v': Math.max(0.05, u.strength / 100) }} data-low={u.strength < 35 || undefined} />}
              </Stand>
            );
          })}

          {/* what each place would give, right on the place */}
          {asking &&
            Object.values(s.sites).map((x) => {
              const i = turn.moves.findIndex((q) => q.site === x.id);
              const m = i >= 0 ? turn.moves[i] : aim === x.id ? target : null;
              if (!m || m.block) return null;
              const guard = m.rel === 'own';
              return (
                <Stand key={`${turn.u.id}-${x.id}`} world={world} at={siteAt(x.id, roof(x))} keep={42} className="bd-worth" data-rank={i} data-guard={guard || undefined} data-first={(i === 0 && !rt.started) || undefined} data-on={aim === x.id || undefined}>
                  <span style={{ '--k': 0.9 + 0.36 * ((m.gain + m.stake) / peak), animationDelay: `${Math.max(0, i) * 0.045}s` }} onClick={(e) => !slid.current && send(turn.u.id, x.id, e)} aria-hidden>
                    {guard ? 'Jaga' : `+${pct(m.gain)}%`}
                  </span>
                </Stand>
              );
            })}

          {drag && turn && <Pull world={world} from={fromTurn} to={toAim} ok={Boolean(aim && target && !target.block && target.afford)} />}
          {guide && <Guide world={world} from={fromTurn} to={toBest} />}

          {said && s.sites[said.site] && (
            <Stand key={said.id} world={world} at={siteAt(said.site, roof(s.sites[said.site]))} keep={90} className="bd-no">
              <span>{said.text}</span>
            </Stand>
          )}
        </>
      )}

      <Score pack={pack} shown={shown} ghost={target && !target.block && target.rel !== 'own' ? target.gain : 0} clock={clockLabel(pack.clock, s.t)} cash={s.res.player} money={money} cost={target?.cost ?? 0} />
      {world &&
        wins.map((w) => {
          if (!w.d) return null;
          const p = world.project(s.sites[w.site].pos.x, s.sites[w.site].pos.y, world.places[w.site].pos.y + 80);
          return <Fly key={w.id} d={w.d} from={{ x: p.x, y: p.y }} to={{ x: Math.max(52, size.w / 2 - Math.min(300, size.w / 2 - 16) + 34), y: 26 }} />;
        })}

      {crisis && !s.ended ? (
        <Ask key={crisis.key} it={crisis} onPick={(id) => rt.choose(id)} onSize={setAskH} />
      ) : (
        <div className="bd-dock" data-tone={!asking && news ? news.tone : undefined}>
          <div className="bd-crew">
            {teams.map((u) => {
              const on = asking && turn.u.id === u.id;
              const job = jobs.current[u.id];
              const busy = isBusy(u);
              return (
                <button key={u.id} type="button" className="bd-face" data-on={on || undefined} data-busy={busy || undefined} aria-pressed={on} aria-label={`${u.name}${busy ? ', sedang bertugas' : ''}`} disabled={s.ended} onPointerDown={(e) => hold1(e, u.id)} onClick={() => choose(u.id)} style={{ '--p': busy && job ? Math.min(1, (s.t - job.from) / job.ticks) : 0 }}>
                  <Badge glyph={u.glyph} side="player" size={36} />
                </button>
              );
            })}
            {spare && (
              <button type="button" className="bd-hire" onClick={hire} aria-label={`Tambah ${spare.name}, ${spare.cost} ${money}`}>
                <b>+</b>
                <small>
                  {spare.cost} {money}
                </small>
              </button>
            )}
          </div>
          <div className="bd-say" aria-live="polite">
            {asking ? (
              target && !target.block ? (
                <p>
                  <b>{target.rel === 'own' ? `Jaga ${s.sites[aim].name}` : s.sites[aim].name}</b>
                  <small>{[target.cost > 0 && `${Math.round(target.cost)} ${money}`.trim(), `selesai ${clockLabel(pack.clock, Math.min(s.duration, s.t + target.ticks))}`].filter(Boolean).join(', ')}</small>
                </p>
              ) : (
                <p>
                  <b>{turn.u.name} ke mana?</b>
                  {!rt.started && <small>{pack.mission}</small>}
                </p>
              )
            ) : s.ended ? (
              <p>
                <b>{shown.me >= shown.them ? `${clockLabel(pack.clock, s.t)}. Kamu yang terbesar.` : `${clockLabel(pack.clock, s.t)}. ${pack.sides?.enemy?.label ?? 'Lawan'} yang terbesar.`}</b>
              </p>
            ) : (
              <p key={news?.id ?? 'go'} className="bd-news">
                <b>{news?.text ?? 'Berangkat.'}</b>
              </p>
            )}
            {asking && rt.started && !target && (
              <button type="button" className="bd-skip" onClick={wait}>
                Diam dulu
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── words for those who listen instead of look ─────────────────────── */
function labelOf(pack, s, x, turn, m, money) {
  const who = x.owner === 'player' ? 'milikmu' : x.owner ? `milik ${pack.sides?.[x.owner]?.label ?? x.owner}` : 'belum ada yang punya';
  if (!turn || !m) return `${x.name}, ${who}`;
  return `${x.name}, ${who}. Kirim ${turn.u.name}: ${m.rel === 'own' ? 'jaga' : `tambah ${pct(m.gain)}%`}${m.cost ? `, ${Math.round(m.cost)} ${money}` : ''}`;
}

/** Long names take two lines on a phone, split at the space nearest the middle. */
const twoLines = (name) => {
  if (name.length <= 12) return name;
  const gaps = [...name].flatMap((c, i) => (c === ' ' ? [i] : []));
  if (!gaps.length) return name;
  const at = gaps.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a));
  return `${name.slice(0, at)}\n${name.slice(at + 1)}`;
};
const lengthOf = (pts) => pts.reduce((n, q, i) => (i ? n + Math.hypot(q.x - pts[i - 1].x, q.y - pts[i - 1].y) : 0), 0);

/* ── small parts ────────────────────────────────────────────────────── */

/** The gain travels from the place to the number it changes. */
function Fly({ d, from, to }) {
  return (
    <motion.b
      className="bd-fly"
      data-good={d > 0 || undefined}
      initial={{ x: from.x, y: from.y, scale: 0.6, opacity: 0 }}
      animate={{ x: [from.x, from.x, to.x], y: [from.y, from.y - 26, to.y], scale: [0.6, 1.5, 0.8], opacity: [0, 1, 0.9] }}
      transition={{ duration: 0.68, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] }}
      aria-hidden
    >
      {d > 0 ? '+' : ''}
      {d}%
    </motion.b>
  );
}

/** Numbers that roll instead of jump. */
function useRoll(v, ms = 420) {
  const [n, setN] = useState(v);
  const at = useRef(v);
  useEffect(() => {
    if (CALM) {
      at.current = v;
      setN(v);
      return undefined;
    }
    const a = at.current;
    const t0 = performance.now();
    let id;
    const step = (t) => {
      const f = Math.min(1, (t - t0) / ms);
      at.current = a + (v - a) * (1 - (1 - f) ** 3);
      setN(at.current);
      if (f < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [v, ms]);
  return n;
}

function Score({ pack, shown, ghost, clock, cash, money, cost }) {
  const me = useRoll(shown.me);
  const them = useRoll(shown.them);
  const cashNow = useRoll(cash);
  return (
    <div className="bd-score" role="status" aria-label={`${pack.sides?.player?.label ?? 'Kamu'} ${pct(shown.me)}%, ${pack.sides?.enemy?.label ?? 'Lawan'} ${pct(shown.them)}%`}>
      <div className="bd-score-me" key={`a${shown.bump === 'up' ? shown.id : ''}`} data-bump={shown.bump}>
        <b>{pct(me)}%</b>
        <span>{pack.sides?.player?.label ?? 'Kamu'}</span>
      </div>
      <div className="bd-score-mid">
        <i>
          <u style={{ width: `${me * 100}%` }} />
          {ghost > 0.005 && <s style={{ left: `${me * 100}%`, width: `${ghost * 100}%` }} />}
          <em style={{ width: `${them * 100}%` }} />
        </i>
        <span>
          <span>{clock}</span>
          <span data-low={cost > 0 || undefined}>
            {pack.vocab?.resource ?? 'Dana'} {Math.round(cashNow - cost)} {money}
          </span>
        </span>
      </div>
      <div className="bd-score-them">
        <b>{pct(them)}%</b>
        <span>{pack.sides?.enemy?.label ?? 'Lawan'}</span>
      </div>
    </div>
  );
}

/** The world asks something. One tap answers; it waits as long as you need. */
function Ask({ it, onPick, onSize }) {
  const box = useRef(null);
  useLayoutEffect(() => onSize(box.current.offsetHeight), [onSize]);
  const id = useRef(null);
  const done = useRef(false);
  useEffect(() => {
    sfx.alarm();
    haptic([20, 40, 20]);
    id.current ??= voice.say(it.title, { by: 'announcer', pri: 0, delay: 300 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useReadAloud([it.title]);
  const pick = (o) => {
    if (done.current) return;
    done.current = true;
    onPick(o);
    voice.cancel(id.current);
  };
  return (
    <div ref={box} className="bd-ask" role="alertdialog" aria-label={it.title}>
      <h3>{it.title}</h3>
      <div>
        {it.options.map((o) => (
          <button key={o.id} type="button" onClick={() => pick(o.id)} data-testid="spatial-answer">
            <b>{o.label}</b>
            {o.hint && <small>{o.hint}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
