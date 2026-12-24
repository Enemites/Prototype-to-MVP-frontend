// PLATFORM · Spatial Interaction surface.
//
// One rule: send a team to a place and the place becomes yours.
// One gesture: pull a pin onto a place (or tap the pin, then the place; or just
// the place). One place to look: the choices sit on the board where they act,
// the board itself is the scoreboard, and a single line below says whose turn
// it is. The world moves only while every team is busy, so nothing is missed
// while thinking and nothing is waited for: a move, two seconds of world, the
// place flips, the next question.
//
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onLive }

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useRuntime } from '../kit/useRuntime';
import { clockLabel } from '../kit/Hud';
import { geographyOf, setupSpatial, tickSpatial, applySpatial, outputOfSpatial, previewRoute } from './engine';
import { groundOf, oriented, paintOver, paintUnder, SPILL } from './ground';
import { dangers, headingFor, isBusy, moveTo, movesFor, myTeams } from './moves';
import { modelOf, Pin, Place, TALL, TONE } from './art';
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
  if (size && tall.current == null) tall.current = size.h > size.w * 0.95;
  return (
    <div ref={box} className="bd">
      {size && size.w > 0 && <Field {...props} pack={oriented(openCards(props.pack), tall.current)} size={size} />}
    </div>
  );
}

function Field({ pack, size, onComplete, onFeed, onLive }) {
  const geo = useMemo(() => geographyOf(pack), [pack]);
  const ground = useMemo(() => groundOf(pack, geo), [pack, geo]);
  const [sel, setSel] = useState(null); // the team in hand
  const [aim, setAim] = useState(null); // the place under the finger
  const [drag, setDrag] = useState(null); // { x, y } in world units while pulling
  const [beat, setBeat] = useState(false); // a place just changed hands: let it land
  const [wins, setWins] = useState([]);
  const [score, setScore] = useState(null); // what the numbers on top show
  const [news, setNews] = useState(null);
  const [said, setSaid] = useState(null); // why a place cannot be reached
  const [rest, setRest] = useState({});
  const seq = useRef(0);
  const streak = useRef(0);
  const last = useRef(null);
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
    setDrag(null);
    if (!m || m.block) return say(siteId, m?.block ?? 'Belum bisa');
    if (!m.afford) return say(siteId, `Butuh ${Math.round(m.cost)} ${money}`.trim());
    begin();
    rt.act({ type: 'order', unit: u.id, steps: m.steps });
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

  // ── screen ↔ world ────────────────────────────────────────────────────
  const narrow = size.w < 640;
  const top = narrow ? 72 : 74;
  const low = narrow ? 92 : 78;
  const k = Math.min((size.w + (narrow ? 26 : 0)) / geo.W, (size.h - top - low + 26) / geo.H);
  const ox = (size.w - geo.W * k) / 2;
  const oy = top - 12 + (size.h - top - low + 24 - geo.H * k) / 2;
  const px = 1 / k; // world units per screen pixel
  const unit = Math.max(0.82, Math.min(1.25, (Math.min(geo.W, geo.H) * k) / 520)); // pieces grow a little on a desk
  const grow = (x) => (0.86 + Math.min(4, x.value ?? 1) * 0.09) * unit;
  const box = { viewBox: `${-ox * px} ${-oy * px} ${size.w * px} ${size.h * px}`, width: size.w, height: size.h };
  const root = useRef(null);
  const world = (e) => {
    const r = root.current.getBoundingClientRect();
    return { x: (e.clientX - r.left - ox) * px, y: (e.clientY - r.top - oy) * px };
  };

  const under = useRef(null);
  const over = useRef(null);
  useEffect(() => {
    paintUnder(under.current, ground, k);
    paintOver(over.current, ground, k);
  }, [ground, k]);
  const sheet = { left: ox - SPILL * k, top: oy - SPILL * k, width: (geo.W + SPILL * 2) * k, height: (geo.H + SPILL * 2) * k };

  // ── pulling a pin ─────────────────────────────────────────────────────
  const grab = useRef(null);
  const still = useRef(null); // where the last order was given: the mouse resting there is not a new wish
  const snap = (p) => {
    let best = null;
    for (const x of Object.values(s.sites)) {
      const d = Math.hypot(x.pos.x - p.x, x.pos.y - 14 * px - p.y);
      if (d < 46 * px && (!best || d < best.d)) best = { id: x.id, d };
    }
    return best?.id ?? null;
  };
  const down = (e, id) => {
    if (crisis || s.ended) return;
    grab.current = { id, x: e.clientX, y: e.clientY };
    try {
      root.current.setPointerCapture(e.pointerId);
    } catch {
      /* best effort */
    }
  };
  const move = (e) => {
    const g = grab.current;
    if (!g) return;
    if (!g.live && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 8) return;
    if (!g.live) {
      g.live = true;
      setSel(g.id);
      sfx.lift();
      haptic(8);
    }
    const p = world(e);
    const to = snap(p);
    if (to !== g.to) {
      g.to = to;
      setAim(to);
      if (to) {
        sfx.tick();
        haptic(6);
      }
    }
    setDrag(p);
  };
  const up = (e) => {
    const g = grab.current;
    grab.current = null;
    if (!g) return;
    if (!g.live) {
      setSel((q) => (q === g.id ? null : g.id));
      sfx.lift();
      return;
    }
    setDrag(null);
    setAim(null);
    if (g.to) send(g.id, g.to, e);
  };

  // ── where everyone stands ─────────────────────────────────────────────
  const spots = {};
  const stand = (u) => {
    if (!u.at || u.leg || u.airTo) return { x: 0, y: 0 };
    const n = (spots[u.at] = spots[u.at] ?? { player: 0, enemy: 0 });
    const i = n[u.side]++;
    return { x: (u.side === 'player' ? -1 : 1) * (31 + i * 21) * unit, y: (7 + i * 3) * unit };
  };
  const pins = Object.values(s.units)
    .filter((u) => !u.dead && u.side !== 'npc')
    .map((u) => ({ u, off: stand(u) }));
  const ways = pins
    .map(({ u }) => {
      const to = headingFor(u) ?? (u.side === 'enemy' ? u.intent?.target : null);
      if (!to || !s.sites[to] || (u.task && !u.leg)) return null;
      const r = previewRoute(pack, s, u.id, to);
      return r?.segments.length ? { id: u.id, side: u.side, d: pathOfWay(r), end: endOfWay(r), to } : null;
    })
    .filter(Boolean);
  const peak = Math.max(0.01, ...(turn?.moves ?? []).map((m) => m.gain + m.stake));
  const from = turn && s.units[turn.u.id];
  const mineNow = new Set(Object.values(s.sites).filter((x) => x.owner === 'player').map((x) => x.id));
  const theirs = new Set(Object.values(s.sites).filter((x) => x.owner === 'enemy').map((x) => x.id));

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

  const night = s.night > 0.1 ? s.night : 0;
  // a question takes the lower part: the island steps back so its place stays in view
  const [askH, setAskH] = useState(0);
  const zoom = crisis && !s.ended && askH ? Math.max(0.5, Math.min(1, (size.h - top - askH - 14) / (geo.H * k + 10))) : 1;
  const best = asking && !rt.started && !drag ? turn.moves[0] : null;

  return (
    <div ref={root} className="bd-root" data-night={night > 0.5 || undefined} data-drag={drag ? '' : undefined} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="bd-world" style={{ transform: zoom < 1 ? `scale(${zoom})` : undefined, transformOrigin: `50% ${top}px` }}>
      <canvas ref={under} className="bd-sheet" style={sheet} aria-hidden />
      <svg className="bd-layer" {...box} aria-hidden>
        <Tiles ground={ground} control={s.control} sites={s.sites} aim={target && !target.block && target.rel !== 'own' ? s.sites[aim].region : null} />
      </svg>
      <canvas ref={over} className="bd-sheet" style={sheet} aria-hidden />
      <div className="bd-dusk" style={{ opacity: night * 0.42 }} aria-hidden />

      <svg className="bd-layer bd-live" {...box} onPointerDown={(e) => e.target === e.currentTarget && setSel(null)}>
        {/* roads between two places of one owner come alive */}
        {ground.roads.map((r) => {
          const side = mineNow.has(r.a) && mineNow.has(r.b) ? 'player' : theirs.has(r.a) && theirs.has(r.b) ? 'enemy' : null;
          return side ? <path key={r.id} d={lineOf(r.geo.pts)} className="bd-traffic" style={{ stroke: TONE[side].main, strokeWidth: 8 }} /> : null;
        })}

        {ways.map((w) => (
          <g key={w.id} className="bd-way" data-side={w.side} data-mine={mineNow.has(w.to) || undefined}>
            <path d={w.d} style={{ strokeWidth: 9 * unit * px }} className="bd-way-edge" />
            <path d={w.d} style={{ strokeWidth: 5 * unit * px, stroke: TONE[w.side].main, strokeDasharray: `${9 * px} ${8 * px}`, '--gap': `${-17 * px}px` }} className="bd-way-line" />
          </g>
        ))}

        {target?.way?.segments.length > 0 && !drag && <path d={pathOfWay(target.way)} className="bd-peek" style={{ strokeWidth: 6 * px, strokeDasharray: `${0.1 * px} ${11 * px}` }} />}

        {/* places */}
        {Object.values(s.sites)
          .sort((a, b) => a.pos.y - b.pos.y)
          .map((x) => {
            const m = asking ? turn.moves.find((q) => q.site === x.id) : null;
            const live = asking && (m || aim === x.id);
            return (
              <g
                key={x.id}
                transform={`translate(${x.pos.x},${x.pos.y}) scale(${px})`}
                className="bd-place"
                data-dim={(asking && !m && aim !== x.id && from?.at !== x.id && !risk[x.id]) || undefined}
                data-focus={(crisis && crisis.focus === x.id) || undefined}
                data-site={x.id}
                data-testid={m ? 'spatial-order' : undefined}
                role="button"
                tabIndex={crisis || s.ended ? -1 : 0}
                aria-label={labelOf(pack, s, x, turn, m, money)}
                onClick={(e) => send(turn?.u.id, x.id, e)}
                onPointerMove={(e) => {
                  if (e.pointerType !== 'mouse' || grab.current || !turn || aim === x.id) return;
                  if (still.current && Math.hypot(e.clientX - still.current.x, e.clientY - still.current.y) < 14) return;
                  still.current = null;
                  setAim(x.id);
                }}
                onPointerLeave={(e) => e.pointerType === 'mouse' && !grab.current && setAim(null)}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && turn && setAim(x.id)}
                onBlur={() => !grab.current && setAim(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    send(turn?.u.id, x.id);
                  }
                }}
              >
                <circle className="bd-hit" cy={-8 * unit} r={Math.max(25, 34 * unit)} />
                {live && <ellipse className="bd-spot" rx={34 * grow(x)} ry={17 * grow(x)} data-on={aim === x.id || undefined} />}
                {risk[x.id] && <ellipse className="bd-alarm" rx={33 * grow(x)} ry={16 * grow(x)} />}
                <Place model={modelOf(x)} owner={x.owner} name={x.name} size={grow(x)} rise={wins.find((w) => w.site === x.id)?.id} />
                <Work s={s} pack={pack} x={x} size={grow(x)} />
              </g>
            );
          })}

        {/* pulling: an arrow from the pin to the finger */}
        {drag && from && <Pull a={{ x: from.pos.x, y: from.pos.y }} b={aim ? { x: s.sites[aim].pos.x, y: s.sites[aim].pos.y - 6 * px } : drag} px={px} ok={Boolean(aim && target && !target.block && target.afford)} />}

        {/* the first time, the board shows how */}
        {best && <Hint a={{ x: from.pos.x - 27 * unit * px, y: from.pos.y - 18 * px }} b={{ x: s.sites[best.site].pos.x, y: s.sites[best.site].pos.y - 8 * px }} px={px} />}

        {/* teams */}
        {pins.map(({ u, off }) => {
          const mine = u.side === 'player';
          const on = asking && turn.u.id === u.id;
          return (
            <g key={u.id} className="bd-pin" style={{ transform: `translate(${u.pos.x + off.x * px}px, ${u.pos.y + off.y * px}px)`, transitionDuration: `${STEP}ms` }}>
              <g
                transform={`scale(${px * unit})`}
                data-side={u.side}
                data-on={on || undefined}
                data-idle={(mine && !on && !isBusy(u) && asks.some((a) => a.u.id === u.id)) || undefined}
                className="bd-pin-body"
                {...(mine
                  ? {
                      role: 'button',
                      tabIndex: crisis || s.ended ? -1 : 0,
                      'aria-label': `${u.name}${isBusy(u) ? ', sedang bertugas' : ''}`,
                      'aria-pressed': on,
                      'data-team': u.id,
                      onPointerDown: (e) => down(e, u.id),
                      onKeyDown: (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSel((q) => (q === u.id ? null : u.id));
                          sfx.lift();
                        }
                      },
                    }
                  : { 'aria-hidden': true })}
              >
                <ellipse cx="0" cy="0" rx="9" ry="3.6" fill="rgba(30,24,12,0.32)" />
                {on && <ellipse className="bd-ring" rx="17" ry="7" />}
                <g className="bd-pin-lift">
                  <g key={u.born ?? 0} className={u.born != null && s.t - u.born < 4 ? 'bd-land' : undefined}>
                    <Pin glyph={u.glyph} side={u.side} small={!mine} />
                    {u.strength < 70 && (
                      <g transform="translate(-13,-55)">
                        <rect width="26" height="5" rx="2.5" fill="rgba(255,255,255,0.9)" />
                        <rect x="1" y="1" width={24 * Math.max(0.05, u.strength / 100)} height="3" rx="1.5" fill={u.strength < 35 ? '#e2452c' : '#2c9a5c'} />
                      </g>
                    )}
                  </g>
                </g>
                {mine && <circle cy="-26" r="25" fill="transparent" />}
              </g>
            </g>
          );
        })}

        {/* what each place would give, right on the place */}
        {asking &&
          Object.values(s.sites).map((x) => {
            const i = turn.moves.findIndex((q) => q.site === x.id);
            const m = i >= 0 ? turn.moves[i] : aim === x.id ? target : null;
            if (!m || m.block) return null;
            return <Worth key={`${turn.u.id}-${x.id}`} x={x} m={m} px={px} size={grow(x)} on={aim === x.id} first={i === 0 && !rt.started} rank={i} onPick={(e) => send(turn.u.id, x.id, e)} k={0.92 + 0.34 * ((m.gain + m.stake) / peak)} delay={Math.max(0, i) * 0.045} />;
          })}

        {said && s.sites[said.site] && (
          <g key={said.id} transform={`translate(${s.sites[said.site].pos.x},${s.sites[said.site].pos.y}) scale(${px})`} className="bd-no">
            <g>
              <rect x={-(said.text.length * 3.8 + 12)} y="-78" width={said.text.length * 7.6 + 24} height="30" rx="15" />
              <text y="-58">{said.text}</text>
            </g>
          </g>
        )}

        {wins.map((w) => (
          <Burst key={w.id} at={s.sites[w.site].pos} px={px} good={w.good} seed={w.id} />
        ))}
      </svg>
      </div>

      <Score pack={pack} shown={shown} ghost={target && !target.block && target.rel !== 'own' ? target.gain : 0} clock={clockLabel(pack.clock, s.t)} cash={s.res.player} money={money} cost={target?.cost ?? 0} />
      {wins.map((w) => w.d !== 0 && <Fly key={w.id} d={w.d} from={{ x: ox + s.sites[w.site].pos.x * k, y: oy + s.sites[w.site].pos.y * k - 50 }} to={{ x: Math.max(52, size.w / 2 - Math.min(300, size.w / 2 - 16) + 34), y: 26 }} />)}

      {crisis && !s.ended ? (
        <Ask key={crisis.key} it={crisis} onPick={(id) => rt.choose(id)} onSize={setAskH} />
      ) : (
        <div className="bd-line" data-tone={!asking && news ? news.tone : undefined} aria-live="polite">
          {asking ? (
            <>
              <span className="bd-who" aria-hidden>
                <svg viewBox="-22 -50 44 52" width="34" height="40">
                  <Pin glyph={turn.u.glyph} side="player" />
                </svg>
              </span>
              <p>
                {target && !target.block ? (
                  <>
                    <b>{target.rel === 'own' ? `Jaga ${s.sites[aim].name}` : s.sites[aim].name}</b>
                    <small>{[target.cost > 0 && `${Math.round(target.cost)} ${money}`.trim(), `selesai ${clockLabel(pack.clock, Math.min(s.duration, s.t + target.ticks))}`].filter(Boolean).join(', ')}</small>
                  </>
                ) : (
                  <>
                    <b>{turn.u.name} ke mana?</b>
                    {!rt.started && <small>{pack.mission}</small>}
                  </>
                )}
              </p>
              {spare && !target && (
                <button type="button" className="bd-hire" onClick={hire} aria-label={`Tambah ${spare.name}, ${spare.cost} ${money}`}>
                  <svg viewBox="-22 -50 44 52" width="24" height="29" aria-hidden>
                    <Pin glyph={spare.glyph} side="player" />
                  </svg>
                  <span>
                    Tambah
                    <small>
                      {spare.cost} {money}
                    </small>
                  </span>
                </button>
              )}
              {rt.started && !target && (
                <button type="button" className="bd-skip" onClick={wait}>
                  Diam dulu
                </button>
              )}
            </>
          ) : s.ended ? (
            <p>
              <b>{shown.me >= shown.them ? `${clockLabel(pack.clock, s.t)}. Kamu yang terbesar.` : `${clockLabel(pack.clock, s.t)}. ${pack.sides?.enemy?.label ?? 'Lawan'} yang terbesar.`}</b>
            </p>
          ) : (
            <p key={news?.id ?? 'go'} className="bd-news">
              <b>{news?.text ?? 'Berangkat.'}</b>
            </p>
          )}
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

/* ── geometry ───────────────────────────────────────────────────────── */
const LINES = new WeakMap();
const lineOf = (pts) => {
  if (!LINES.has(pts)) LINES.set(pts, pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(''));
  return LINES.get(pts);
};
const pathOfWay = (r) => r.segments.flatMap((g) => g.pts).map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join('');
const endOfWay = (r) => {
  const p = r.segments[r.segments.length - 1].pts;
  return p[p.length - 1];
};

/* ── tiles: the board is the scoreboard ─────────────────────────────── */
function Tiles({ ground, control, sites, aim }) {
  return (
    <>
      <defs>
        {['player', 'enemy', 'npc'].map((a) => (
          <pattern key={a} id={`bd-mix-${a}`} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="26" height="26" fill={TONE.free.tile} />
            <rect width="13" height="26" fill={TONE[a].tile} />
          </pattern>
        ))}
      </defs>
      {ground.tiles.map((t) => (
        <Tile key={t.id} t={t} c={control[t.id]} sites={sites} aimed={aim === t.id} />
      ))}
    </>
  );
}

/** One area. A new owner's colour spreads out from the place that turned it. */
function Tile({ t, c, sites, aimed }) {
  const lead = !c ? null : c.owner === 'contested' ? (c.player >= c.enemy && c.player > 0 ? 'player' : c.enemy > 0 ? 'enemy' : 'npc') : c.owner;
  const fill = !lead ? TONE.free.tile : c.owner === 'contested' ? `url(#bd-mix-${lead})` : TONE[lead].tile;
  const [base, setBase] = useState(fill);
  const owners = useRef(sites);
  const [wave, setWave] = useState(null);
  useEffect(() => {
    if (fill === base && !wave) {
      owners.current = sites;
      return;
    }
    if (wave?.fill === fill) return;
    const here = Object.values(sites).filter((x) => x.region === t.id);
    const x = here.find((q) => owners.current[q.id]?.owner !== q.owner) ?? here[0];
    owners.current = sites;
    if (CALM || !x) setBase(fill);
    else setWave({ fill, x: x.pos.x, y: x.pos.y, id: `${t.id}-${Math.round(performance.now())}` });
  }, [fill, base, wave, sites, t.id]);
  return (
    <g>
      <path d={t.d} fill={base} className="bd-tile" />
      {wave && (
        <>
          <clipPath id={`w-${wave.id}`}>
            <motion.circle cx={wave.x} cy={wave.y} initial={{ r: 20 }} animate={{ r: 620 }} transition={{ duration: 0.75, ease: [0.2, 0.7, 0.3, 1] }} onAnimationComplete={() => { setBase(wave.fill); setWave(null); }} />
          </clipPath>
          <path d={t.d} fill={wave.fill} className="bd-tile" clipPath={`url(#w-${wave.id})`} />
        </>
      )}
      {aimed && <path d={t.d} className="bd-tile-aim" />}
    </g>
  );
}

/* ── small parts ────────────────────────────────────────────────────── */

/** Work under way at a place: a ring that fills in the worker's colour. */
function Work({ s, pack, x, size }) {
  const u = Object.values(s.units).find((q) => !q.dead && q.task?.target === x.id && q.side !== 'npc' && q.at === x.id);
  if (!u) return null;
  const op = pack.ops?.[u.task.op];
  const f = op?.kind === 'attack' ? Math.max(0, Math.min(1, 1 - x.strength / (x.maxStrength ?? 100))) : Math.min(1, u.task.prog / (u.task.total || 1));
  const rx = 31 * size;
  const ry = 15 * size;
  const len = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  return (
    <g className="bd-work">
      <ellipse rx={rx} ry={ry} stroke="rgba(255,255,255,0.85)" strokeWidth="6" />
      <ellipse rx={rx} ry={ry} stroke={TONE[u.side].main} strokeWidth="6" strokeDasharray={`${len * f} ${len}`} />
    </g>
  );
}

function Worth({ x, m, px, size, on, first, rank, k, delay, onPick }) {
  const guard = m.rel === 'own';
  const text = guard ? 'Jaga' : `+${pct(m.gain)}%`;
  const w = 24 + text.length * 9.6;
  const y = -(TALL[modelOf(x)] * size + 21);
  return (
    <g transform={`translate(${x.pos.x},${x.pos.y}) scale(${px})`} className="bd-worth" data-guard={guard || undefined} data-first={first || undefined} data-rank={rank} data-on={on || undefined} onClick={onPick} aria-hidden>
      <g transform={`translate(0,${y})`}>
        <rect x={-Math.max(26, w * 0.6)} y="-24" width={Math.max(52, w * 1.2)} height="46" fill="transparent" />
        <g className="bd-worth-in" style={{ animationDelay: `${delay}s` }}>
          <g transform={`scale(${k * (on ? 1.18 : 1)})`} className="bd-worth-size">
            <path d={`M${-w / 2 + 15},-15 h${w - 30} a15,15 0 0 1 0,30 h${-(w / 2 - 15) + 5} l-5,6.5 l-5,-6.5 h${-(w / 2 - 15) + 5} a15,15 0 0 1 0,-30 z`} />
            <text y="6">{text}</text>
          </g>
        </g>
      </g>
    </g>
  );
}

/** The arrow you pull. Thick, bent, and it snaps. */
function Pull({ a, b, px, ok }) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1;
  const mx = (a.x + b.x) / 2 - (dy / L) * Math.min(60, L * 0.16);
  const my = (a.y + b.y) / 2 - Math.abs(dx / L) * Math.min(60, L * 0.16);
  const ang = (Math.atan2(b.y - my, b.x - mx) * 180) / Math.PI;
  const d = `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
  return (
    <g className="bd-pull" data-ok={ok || undefined}>
      <path d={d} style={{ strokeWidth: 15 * px }} className="bd-pull-edge" />
      <path d={d} style={{ strokeWidth: 9 * px }} />
      <path d="M-17,-13 L3,0 L-17,13 z" transform={`translate(${b.x},${b.y}) rotate(${ang}) scale(${px * 1.2})`} className="bd-pull-tip" />
    </g>
  );
}

/** A fingertip that pulls the pin to the best place, over and over, until you do. */
function Hint({ a, b, px }) {
  return (
    <g className="bd-hint" aria-hidden>
      <motion.line x1={a.x} y1={a.y} strokeWidth={5 * px} initial={{ x2: a.x, y2: a.y, opacity: 0 }} animate={{ x2: [a.x, a.x, b.x, b.x], y2: [a.y, a.y, b.y, b.y], opacity: [0, 0.9, 0.9, 0] }} transition={{ duration: 2.2, times: [0, 0.18, 0.72, 1], repeat: Infinity, repeatDelay: 0.7 }} />
      <motion.g initial={{ x: a.x, y: a.y, opacity: 0 }} animate={{ x: [a.x, a.x, b.x, b.x], y: [a.y, a.y, b.y, b.y], opacity: [0, 1, 1, 0] }} transition={{ duration: 2.2, times: [0, 0.18, 0.72, 1], repeat: Infinity, repeatDelay: 0.7 }}>
        <circle r={15 * px} />
        <circle r={8 * px} className="bd-hint-dot" />
      </motion.g>
    </g>
  );
}

function Burst({ at, px, good, seed }) {
  const color = good ? TONE.player.main : TONE.enemy.main;
  return (
    <g transform={`translate(${at.x},${at.y}) scale(${px})`} className="bd-burst" style={{ '--c': color }}>
      <ellipse rx="34" ry="17" />
      {good &&
        Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2 + (seed % 7);
          const r = 46 + ((i * 37 + seed * 13) % 34);
          return <rect key={i} x="-3" y="-3" width="6" height={i % 3 ? 6 : 10} rx="1.4" fill={['#ffc83d', color, '#ffffff', '#39b27a'][i % 4]} style={{ '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r * 0.7 - 34}px`, '--r': `${(i * 67) % 360}deg` }} />;
        })}
    </g>
  );
}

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
