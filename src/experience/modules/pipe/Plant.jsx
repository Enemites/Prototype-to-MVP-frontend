// PLATFORM · Technical Pipe Operation surface — "Pabrik Hidup" (diorama).
//
// The plant is a small living world, not a diagram: machines smoke and spin
// with their output, tanks fill, districts light their windows when their
// need arrives, and bubbles above a building say what is wrong. Around it the
// live shell that every module shares: sun clock, one needle, missions, the
// horizon (need vs what reaches them, with the gap you must close), cream
// cards for things you bring in, and a crisis dock when the world model
// stops the clock to ask one question.
//
// Grammar: READ (needle, lights, bubbles, horizon) → TOUCH the plant
// (pull a cable from a coupling, hold to overclock, slice to cut, drop a card
// on a pipe, tap ≈ to bypass) → FEEL (blue ghost on the horizon and on the
// plates before you let go) → WATCH it play out.
//
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onExperience, onLive, onReplay }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Scissors, X, GitBranch, Cable, TrendingUp, TrendingDown, CloudLightning, Siren, Droplet, Gauge as GaugeIcon } from 'lucide-react';
import { useRuntime } from '../kit/useRuntime';
import { useMedia } from '../kit/fit';
import { Notice, StampToast, SoundToggle, clockLabel } from '../kit/Hud';
import { LiveTitle, SunClock, Gauge, Missions, Horizon, Toolbox, Crisis, Coach, Verdict, PausedBadge } from '../kit/Shell';
import { optionView } from '../kit/crisis';
import { glyph } from '../kit/glyphs';
import { setupPipe, tick, applyPipe, canConnect, canBend, shockOf, emits, outPipes, outputOf, summarizePipe, objectivesOf, throughputOf, pipeCapacity, storageOf, seriesOf, nightOfPipe } from './engine';
import { layoutPlant, routePipes, routeNets, pointAt, distToRoute, crosses, NODE_R } from './layout';
import { NodeShape, PipeShape, TraceShape, NeedWindow, ClipDefs, flowColor, fmtU, FLOW_SLOTS, FLOW_GLYPH } from './Parts';
import { SkinDefs, FOOT, skinOf } from './Skins';
import { Ground, lookOf } from './Ground';
import { SchematicGround, NetShape, NetDots, drawPulses, timingOf } from './Schematic';
import { PINS } from './Symbols';
import { SKY, LOCK, Sky, Crews, jobsOf, updateCrews, Bursts, suggestOf, NudgeGhost, NudgeCard, nudgeAnchors, SinkStrip, sinkState, hourOf } from './Life';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import '../modules.css';
import './plant.css';

const ROLE_LABEL = { source: 'Sumber', relay: 'Relay', buffer: 'Penyangga', transformer: 'Proses', sink: 'Tujuan' };
const ORIGIN_LABEL = { natural: 'dunia nyata', built: 'dibangun', infrastructure: 'infrastruktur' };
const REV_MS = 1500; // full rev (0 → 3)
const STRIP_PX = 42; // the sink strip on the top band: its inset, height and a small gap (screen px)
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** What each node is doing, in 0..1 signals the skins understand. */
function signalsOf(s, n) {
  const sig = { util: 0, level: null, frac: 1, dirty: false, slow: false, bypassed: false, sun: 1 };
  const outFlow = Object.values(s.pipes).reduce((a, p) => a + (p.from === n.id ? p.flow : 0), 0);
  if (n.role === 'source') {
    const rated = Math.max(1, n.rate0 ?? n.rate ?? 1);
    sig.util = clamp((n.made ?? 0) / rated);
    sig.sun = clamp((n.rate ?? 0) / rated);
    if (n.reserve != null) sig.level = clamp(n.reserve / Math.max(1, n.reserve0 ?? n.reserve));
  } else if (n.role === 'sink') {
    const need = n.need ?? { rate: 1 };
    sig.frac = n.state === 'pending' ? 0 : clamp((n.got?.vol ?? 0) / Math.max(0.001, need.rate));
    sig.dirty = (n.got?.vol ?? 0) > 0.05 && need.purity != null && n.got.pur < need.purity - 0.004;
    sig.slow = (n.got?.vol ?? 0) > 0.05 && need.speed != null && n.got.vel < need.speed - 0.004;
  } else {
    sig.util = clamp(outFlow / Math.max(1, n.capacity ?? 20), 0, 1.2);
    if (n.role === 'buffer') sig.level = clamp(n.stock.vol / storageOf(n));
    sig.bypassed = Object.values(s.pipes).some((p) => p.bypass === n.id && p.bypassShare > 0);
  }
  return sig;
}

function horizonTicks(cfg, duration) {
  if (cfg?.format === 'time') {
    const per = cfg.per ?? 1;
    const stepT = 60 / per;
    if (duration / stepT <= 6) {
      const first = ((60 - ((cfg.start ?? 0) % 60)) % 60) / per;
      const out = [];
      for (let t = first; t <= duration + 0.01; t += stepT) out.push({ t, label: clockLabel(cfg, t) });
      return out;
    }
  }
  return [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const t = Math.round(f * duration);
    return { t, label: cfg?.format === 'time' || cfg?.format === 'day' ? clockLabel(cfg, t) : String(t) };
  });
}

const MARK_ICON = { need: TrendingUp, rate: TrendingDown, outage: CloudLightning, purity: Droplet, capacity: GaugeIcon, crisis: Siren };
const MARK_TEXT = { need: 'kebutuhan berubah', rate: 'pasokan berubah', outage: 'gangguan', purity: 'mutu berubah', capacity: 'kapasitas berubah', crisis: 'darurat' };

export function Plant({ pack, mode = 'lab', onComplete, onFeed, onExperience, onLive, onReplay }) {
  const [log, setLog] = useState([]);
  const [stamp, setStamp] = useState(null);
  const logId = useRef(0);
  const vocab = pack.vocab ?? {};
  // the player's hands are busy (cable, slice, hold, card in hand): the world's framing lines wait
  const hands = useRef(false);

  // crisis calls must start the instant the world stops: warm their clips
  useEffect(() => {
    const crises = (pack.script ?? []).filter((e) => e.kind === 'crisis');
    voice.prime([...crises.map((e) => e.title), ...crises.flatMap((e) => (e.options ?? []).map((o) => o.after))].filter(Boolean));
  }, [pack]);

  const onEvent = useCallback(
    (e, s) => {
      if (!e.text) return;
      const id = ++logId.current;
      setLog((l) => [{ ...e, id, t: s.t }, ...l].slice(0, 40));
      onFeed?.({ text: e.text, tone: e.tone === 'caution' ? 'warn' : e.tone, t: clockLabel(pack.clock, s.t) });
      if (e.stamp || e.lock) {
        const st = { id, tier: e.stamp ?? 'TERKUNCI', tone: e.tone, message: e.text };
        setStamp(st);
        setTimeout(() => setStamp((c) => (c?.id === id ? null : c)), 2400);
        if (e.stamp) {
          onExperience?.({ kind: 'stamp', tier: e.stamp, tone: e.tone, message: e.text });
          sfx.stamp();
        }
      }
    },
    [pack, onFeed, onExperience]
  );

  const rt = useRuntime({
    init: () => setupPipe(pack),
    tick: (s, o) => tick(s, o),
    apply: applyPipe,
    onEvent,
    hush: () => hands.current,
    onState: (s) => onLive?.({ service: s.metrics.service, purity: s.metrics.purity, velocity: s.metrics.velocity, budget: s.budget, spent: s.spent, clock: clockLabel(pack.clock, s.t) }),
  });
  const s = rt.state;
  const night = nightOfPipe(pack, s.t);
  // the world it is drawn as: plant (yards), integration board (copper traces,
  // signal pulses) or schematic (symbols, Manhattan nets, logic pulses)
  const look = lookOf(pack);
  const board = look === 'board';
  const schem = look === 'schematic';
  const Run = board ? TraceShape : schem ? NetShape : PipeShape;
  const kindOf = useCallback((st, p) => pack.flows?.find((f) => f.id === emits(st, p.from))?.kind ?? 'data', [pack]);

  // ── layout (recomputed only when the topology changes) ─────────────────
  const orderRef = useRef({});
  const topoKey =
    Object.values(s.nodes)
      .map((n) => n.id)
      .join(',') +
    '|' +
    Object.values(s.pipes)
      .map((p) => `${p.from}>${p.to}${p.bypass ? `~${p.bypass}` : ''}`)
      .join(',');
  const L = useMemo(() => {
    const l = layoutPlant(s, orderRef.current);
    orderRef.current = l.order;
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topoKey]);
  const net = useMemo(() => (schem ? routeNets(s, L, (id) => PINS[s.nodes[id]?.skin] ?? null, (p) => kindOf(s, p) === 'clock') : null), [topoKey, L, schem]); // eslint-disable-line react-hooks/exhaustive-deps
  const routes = useMemo(() => net?.routes ?? routePipes(s, L), [topoKey, L, net]); // eslint-disable-line react-hooks/exhaustive-deps

  const pipeColor = useCallback((p) => flowColor(pack, emits(s, p.from)), [pack, s]);

  // ── view mapping (svg meet ↔ canvas) ───────────────────────────────────
  const wrap = useRef(null);
  const svg = useRef(null);
  const canvas = useRef(null);
  const [box, setBox] = useState({ w: 1000, h: 600 });
  // on narrow screens the plant keeps the field's full height and scrolls sideways
  const field = useRef(null);
  const [fieldBox, setFieldBox] = useState({ w: 1000, h: 500 });
  useEffect(() => {
    const el = field.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setFieldBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // the top band: the yards get a backdrop (sky, far skyline); every look
  // reserves at least STRIP_PX screen pixels there for the sink strip, so the
  // strip never sits on a machine, a zone header or a rail label
  const sky = useMemo(() => {
    const base = look === 'plant' ? SKY : 0;
    const h = Math.max(160, fieldBox.h);
    const kOf = (band) => {
      const ww = fieldBox.w < 760 ? Math.max(fieldBox.w, Math.min(L.W * 0.85, (L.W * h) / (L.H + band))) : fieldBox.w;
      return Math.min(ww / L.W, h / (L.H + band)) || 1;
    };
    let band = base;
    for (let i = 0; i < 3; i++) band = Math.max(base, STRIP_PX / kOf(band));
    return Math.ceil(band);
  }, [look, fieldBox.w, fieldBox.h, L.W, L.H]);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // world units visible beyond the layout on each side (svg "meet")
  const pad = useMemo(() => {
    const k = Math.min(box.w / L.W, box.h / (L.H + sky)) || 1;
    return { x: Math.max(0, (box.w / k - L.W) / 2), y: Math.max(0, (box.h / k - L.H - sky) / 2) };
  }, [box.w, box.h, L.W, L.H, sky]);
  // world → wrap pixels (for cards placed on the plant)
  const view = useMemo(() => {
    const k = Math.min(box.w / L.W, box.h / (L.H + sky)) || 1;
    return { k, ox: (box.w - L.W * k) / 2, oy: (box.h - (L.H + sky) * k) / 2 + sky * k };
  }, [box.w, box.h, L.W, L.H, sky]);
  const toWorld = useCallback((cx, cy) => {
    const el = svg.current;
    const pt = el.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const p = pt.matrixTransform(el.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }, []);

  // SMIL traffic follows the world clock too
  useEffect(() => {
    const el = svg.current;
    if (!el?.pauseAnimations) return;
    if (rt.paused) el.pauseAnimations();
    else el.unpauseAnimations();
  }, [rt.paused]);

  // ── particles: one canvas, fixed spacing, speed = velocity, grit = impurity
  const live = useRef({ s, routes, L, box });
  live.current = { s, routes, L, box, pipeColor, paused: rt.paused, look, kindOf, sky };
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    const phase = {};
    const draw = (now) => {
      const { s: st, routes: R, L: lay, box: bx, pipeColor: pc, paused, look: lk, kindOf: kd, sky: skyH = 0 } = live.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(bx.w * dpr) || cv.height !== Math.round(bx.h * dpr)) {
        cv.width = Math.round(bx.w * dpr);
        cv.height = Math.round(bx.h * dpr);
      }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, bx.w, bx.h);
      const k = Math.min(bx.w / lay.W, bx.h / (lay.H + skyH));
      const ox = (bx.w - lay.W * k) / 2;
      const oy = (bx.h - (lay.H + skyH) * k) / 2 + skyH * k;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const p of Object.values(st.pipes)) {
        const r = R[p.id];
        if (!r || p.state === 'building') continue;
        const fill = Math.min(1, (p.util ?? 0) * 1.6);
        if (fill < 0.04) continue;
        const color = pc(p);
        const slot = Math.max(0, FLOW_SLOTS.indexOf(color));
        const speed = 38 * (p.vel ?? 1) * (p.state === 'overheated' ? 0.5 : 1);
        const share = p.bypass ? 1 - p.bypassShare : 1;
        const paths = [[r, share]];
        if (p.bypass && R[`${p.id}:bypass`]) paths.push([R[`${p.id}:bypass`], p.bypassShare]);
        if (lk === 'schematic') {
          // square-wave logic pulses; the phase runs on so each pulse keeps its bit
          phase[p.id] = ((phase[p.id] ?? 0) + (paused || reduce ? 0 : speed * dt)) % 1e6;
          const kind = kd(st, p);
          for (const [route, frac] of paths) if (frac > 0) drawPulses(ctx, route, p, { color, kind, k, ox, oy, phase: phase[p.id], frac, reduce, now, salt: p.id.length * 97 + p.id.charCodeAt(p.id.length - 1) });
          continue;
        }
        phase[p.id] = ((phase[p.id] ?? 0) + (paused || reduce ? 0 : speed * dt)) % 26;
        for (const [route, frac] of paths) {
          if (frac <= 0) continue;
          const n = Math.floor(route.len / 26);
          for (let i = 0; i < n; i++) {
            const h = ((i * 2654435761) % 1000) / 1000;
            if (h > fill * frac + 0.02) continue;
            const d = i * 26 + phase[p.id];
            const q = pointAt(route, d);
            const x = ox + q.x * k;
            const y = oy + q.y * k;
            const grit = ((i * 40503 + p.id.length * 97) % 1000) / 1000 < 1 - (p.pur ?? 0.8);
            if (lk === 'board') {
              signal(ctx, route, d, x, y, ox, oy, k, color, grit, p, reduce, now, i);
              continue;
            }
            if (grit) {
              const j = reduce ? 0 : Math.sin(now / 90 + i) * 1.2 * k;
              ctx.fillStyle = 'rgba(150,145,135,0.85)';
              ctx.save();
              ctx.translate(x + j, y - j);
              ctx.rotate(i);
              ctx.fillRect(-2 * k, -2 * k, 4 * k, 3.4 * k);
              ctx.restore();
            } else {
              ctx.fillStyle = color;
              ctx.globalAlpha = 0.95;
              shape(ctx, FLOW_GLYPH[slot], x, y, 2.9 * k);
              if (p.oc > 0) {
                ctx.globalAlpha = 0.3;
                const back = pointAt(route, d - 9 * p.oc);
                ctx.strokeStyle = color;
                ctx.lineWidth = 2 * k;
                ctx.beginPath();
                ctx.moveTo(ox + back.x * k, oy + back.y * k);
                ctx.lineTo(x, y);
                ctx.stroke();
              }
              ctx.globalAlpha = 1;
            }
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ── interaction state ─────────────────────────────────────────────────
  const [sel, setSel] = useState(null); // {kind:'node'|'pipe', id}
  const [hover, setHover] = useState(null);
  const [cable, setCable] = useState(null); // {from, to:{x,y}, target, ok, why}
  const [slash, setSlash] = useState(null); // {a, b, hits:[{pipe, at, shock}]}
  const [rev, setRev] = useState(null); // {target:{pipe|node}, start, prog, screen}
  const [token, setToken] = useState(null); // {spec, screen, pipe}
  const tokenRef = useRef(null);
  tokenRef.current = token;
  const [ghostAction, setGhostAction] = useState(null);
  const [crisisHover, setCrisisHover] = useState(null);
  const [floats, setFloats] = useState([]); // juice: +/- numbers and ripples where an order lands
  hands.current = !!(cable || slash || rev || token);
  const holdTimer = useRef(0);
  const down = useRef(null);
  const fid = useRef(0);

  const where = (a, st) => {
    const mid = (id) => (routes[id] ? pointAt(routes[id], routes[id].len / 2) : null);
    if (a.type === 'connect') return L.pos[a.to] ?? L.pos[a.from];
    if (a.pipe) return mid(a.pipe);
    if (a.node) return L.pos[a.node];
    if (a.type === 'build' && a.onPipe) return mid(a.onPipe);
    if (a.type === 'crisis') return L.pos[st.crisis?.focus] ?? null;
    return null;
  };
  const verbText = (a) => {
    if (a.type === 'connect') return '+ pipa';
    if (a.type === 'overclock') return a.level ? `×${a.level}` : 'normal';
    if (a.type === 'bend') return `≈ ${Math.round(a.share * 100)}%`;
    if (a.type === 'valve') return `katup ${Math.round(a.weight * 100)}%`;
    if (a.type === 'disconnect') return 'putus';
    return null;
  };
  // when the player last gave an order (the Saran waits for 5 idle steps)
  const lastAct = useRef({ t: 0 });
  /** Every order lands somewhere on the plant: ripple + floating cost/verb there. */
  const act = useCallback(
    (a) => {
      const before = rt.state;
      const at = where(a, before);
      const next = rt.act(a);
      if (next) lastAct.current = { t: next.t };
      if (!at || !next) return next;
      const cost = before.budget - next.budget;
      const items = [];
      const id = ++fid.current;
      items.push({ id: `r${id}`, kind: 'ripple', x: at.x, y: at.y });
      const v = verbText(a);
      if (v) items.push({ id: `v${id}`, kind: 'text', x: at.x, y: at.y - 18, text: v, tone: 'info' });
      if (cost > 0.5) items.push({ id: `c${id}`, kind: 'text', x: at.x + 18, y: at.y - 2, text: `−${Math.round(cost)} ${vocab.budgetUnit ?? ''}`.trim(), tone: 'bad' });
      setFloats((f) => [...f.slice(-10), ...items]);
      setTimeout(() => setFloats((f) => f.filter((q) => !items.some((x) => x.id === q.id))), 1700);
      return next;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rt, routes, L, vocab]
  );

  const actRef = useRef(act);
  actRef.current = act;

  const nearestNode = (w, filter) => {
    let best = null;
    for (const n of Object.values(s.nodes)) {
      const p = L.pos[n.id];
      if (!p || (filter && !filter(n))) continue;
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (d < 64 && (!best || d < best.d)) best = { id: n.id, d };
    }
    return best;
  };
  const nearestPipe = (w, max = 16) => {
    let best = null;
    for (const p of Object.values(s.pipes)) {
      const r = routes[p.id];
      if (!r) continue;
      const d = distToRoute(r, w);
      if (d < max && (!best || d < best.d)) best = { id: p.id, d };
    }
    return best;
  };

  const startHold = (e, target) => {
    e.stopPropagation();
    try {
      svg.current?.setPointerCapture?.(e.pointerId);
    } catch {
      /* best-effort */
    }
    down.current = { x: e.clientX, y: e.clientY, target, at: performance.now() };
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      const box2 = wrap.current.getBoundingClientRect();
      setRev({ target, start: performance.now(), prog: 0, screen: { x: e.clientX - box2.left, y: e.clientY - box2.top } });
      sfx.charge();
      haptic(6);
    }, 260);
  };

  // rev animation
  useEffect(() => {
    if (!rev) return undefined;
    let raf = 0;
    const step = () => {
      setRev((r) => (r ? { ...r, prog: Math.min(1, (performance.now() - r.start) / REV_MS) } : r));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [rev?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  const revLevel = rev ? Math.min(3, Math.floor(rev.prog * 3 + 0.0001)) : 0;
  const revSweet = rev ? (rev.prog * 3) % 1 > 0.78 && rev.prog < 1 : false;
  useEffect(() => {
    if (!rev) return;
    setGhostAction({ type: 'overclock', ...(rev.target.pipe ? { pipe: rev.target.pipe } : { node: rev.target.node }), level: Math.max(1, Math.round(rev.prog * 3)) });
  }, [rev?.prog > 0.34, rev?.prog > 0.67, !!rev]); // eslint-disable-line react-hooks/exhaustive-deps

  const onPortDown = (id) => (e) => {
    e.stopPropagation();
    try {
      svg.current?.setPointerCapture?.(e.pointerId);
    } catch {
      /* best-effort */
    }
    setCable({ from: id, to: toWorld(e.clientX, e.clientY) });
    sfx.lift();
  };

  const onBgDown = (e) => {
    down.current = { x: e.clientX, y: e.clientY, bg: true };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* best-effort */
    }
    setSlash({ a: toWorld(e.clientX, e.clientY), b: null, hits: [] });
  };

  const onMove = (e) => {
    const w = toWorld(e.clientX, e.clientY);
    if (cable) {
      const nn = nearestNode(w, (n) => n.id !== cable.from && n.role !== 'source');
      const ok = nn ? canConnect(s, cable.from, nn.id) : null;
      if (nn?.id !== cable.target && nn) sfx.tick();
      setCable({ ...cable, to: w, target: nn?.id ?? null, ok: ok?.ok, why: ok?.why });
      return;
    }
    if (down.current && !down.current.bg && !rev) {
      if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 8) {
        clearTimeout(holdTimer.current);
        down.current = null;
      }
      return;
    }
    if (slash) {
      const moved = Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 10;
      if (!moved) return;
      const hits = [];
      for (const p of Object.values(s.pipes)) {
        const r = routes[p.id];
        const at = r && crosses(r, slash.a, w);
        if (at) hits.push({ pipe: p.id, at, shock: shockOf(s, p.id) });
      }
      if (hits.length !== slash.hits.length) sfx.tick();
      setSlash({ ...slash, b: w, hits });
    }
  };

  const onUp = () => {
    clearTimeout(holdTimer.current);
    if (cable) {
      const c = cable;
      setCable(null);
      if (c.target && c.ok) {
        act({ type: 'connect', from: c.from, to: c.target });
        sfx.commit();
        haptic([10, 30, 12]);
      } else sfx.down();
      return;
    }
    if (rev) {
      const r = rev;
      setRev(null);
      setGhostAction(null);
      const lvl = Math.min(3, Math.round(r.prog * 3));
      const clean = (r.prog * 3) % 1 > 0.78;
      act({ type: 'overclock', ...(r.target.pipe ? { pipe: r.target.pipe } : { node: r.target.node }), level: lvl, clean: clean && lvl > 0 });
      haptic(lvl ? [12, 20, 12] : 6);
      return;
    }
    if (down.current && !down.current.bg) {
      const t = down.current.target;
      down.current = null;
      setSel(t.pipe ? { kind: 'pipe', id: t.pipe } : { kind: 'node', id: t.node });
      sfx.tick();
      return;
    }
    if (slash) {
      const sl = slash;
      setSlash(null);
      down.current = null;
      if (!sl.b) {
        setSel(null);
        return;
      }
      if (sl.hits.length) {
        act({ type: 'disconnect', pipe: sl.hits[0].pipe });
        sfx.spark();
        haptic([20, 40, 20]);
      }
    }
  };

  // build cards dragged from the toolbox (window listeners: they start outside the svg)
  useEffect(() => {
    if (!token) return undefined;
    const mv = (e) => {
      const w = toWorld(e.clientX, e.clientY);
      const np = nearestPipe(w, 24);
      const b = wrap.current.getBoundingClientRect();
      setToken((t) => (t ? { ...t, screen: { x: e.clientX - b.left, y: e.clientY - b.top }, pipe: np?.id ?? null } : t));
    };
    const up = () => {
      const t = tokenRef.current;
      setToken(null);
      setGhostAction(null);
      if (t?.pipe) {
        actRef.current({ type: 'build', kind: t.spec.kind, onPipe: t.pipe });
        sfx.drop();
        haptic([8, 30, 8]);
      } else if (t) sfx.down();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
  }, [!!token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (token?.pipe) setGhostAction({ type: 'build', kind: token.spec.kind, onPipe: token.pipe });
    else if (token) setGhostAction(null);
  }, [token?.pipe]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setSel(null);
        setCable(null);
        setSlash(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── forecast: the horizon to the end, and the ghost of a pending order ──
  const remaining = Math.max(0, s.duration - s.t);
  const sample = (states) => {
    const out = [];
    states.forEach((st, i) => {
      if (i % 2 === 1 || i === states.length - 1) out.push(seriesOf(st));
    });
    return out;
  };
  const future = useMemo(() => {
    return [seriesOf(s), ...sample(rt.project(remaining))];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, topoKey]);
  const ghostMutate = crisisHover ? (st) => applyPipe(st, { type: 'crisis', option: crisisHover }) : ghostAction ? (st) => applyPipe(st, ghostAction) : null;
  const ghostRun = useMemo(() => {
    if (!ghostMutate) return null;
    try {
      const states = rt.project(remaining, ghostMutate);
      return states.length ? states : null;
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(ghostAction), crisisHover, s.t, topoKey]);
  const ghostSeries = ghostRun ? [seriesOf(s), ...sample(ghostRun)] : null;
  const ghostAt = ghostRun?.[Math.min(9, ghostRun.length - 1)];
  const ghostSat = useMemo(() => {
    if (!ghostAt) return null;
    const out = {};
    for (const n of Object.values(ghostAt.nodes)) if (n.role === 'sink') out[n.id] = { v: n.got.vel, p: n.got.pur || 0.4, sat: n.sat };
    out.__service = ghostAt.metrics.service;
    return out;
  }, [ghostAt]);

  const ticks = useMemo(() => horizonTicks(pack.clock, s.duration), [pack.clock, s.duration]);
  const marks = s.script
    // only what the world model made public: marked entries (outages once announced) and crises once they hit
    .filter((e) => (e.kind === 'crisis' ? e.done : e.mark && (e.kind !== 'outage' || e.announced || e.done)))
    .map((e) => ({ t: e.t, icon: MARK_ICON[e.kind] ?? TrendingUp, text: e.mark ?? (e.kind === 'crisis' ? (e.kicker ?? MARK_TEXT.crisis).toLowerCase() : MARK_TEXT[e.kind] ?? e.kind), tone: e.kind === 'crisis' || e.kind === 'outage' ? 'bad' : e.tone === 'good' ? 'good' : 'info', span: e.kind === 'outage' ? e.duration : undefined }));
  const endLabel = clockLabel(pack.clock, s.duration);
  const firstGap = (pts) => pts.find((p) => p.t >= s.t && p.b < p.a * 0.985);
  const fg = firstGap(future);
  const gg = ghostSeries ? firstGap(ghostSeries) : null;
  const status = fg == null ? `cukup sampai ${endLabel}` : fg.t <= s.t + 1 ? 'kurang sekarang' : `celah mulai ${clockLabel(pack.clock, fg.t)}`;
  const ghostStatus = `${crisisHover ? 'Jika perintah ini' : 'Jika dilakukan'}: ${gg == null ? 'celah tertutup' : gg.t <= s.t + 1 ? 'masih kurang' : `celah mulai ${clockLabel(pack.clock, gg.t)}`}`;

  // ── life layer (revisi 6) ────────────────────────────────────────────
  const svcNow = s.metrics.service || 0;
  const svcTarget = pack.objectives?.find((o) => o.kind === 'service')?.value ?? 0.8;
  // nudge: no order for 5 steps while a gap is open or coming → the best real
  // order, tried on a copy of the world
  if (s.t < lastAct.current.t) lastAct.current = { t: 0 }; // replay
  const [nudgeMute, setNudgeMute] = useState(-99);
  const trouble = svcNow < svcTarget - 0.01 || (fg && fg.t - s.t <= 10);
  const gesturing = !!(cable || token || rev || sel);
  const idleOk = rt.started && !rt.interrupt && !s.ended && s.t - lastAct.current.t >= 5 && s.t - nudgeMute > 15 && !!trouble;
  // searched off the render path (an idle callback), at most every 5 steps;
  // after a miss it waits until the topology, budget or an order changes, or 15 steps
  const nudgeKey = idleOk && !gesturing ? `${Math.floor(s.t / 5)}|${topoKey}` : null;
  const [nudgeRaw, setNudgeRaw] = useState(null);
  const nudgeMiss = useRef(null);
  useEffect(() => {
    if (!idleOk) setNudgeRaw(null);
  }, [idleOk]);
  useEffect(() => {
    if (nudgeKey == null) return undefined;
    const m = nudgeMiss.current;
    const st0 = rt.state;
    if (m && m.topo === topoKey && m.budget === Math.round(st0.budget) && m.act === lastAct.current.t && st0.t < m.until) return undefined;
    let gone = false;
    const run = () => {
      if (gone) return;
      const st = rt.state;
      const r = suggestOf(st, pack, rt.project);
      if (gone) return;
      nudgeMiss.current = r ? null : { topo: topoKey, budget: Math.round(st.budget), act: lastAct.current.t, until: st.t + 15 };
      setNudgeRaw(r);
    };
    const ric = typeof window !== 'undefined' && window.requestIdleCallback;
    const id = ric ? ric(run, { timeout: 500 }) : setTimeout(run, 30);
    return () => {
      gone = true;
      if (ric) window.cancelIdleCallback(id);
      else clearTimeout(id);
    };
  }, [nudgeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // shown while idle; while the player performs the gesture it teaches, the
  // ghost (the target pipe or sink) stays and only the card steps aside
  const nudge = idleOk && nudgeRaw ? nudgeRaw : null;
  const nudgeCardOn = !!nudge && !gesturing;

  // crews: sent to whatever the engine says is being built, overheated or down
  const crewMap = useRef({});
  const crews = useMemo(() => updateCrews(crewMap.current, jobsOf(s), performance.now()), [s]);

  // build moments: read from the change between two engine states
  const prevS = useRef(null);
  const tally = useRef({ dark: {}, ever: new Set(), best: 0 });
  const [bursts, setBursts] = useState([]);
  const [stripPop, setStripPop] = useState(0);
  useEffect(() => {
    const prev = prevS.current;
    prevS.current = s;
    if (!prev || prev === s) return;
    if (s.t < prev.t) {
      tally.current = { dark: {}, ever: new Set(), best: 0 };
      return;
    }
    const m = tally.current;
    const add = [];
    const nid = () => `bu${++fid.current}`;
    const center = (n) => {
      const at = L.pos[n.id];
      if (!at) return null;
      const f = FOOT[skinOf(n)] ?? [-40, -40, 40, 30];
      return { x: at.x + (f[0] + f[2]) / 2, y: at.y + (f[1] + f[3]) / 2, rx: (f[2] - f[0]) / 2 + 12, ry: (f[3] - f[1]) / 2 + 10, by: (f[1] - f[3]) / 2 - 20 };
    };
    const sinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
    const lockedOf = (st, n) => !!n && n.inBox && (n.streak ?? 0) >= LOCK;
    for (const n of Object.values(s.nodes)) {
      const o = prev.nodes[n.id];
      const c = center(n);
      if (!c) continue;
      const color = flowColor(pack, n.role === 'sink' ? n.need?.flow ?? emits(s, n.id) : emits(s, n.id));
      if (n.role === 'sink' && n.state !== 'pending') {
        const frac = (n.got?.vol ?? 0) / Math.max(0.001, n.need?.rate ?? 1);
        if (frac < 0.4 && s.t > 3) m.dark[n.id] = true;
        if (lockedOf(s, n) && !lockedOf(prev, o)) {
          m.ever.add(n.id);
          add.push({ id: nid(), kind: 'lock', ...c, cx: 0, cy: 0, color });
          haptic([10, 40, 10, 40, 16]);
        } else if (m.dark[n.id] && frac >= 0.85) {
          m.dark[n.id] = false;
          add.push({ id: nid(), kind: 'lit', ...c, cx: 0, cy: 0, color });
          sfx.up();
          haptic([8, 24, 8]);
        }
      }
      if (!o) continue;
      if (o.state === 'calibrating' && n.state === 'active') add.push({ id: nid(), kind: 'online', ...c, color });
      else if (o.state === 'pending' && n.state === 'active') add.push({ id: nid(), kind: 'approved', ...c, color });
      else if ((o.state === 'offline' || o.state === 'overheated') && n.state === 'active') add.push({ id: nid(), kind: 'fixed', ...c, color });
    }
    for (const p of Object.values(s.pipes)) {
      const o = prev.pipes[p.id];
      if (o && o.state === 'building' && p.state !== 'building') add.push({ id: nid(), kind: 'sweep', pipe: p.id, color: flowColor(pack, emits(s, p.from)) });
    }
    const lockedNow = sinks.filter((n) => lockedOf(s, n)).length;
    const lockedPrev = sinks.filter((n) => lockedOf(prev, prev.nodes[n.id])).length;
    if (lockedNow > lockedPrev) setStripPop((x) => x + 1);
    m.best = Math.max(m.best, lockedNow);
    if (sinks.length >= 2 && lockedNow === sinks.length && lockedPrev < sinks.length) {
      // every destination locked at once: fireworks over the whole far column
      sinks.forEach((n, i) => {
        const c = center(n);
        if (c) add.push({ id: nid(), kind: 'firework', x: c.x, y: c.y + c.by - 20, delay: i * 0.22, color: flowColor(pack, n.need?.flow ?? emits(s, n.id)) });
      });
      const sid = ++logId.current;
      setStamp({ id: sid, tier: 'SEMUA TERKUNCI', tone: 'good', message: `${sinks.length} dari ${sinks.length} tujuan di dalam targetnya.` });
      setTimeout(() => setStamp((cur) => (cur?.id === sid ? null : cur)), 2600);
      sfx.stamp();
    }
    if (!add.length) return;
    setBursts((b) => [...b.slice(-14), ...add]);
    const ids = new Set(add.map((x) => x.id));
    setTimeout(() => setBursts((b) => b.filter((x) => !ids.has(x.id))), 2600);
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps

  const scroller = useRef(null);
  const [scrollX, setScrollX] = useState(0);
  const scrollRaf = useRef(0);
  const onScroll = () => {
    if (scrollRaf.current) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = 0;
      setScrollX(scroller.current?.scrollLeft ?? 0);
    });
  };
  useEffect(() => () => cancelAnimationFrame(scrollRaf.current), []);
  const cardAt = useMemo(() => {
    if (!nudge) return null;
    const pts = nudgeAnchors(nudge, L, routes);
    if (!pts.length) return null;
    const CW = 240;
    const CH = 68;
    const GAP = 18;
    const vw = Math.min(box.w, scroller.current?.clientWidth || box.w);
    const lo = scrollX + CW / 2 + 6;
    const hi = Math.max(lo, scrollX + vw - CW / 2 - 6);
    // below the top band (the sink strip) and, while one is up, below the notice
    const narrow = typeof window !== 'undefined' && window.innerWidth < 1024;
    const noticeBottom = rt.notice ? (narrow ? 48 : 12) + (fieldBox.w < 640 ? 88 : 52) : 0;
    const top0 = Math.max(sky * view.k + 6, noticeBottom);
    const rects = Object.values(s.nodes)
      .map((n) => {
        const at = L.pos[n.id];
        if (!at) return null;
        const f = FOOT[skinOf(n)] ?? [-40, -40, 40, 30];
        // the machine, its bubbles and its plate (name, stat, meter)
        return { x0: view.ox + (at.x + f[0] - 8) * view.k, x1: view.ox + (at.x + Math.max(f[2], 60) + 8) * view.k, y0: view.oy + (at.y + f[1] - 28) * view.k, y1: view.oy + (at.y + f[3] + 54) * view.k };
      })
      .filter(Boolean);
    const cover = (r) => rects.reduce((a, q) => a + Math.max(0, Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0)) * Math.max(0, Math.min(r.y1, q.y1) - Math.max(r.y0, q.y0)), 0);
    let best = null;
    pts.forEach((p, i) => {
      const x = Math.max(lo, Math.min(hi, view.ox + p.x * view.k));
      const y = view.oy + p.y * view.k;
      for (const below of [false, true]) {
        const top = below ? y + GAP : y - GAP - CH;
        if (top < top0 || top + CH > box.h - 6) continue;
        const cost = cover({ x0: x - CW / 2, x1: x + CW / 2, y0: top, y1: top + CH }) + i * 60 + (below ? 90 : 0) + Math.abs(x - (view.ox + p.x * view.k)) * 4;
        if (!best || cost < best.cost) best = { x, y, below, cost };
      }
    });
    return best;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nudge, L, routes, topoKey, scrollX, view, box.w, box.h, sky, !!rt.notice, fieldBox.w]);
  const returnScrollRef = useRef(0);
  const pickSink = (id) => {
    setSel({ kind: 'node', id });
    sfx.tick();
    const el = scroller.current;
    const at = L.pos[id];
    if (el && at && el.scrollWidth > el.clientWidth + 4) {
      const target = Math.max(0, view.ox + at.x * view.k - el.clientWidth / 2 + 40);
      if (Math.abs(target - el.scrollLeft) > 40) returnScrollRef.current = el.scrollLeft;
      el.scrollTo({ left: target, behavior: 'smooth' });
    }
  };
  const jumpToSinks = () => {
    const activeSinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
    if (!activeSinks.length) return;
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth + 4) {
      returnScrollRef.current = el.scrollLeft;
      el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
      sfx.tick();
    }
  };
  const returnToCircuit = () => {
    const el = scroller.current;
    if (el) el.scrollTo({ left: returnScrollRef.current ?? 0, behavior: 'smooth' });
    setSel(null);
    sfx.tick();
  };
  const activeSinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
  const viewClientW = scroller.current?.clientWidth || fieldBox.w;
  const isHScrollable = (scroller.current?.scrollWidth || 0) > viewClientW + 12;
  const offscreenRightSinks = isHScrollable
    ? activeSinks.filter((n) => {
        const at = L.pos[n.id];
        return at && view.ox + at.x * view.k > scrollX + viewClientW - 24;
      }).length
    : 0;
  const scrolledRight = isHScrollable && scrollX > 80;

  // phone needle: scaled to the room the clock leaves
  const gaugeSlot = useRef(null);
  const [gScale, setGScale] = useState(0.7);
  useEffect(() => {
    const el = gaugeSlot.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setGScale(Math.max(0.4, Math.min(0.7, e.contentRect.width / 200))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── the needle ──────────────────────────────────────────────────────
  const svc = s.metrics.service || 0;
  const target = pack.objectives?.find((o) => o.kind === 'service')?.value ?? 0.8;
  const gauge = useMemo(() => {
    const g = pack.gauge;
    const now = seriesOf(s);
    const sub = (
      <>
        <span>pasokan {fmtU(now.b, vocab)}</span>
        <Ratio a={now.b} b={now.a} />
        <span>
          butuh {fmtU(now.a, vocab)} {vocab.unit ?? ''}
        </span>
      </>
    );
    if (g) {
      const raw = s.metrics[g.from ?? 'service'] ?? 0;
      const v = (g.base ?? 0) + raw * (g.scale ?? 1);
      const lo = g.lo ?? 0;
      const hi = g.hi ?? 1;
      const P = (x) => (x - lo) / (hi - lo);
      const band = (g.bands ?? []).find(([a, b]) => v >= a && v < b);
      return {
        pos: P(v),
        value: v.toLocaleString('id-ID', { minimumFractionDigits: g.decimals ?? 0, maximumFractionDigits: g.decimals ?? 0 }),
        unit: g.unit,
        left: g.left ?? 'kurang',
        right: g.right ?? 'lebih',
        bands: (g.bands ?? []).map(([a, b, c]) => [clamp(P(a)), clamp(P(b)), c, 0.5]),
        color: band?.[2] ?? '#62ffb6',
        label: g.label,
        sub,
        supply: { have: now.b, need: now.a },
      };
    }
    const tone = svc >= target ? '#62ffb6' : svc >= 0.5 ? '#ffc24b' : '#ff5b1f';
    return {
      pos: svc,
      value: `${Math.round(svc * 100)}`,
      unit: '%',
      left: '0',
      right: '100',
      bands: [
        [0, 0.5, '#ff5b1f', 0.5],
        [0.5, target, '#ffc24b', 0.45],
        [target, 1, '#62ffb6', 0.45],
      ],
      color: tone,
      label: vocab.service ?? 'Layanan',
      sub,
      supply: { have: now.b, need: now.a },
    };
  }, [s, pack, vocab, svc, target]);

  // ── missions ────────────────────────────────────────────────────────
  const objectives = objectivesOf(pack, s);
  const vitalSink = Object.values(s.nodes).find((n) => n.role === 'sink' && n.vital);
  const missions = [
    ...objectives.map((o) => {
      if (o.kind === 'service') return { id: o.id, label: o.label, ok: o.done, value: s.hist.length ? `${Math.round((o.value ?? svc) * 100)}%` : '—' };
      if (o.kind === 'vital') return { id: o.id, label: o.label, ok: !o.failed && (vitalSink?.sat ?? 1) > 0.6, failed: o.failed, value: vitalSink ? `${Math.round((vitalSink.sat ?? 0) * 100)}%` : null };
      if (o.kind === 'budget') return { id: o.id, label: o.label, ok: s.budget >= (o.value ?? 0), failed: s.budget < (o.value ?? 0), value: `${Math.round(s.budget)} ${vocab.budgetUnit ?? ''}`.trim() };
      return { id: o.id, label: o.label, ok: o.done, failed: o.failed };
    }),
  ];

  // ── toolbox ─────────────────────────────────────────────────────────
  const tools = [
    ...(pack.build ?? []).map((b) => {
      const afford = s.budget >= b.cost;
      return { id: `b-${b.kind}`, spec: b, icon: glyph(b.glyph), title: b.name, sub: afford ? `seret ke pipa · ${b.cost} ${vocab.budgetUnit ?? ''}` : 'anggaran kurang', kind: 'drag', disabled: !afford, hot: nudge?.verb === 'build' && nudge.spec?.kind === b.kind };
    }),
    ...s.requests.map((r) => ({
      id: `r-${r.id}`,
      req: r,
      icon: glyph(r.glyph),
      title: r.name,
      sub: r.status === 'available' ? `ketuk untuk ajukan · ${Math.round((r.odds ?? 0.6) * 100)}%` : r.status === 'pending' ? `menunggu jawaban · ${Math.max(0, (r.until ?? s.t) - s.t)}` : r.status === 'approved' ? 'disetujui, tinggal disambung' : 'ditolak',
      kind: 'tap',
      disabled: r.status !== 'available',
      accent: r.status === 'approved' ? '#2f8f5f' : undefined,
    })),
    { id: 'hint', kind: 'hint', icon: Cable, title: 'Tarik kabel dari kopling', sub: 'tahan = dorong · sayat = putus' },
  ];

  const summary = s.ended ? summarizePipe(s) : null;
  const selNode = sel?.kind === 'node' ? s.nodes[sel.id] : null;
  const selPipe = sel?.kind === 'pipe' ? s.pipes[sel.id] : null;
  const related = useMemo(() => {
    if (!sel) return null;
    const set = new Set();
    if (selNode) {
      set.add(selNode.id);
      Object.values(s.pipes).forEach((p) => {
        if (p.from === selNode.id || p.to === selNode.id) {
          set.add(p.id);
          set.add(p.from);
          set.add(p.to);
        }
      });
    }
    if (selPipe) [selPipe.id, selPipe.from, selPipe.to].forEach((x) => set.add(x));
    return set;
  }, [sel, s.pipes, selNode, selPipe]);

  const cutIds = new Set(slash?.hits?.slice(0, 1).map((h) => h.pipe) ?? []);
  const fromPos = cable && L.pos[cable.from];
  const crisis = rt.interrupt;
  const focus = crisis?.focus && L.pos[crisis.focus];
  const coachTips = pack.coach?.slice(0, 2) ?? [
    { k: 'Yang kamu lihat', v: `Bangunan menyala kalau alirannya cukup. Arsir merah di grafik bawah adalah kekurangan yang akan datang sampai ${endLabel}.` },
    { k: 'Yang kamu lakukan', v: 'Tarik garis dari titik di kanan sebuah mesin untuk menyambung. Seret kartu alat ke pipa untuk memasangnya.' },
  ];
  const coachWide = fieldBox.h > 0 && fieldBox.h < 420;
  const wide = useMedia('(min-width: 1024px)');
  // screen px per map unit: labels grow in map units so they never drop under 12 px on screen
  const minW = fieldBox.w < 760 ? Math.min(L.W * 0.85, (L.W * fieldBox.h) / (L.H + sky)) : 0;
  const mapK = fieldBox.h ? Math.round(Math.min(Math.max(fieldBox.w, minW) / L.W, fieldBox.h / (L.H + sky)) * 100) / 100 : 1;
  const coachEl = (
    <Coach key="coach" dispatch={pack.brief} line={pack.mission} tips={coachTips} note="Ketuk mesin atau pipa untuk pengaturan lain. Waktu berhenti sendiri saat ada keputusan besar." onStart={rt.start} startLabel="Mulai operasi" />
  );
  const toolbox = (
    <Toolbox
      items={tools}
      onDragStart={(e, item) => {
        e.preventDefault();
        const bx = wrap.current.getBoundingClientRect();
        setToken({ spec: item.spec, screen: { x: e.clientX - bx.left, y: e.clientY - bx.top }, pipe: null });
        sfx.lift();
      }}
      onTap={(item) => {
        rt.act({ type: 'request', id: item.req.id });
        lastAct.current = { t: rt.state.t };
        sfx.commit();
      }}
    />
  );
  const good = summary && summary.serviceAvg >= target && !s.flags.vitalStarved;
  const bad = summary && (summary.serviceAvg < 0.5 || (s.flags.vitalStarved && summary.serviceAvg < target));
  const verdicts = pack.verdicts ?? {};

  return (
    <div className="mod-root th-warm relative h-full w-full flex min-h-0" style={{ background: 'var(--xp-bg, #0d0d0c)' }}>
      {/* a short field (small laptop screens) cannot hold the briefing card: it then covers the whole module */}
      <AnimatePresence>{!rt.started && coachWide && coachEl}</AnimatePresence>
      {wide && (
        <aside className="flex-none w-[244px] flex flex-col gap-3 min-h-0 pl-3 pr-1 pt-3 pb-3 overflow-y-auto xp-noscroll">
          <div className="grid gap-2">
            <p className="xp-serif text-[17px] leading-snug">{pack.mission ?? pack.title}</p>
            <SunClock cfg={pack.clock} t={s.t} duration={s.duration} night={night} paused={rt.paused} started={rt.started} speed={rt.speed} onToggle={rt.togglePause} onSpeed={rt.setSpeed} />
          </div>
          <Gauge pos={gauge.pos} value={gauge.value} unit={gauge.unit} left={gauge.left} right={gauge.right} bands={gauge.bands} color={gauge.color} label={gauge.label} />
          <dl className="grid grid-cols-2 gap-x-3 text-[13px] -mt-1" style={{ color: 'var(--xp-ink-2)' }}>
            {[
              ['Pasokan', gauge.supply.have],
              ['Kebutuhan', gauge.supply.need],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="text-[15px] font-semibold tabular-nums" style={{ color: k === 'Pasokan' && gauge.supply.have < gauge.supply.need * 0.99 ? '#ff8a5c' : 'var(--xp-ink)' }}>
                  {fmtU(v, vocab)} <small className="text-[12px] font-normal">{vocab.unit ?? ''}</small>
                </dd>
              </div>
            ))}
          </dl>
          <Missions items={missions} side />
          <div className="mt-auto pl-tools">{toolbox}</div>
        </aside>
      )}
      <div className="flex-1 min-w-0 flex flex-col min-h-0 gap-2 px-2 sm:px-3 pt-2 overflow-y-auto overflow-x-hidden xp-noscroll">
        {/* ── instruments ── (phone: clock and a smaller needle side by side, the world starts higher) */}
        <div className="flex-none sm:hidden">
          <LiveTitle title={pack.mission ?? pack.title} kicker={pack.kicker} />
          <div className="mt-1 flex items-center gap-2">
            <div className="flex-none">
              <SunClock cfg={pack.clock} t={s.t} duration={s.duration} night={night} paused={rt.paused} started={rt.started} speed={rt.speed} onToggle={rt.togglePause} onSpeed={rt.setSpeed} />
            </div>
            <div ref={gaugeSlot} className="relative flex-1 min-w-0 max-w-[140px] ml-auto overflow-hidden" style={{ height: Math.round(123 * gScale) }}>
              <div className="absolute right-0 top-0" style={{ width: 200, transform: `scale(${gScale})`, transformOrigin: 'top right' }}>
                <Gauge pos={gauge.pos} value={gauge.value} unit={gauge.unit} left={gauge.left} right={gauge.right} bands={gauge.bands} color={gauge.color} label={gauge.label} />
              </div>
            </div>
          </div>
          {gauge.sub && (
            <div className="mt-0.5 flex items-center justify-end gap-1.5 xp-mono text-[12px] whitespace-nowrap overflow-hidden" style={{ color: 'var(--xp-ink-3)' }}>
              {gauge.sub}
            </div>
          )}
        </div>
        <div className="flex-none hidden sm:grid lg:hidden grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <div className="min-w-0">
            <div className="mb-1.5">
              <LiveTitle title={pack.mission ?? pack.title} kicker={pack.kicker} />
            </div>
            <SunClock cfg={pack.clock} t={s.t} duration={s.duration} night={night} paused={rt.paused} started={rt.started} speed={rt.speed} onToggle={rt.togglePause} onSpeed={rt.setSpeed} />
          </div>
          <div className="flex justify-center">
            <Gauge pos={gauge.pos} value={gauge.value} unit={gauge.unit} left={gauge.left} right={gauge.right} bands={gauge.bands} color={gauge.color} sub={gauge.sub} label={gauge.label} />
          </div>
        </div>

        {/* ── the world ── */}
        <div ref={field} className={`relative flex-1 ${crisis || s.ended ? 'min-h-[660px] md:min-h-[230px]' : 'min-h-[380px] md:min-h-[230px]'} rounded-[18px] border overflow-hidden ${rt.paused ? 'mod-paused' : ''}`} style={{ borderColor: rt.paused && rt.started && !crisis ? 'rgba(255,194,75,0.45)' : crisis ? 'rgba(255,91,31,0.5)' : 'var(--xp-line-2, #2a2824)' }}>
          <div ref={scroller} onScroll={onScroll} className="absolute inset-0 overflow-x-auto overflow-y-hidden xp-noscroll">
            <div ref={wrap} className="relative h-full" style={{ minWidth: minW }}>
              <svg
                ref={svg}
                className="pl-map absolute inset-0 w-full h-full"
                style={{ '--pl-k': mapK }}
                viewBox={`0 ${-sky} ${L.W} ${L.H + sky}`}
                preserveAspectRatio="xMidYMid meet"
                onPointerDown={onBgDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                role="application"
                aria-label={`Pabrik ${pack.title}. Tarik dari kopling kanan sebuah mesin untuk menyambung.`}
              >
                <ClipDefs />
                <SkinDefs />
                {schem ? (
                  <SchematicGround W={L.W} H={L.H} layers={L.layers} night={night} pack={pack} padX={pad.x} padY={pad.y} />
                ) : (
                  <Ground W={L.W} H={L.H} layers={L.layers} motif={pack.motif} night={night} pack={pack} seed={pack.seed ?? 7} padX={pad.x} padY={pad.y} />
                )}
                {look === 'plant' && <Sky W={L.W} band={sky} padX={pad.x} padY={pad.y} night={Math.round(night * 50) / 50} hour={hourOf(pack.clock, s.t) == null ? null : Math.round(hourOf(pack.clock, s.t) * 10) / 10} service={Math.round(svcNow * 20) / 20} seed={pack.seed ?? 7} />}
                {/* pipes */}
                {Object.values(s.pipes).map((p) => {
                  const r = routes[p.id];
                  if (!r) return null;
                  const color = pipeColor(p);
                  const isSel = sel?.kind === 'pipe' && sel.id === p.id;
                  return (
                    <g key={p.id}>
                      <Run
                        r={r}
                        p={p}
                        color={color}
                        night={night}
                        motif={pack.motif}
                        selected={isSel}
                        hovered={hover === p.id}
                        drop={token?.pipe === p.id}
                        cut={cutIds.has(p.id)}
                        dim={related && !related.has(p.id)}
                        onDown={(e) => startHold(e, { pipe: p.id })}
                        onEnter={() => setHover(p.id)}
                        onLeave={() => setHover(null)}
                        {...(schem ? { kind: kindOf(s, p), timing: timingOf(s, p, pack) } : null)}
                      />
                      {p.bypass && routes[`${p.id}:bypass`] && <BypassLoop r={routes[`${p.id}:bypass`]} share={p.bypassShare} color={color} look={look} />}
                    </g>
                  );
                })}
                {net && <NetDots dots={net.dots.map((d) => ({ ...d, color: s.pipes[d.pid] ? pipeColor(s.pipes[d.pid]) : undefined }))} />}
                {/* elastic cable while connecting */}
                {cable && fromPos && (
                  <path
                    d={`M${fromPos.x + NODE_R + 6},${fromPos.y} Q${(fromPos.x + cable.to.x) / 2},${Math.max(fromPos.y, cable.to.y) + 50} ${cable.target && cable.ok ? `${L.pos[cable.target].x - NODE_R - 6},${L.pos[cable.target].y}` : `${cable.to.x},${cable.to.y}`}`}
                    stroke={cable.target ? (cable.ok ? '#f0c35a' : '#ff5b1f') : '#e8ecf0'}
                    strokeWidth="4"
                    strokeDasharray={cable.target && cable.ok ? undefined : '7 5'}
                    fill="none"
                    strokeLinecap="round"
                    pointerEvents="none"
                  />
                )}
                {/* machines and districts */}
                {Object.values(s.nodes).map((n) => {
                  const at = L.pos[n.id];
                  if (!at) return null;
                  const portGlow = cable && cable.target === n.id ? (cable.ok ? 'ok' : 'bad') : cable && n.id !== cable.from && canConnect(s, cable.from, n.id).ok ? 'ok-soft' : null;
                  const g = ghostSat?.[n.id];
                  const flowIn = n.converts ? flowColor(pack, n.converts.from) : flowColor(pack, emits(s, n.id) ?? n.need?.flow);
                  const flowOut = n.converts ? flowColor(pack, n.converts.to) : undefined;
                  return (
                    <NodeShape
                      key={n.id}
                      n={n}
                      at={at}
                      sig={signalsOf(s, n)}
                      night={night}
                      flow={flowIn}
                      flow2={flowOut}
                      vocab={vocab}
                      t={s.t}
                      selected={sel?.kind === 'node' && sel.id === n.id}
                      hovered={hover === n.id}
                      dim={related && !related.has(n.id)}
                      portGlow={portGlow === 'ok-soft' ? null : portGlow}
                      drop={portGlow === 'ok-soft'}
                      ghost={g && Math.abs((g.sat ?? 0) - (n.sat ?? 0)) > 0.02 ? `→ ${Math.round((g.sat ?? 0) * 100)}%` : null}
                      onDown={(e) => startHold(e, { node: n.id })}
                      onEnter={() => setHover(n.id)}
                      onLeave={() => setHover(null)}
                      onPortDown={onPortDown(n.id)}
                      look={look}
                      pins={net?.used[n.id]}
                    />
                  );
                })}
                {/* crews at work, the suggested gesture, build moments */}
                <Crews crews={crews} L={L} routes={routes} s={s} look={look} night={night} padX={pad.x} padY={pad.y} />
                <NudgeGhost nudge={nudge} L={L} routes={routes} />
                <Bursts items={bursts} routes={routes} />
                {/* bypass handles on intermediaries (≈) */}
                {Object.values(s.pipes).map((p) => {
                  const ok = canBend(s, p.id);
                  if (!ok.ok) return null;
                  const T = L.pos[p.to];
                  const show = hover === p.id || hover === p.to || (sel?.kind === 'pipe' && sel.id === p.id) || (sel?.kind === 'node' && sel.id === p.to) || p.bypassShare > 0;
                  if (!show || !T) return null;
                  const others = Object.values(s.pipes).filter((q) => q.to === p.to && canBend(s, q.id).ok);
                  const k = others.findIndex((q) => q.id === p.id);
                  return (
                    <BypassHandle
                      key={`bh${p.id}`}
                      at={{ x: T.x - NODE_R - 30 + k * 26 - ((others.length - 1) * 26) / 2, y: T.y - 26 }}
                      share={p.bypassShare}
                      color={pipeColor(p)}
                      onEnter={() => setGhostAction({ type: 'bend', pipe: p.id, share: next(p.bypassShare) })}
                      onLeave={() => setGhostAction(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        act({ type: 'bend', pipe: p.id, share: next(p.bypassShare) });
                        setGhostAction(null);
                      }}
                    />
                  );
                })}
                {/* juice: where orders land */}
                {floats.map((f) =>
                  f.kind === 'ripple' ? (
                    <g key={f.id} transform={`translate(${f.x} ${f.y})`} pointerEvents="none">
                      <circle r="22" fill="none" stroke="#ede8dd" strokeWidth="2" className="pl-ripple" />
                    </g>
                  ) : (
                    <g key={f.id} transform={`translate(${f.x} ${f.y})`} pointerEvents="none">
                      <text className="wm-rise mod-mono" textAnchor="middle" fontSize="14" fontWeight="600" fill={f.tone === 'bad' ? '#ff8a5c' : f.tone === 'good' ? '#62ffb6' : '#ede8dd'} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3.5 }}>
                        {f.text}
                      </text>
                    </g>
                  )
                )}
                {/* slash */}
                {slash?.b && (
                  <g pointerEvents="none">
                    <line x1={slash.a.x} y1={slash.a.y} x2={slash.b.x} y2={slash.b.y} stroke={slash.hits.length ? '#ff5b1f' : '#9aa3ad'} strokeWidth="2.5" strokeDasharray="5 4" />
                    {slash.hits.slice(0, 1).map((h) => (
                      <g key={h.pipe} transform={`translate(${h.at.x},${h.at.y})`}>
                        <circle r="12" fill="#ff5b1f" opacity="0.25" />
                        <path d="M-7,-7 L7,7 M7,-7 L-7,7" stroke="#ff5b1f" strokeWidth="2.6" />
                        <rect x="14" y="-24" width="160" height="22" rx="5" fill="#0d0d0c" stroke="#ff5b1f" strokeOpacity="0.6" />
                        <text x="22" y="-9" className="mod-mono" fontSize="12" fill={h.shock > 2 ? '#ff5b1f' : '#d3d8de'}>
                          {h.shock > 2 ? `guncangan · ${Math.round(h.shock)} tumpah` : 'lepas bersih'}
                        </text>
                      </g>
                    ))}
                  </g>
                )}
                {/* spotlight during a crisis */}
                {focus && (
                  <g pointerEvents="none">
                    <mask id="pl-spot">
                      <rect x={-2000} y={-2000} width={L.W + 4000} height={L.H + 4000} fill="white" />
                      <circle cx={focus.x + 20} cy={focus.y} r="110" fill="black" />
                    </mask>
                    <rect x={-2000} y={-2000} width={L.W + 4000} height={L.H + 4000} fill="rgba(6,6,6,0.55)" mask="url(#pl-spot)" />
                    <circle cx={focus.x + 20} cy={focus.y} r="110" fill="none" stroke="#ff5b1f" strokeWidth="2" className="xp-breathe" />
                  </g>
                )}
              </svg>
              <canvas ref={canvas} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden />

              {rev && <RevDial rev={rev} level={revLevel} sweet={revSweet} />}
              {nudgeCardOn && cardAt && <NudgeCard nudge={nudge} s={s} pack={pack} at={cardAt} below={cardAt.below} onClose={() => setNudgeMute(s.t)} />}
              {cable?.target && !cable.ok && cable.why && (
                <div className="absolute left-1/2 top-3 -translate-x-1/2 z-20 rounded-full px-3 py-1.5 text-[12px] pointer-events-none" style={{ background: 'rgba(14,14,13,0.95)', border: '1px solid #ff5b1f', color: '#ffb4a0' }}>
                  {cable.why}
                </div>
              )}
              {token && token.screen && (
                <div className="absolute z-20 pointer-events-none" style={{ left: token.screen.x + 14, top: token.screen.y + 14 }}>
                  <div className="xp-paper px-3 py-1.5 text-[12px] font-bold shadow-xl">
                    <span className="relative z-[1]">
                      {token.pipe ? `Sisipkan ${token.spec.name} di pipa ini` : `${token.spec.name} → jatuhkan di atas pipa`}
                      {token.pipe && ghostSat?.__service != null && <span className="ml-2" style={{ color: '#3b63c4' }}>→ {Math.round(ghostSat.__service * 100)}%</span>}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {isHScrollable && (scrolledRight ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={returnToCircuit}
              data-testid="pipe-return-circuit"
              className="absolute right-2 top-1.5 z-20 text-[12px] rounded-full px-2.5 py-1 border min-h-[28px] hover:bg-white/10 transition-colors"
              style={{ background: 'rgba(13,13,12,0.92)', borderColor: 'rgba(143,179,255,0.55)', color: '#8fb3ff', backdropFilter: 'blur(6px)' }}
            >
              ← Kembali ke rangkaian
            </button>
          ) : offscreenRightSinks > 0 ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={jumpToSinks}
              data-testid="pipe-jump-targets"
              className="absolute right-2 top-1.5 z-20 text-[12px] rounded-full px-2.5 py-1 border min-h-[28px] hover:bg-white/10 transition-colors"
              style={{ background: 'rgba(13,13,12,0.92)', borderColor: 'rgba(240,195,90,0.55)', color: '#f0c35a', backdropFilter: 'blur(6px)' }}
            >
              {pack.zones?.sink ?? 'Tujuan'} ({offscreenRightSinks}) →
            </button>
          ) : null)}
          {rt.started && !crisis && (
            <SinkStrip
              s={s}
              label={pack.zones?.sink ?? 'Tujuan'}
              onPick={pickSink}
              pop={stripPop}
              onReturn={returnToCircuit}
              canReturn={scrolledRight}
              offscreenCount={offscreenRightSinks}
            />
          )}
          {/* below lg the centred notice / paused badge would meet the strip: drop them under it */}
          <div className={`absolute inset-x-0 h-0 z-30 ${rt.started && !crisis ? 'top-9 lg:top-0' : 'top-0'}`}>
            {rt.started && rt.paused && !rt.notice && !crisis && !s.ended && <PausedBadge />}
            <Notice notice={crisis ? null : rt.notice} paused={rt.paused} onResume={rt.togglePause} onClose={rt.clearNotice} />
          </div>
          <StampToast stamp={stamp} />

          {/* inspector card: on the plant, not in a side panel */}
          {(selNode || selPipe) && !crisis && (
            <div
              className="absolute z-20 left-2 right-2 bottom-2 max-h-[60%] lg:left-auto lg:bottom-auto lg:top-2 lg:w-[300px] lg:max-h-[calc(100%-16px)] overflow-y-auto xp-noscroll rounded-[14px] border p-3"
              style={{ background: 'rgba(14,14,13,0.96)', borderColor: 'var(--xp-line-2)', boxShadow: '0 16px 36px rgba(0,0,0,0.55)' }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <PlantInspector pack={pack} s={s} node={selNode} pipe={selPipe} act={act} onClose={() => setSel(null)} onReturnCircuit={scrolledRight ? returnToCircuit : null} setGhost={setGhostAction} ghost={ghostSat} />
            </div>
          )}

          <AnimatePresence>
            {crisis && (
              <Crisis
                key={crisis.key}
                it={{ ...crisis, options: crisis.options.map(optionView) }}
                onHover={setCrisisHover}
                onChoose={(id) => {
                  setCrisisHover(null);
                  const at = L.pos[crisis.focus];
                  rt.choose(id);
                  lastAct.current = { t: rt.state.t };
                  if (at && id) {
                    const fidv = ++fid.current;
                    const item = { id: `cr${fidv}`, kind: 'ripple', x: at.x, y: at.y };
                    setFloats((f) => [...f, item]);
                    setTimeout(() => setFloats((f) => f.filter((q) => q.id !== item.id)), 1200);
                  }
                }}
              />
            )}
          </AnimatePresence>
          <AnimatePresence>{!rt.started && !coachWide && coachEl}</AnimatePresence>
          {summary && (
            <Verdict
              kicker={pack.clock?.format === 'time' ? `Pukul ${clockLabel(pack.clock, s.t)}` : clockLabel(pack.clock, s.t)}
              title={good ? verdicts.good ?? 'Pabrik memenuhi kebutuhan.' : bad ? verdicts.bad ?? 'Kebutuhan tidak terpenuhi.' : verdicts.mixed ?? 'Pabrik bertahan, dengan celah.'}
              tone={good ? 'good' : bad ? 'bad' : null}
              line={good ? verdicts.good : bad ? verdicts.bad : verdicts.mixed}
              rows={[
                { label: `Rata-rata ${(vocab.service ?? 'layanan').toLowerCase()}`, value: `${Math.round(summary.serviceAvg * 100)}%`, tone: summary.serviceAvg >= target ? 'good' : 'bad' },
                { label: 'Tujuan terkunci', value: `★ ${tally.current.ever.size}/${Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending').length}`, tone: tally.current.ever.size ? 'good' : null },
                { label: 'Perintah', value: s.log.length },
                { label: 'Guncangan · panas', value: `${summary.shocks} · ${summary.overheats}` },
                { label: 'Kunci serentak', value: tally.current.best },
                { label: `Sisa ${(vocab.budget ?? 'anggaran').toLowerCase()}`, value: `${Math.round(s.budget)} ${vocab.budgetUnit ?? ''}`.trim(), tone: s.budget < 0 ? 'bad' : null },
              ]}
              objectives={objectives}
              onCommit={onComplete ? () => onComplete(outputOf(s)) : undefined}
              commitLabel={mode === 'arena' ? 'Lihat akibatnya' : 'Simpan hasil'}
              onReplay={onReplay}
            />
          )}
        </div>

        {/* ── tools + horizon ── */}
        <div className={`flex-none grid grid-cols-1 gap-x-4 gap-y-2 items-end pb-6 ${wide ? '' : 'md:grid-cols-[auto_minmax(0,1fr)]'}`}>
          {!wide && <div className="min-w-0 max-w-full md:max-w-[52vw]">{toolbox}</div>}
          <div className="h-[78px] min-w-0">
            <Horizon t={s.t} duration={s.duration} past={s.hist.map((h) => ({ t: h.t, a: h.need, b: h.have }))} future={future} ghost={ghostSeries} ticks={ticks} marks={marks} legend={{ a: 'butuh', b: 'sampai' }} status={status} statusTone={fg ? 'bad' : 'good'} ghostStatus={ghostStatus} />
          </div>
        </div>
      </div>

      {mode === 'lab' && (
        <aside className="hidden xl:flex flex-col w-[250px] flex-none pl-1 pr-3 pt-3 pb-4 min-h-0">
          <div className="xp-kicker mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--xp-stable)' }} /> Kabar
          </div>
          <ul className="flex-1 min-h-0 overflow-y-auto xp-noscroll grid gap-2.5 content-start">
            {log.slice(0, 24).map((e) => (
              <li key={e.id} className="text-[12.5px] leading-snug">
                <div className="text-[12px] flex items-center gap-1.5" style={{ color: 'var(--xp-ink-4)' }}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.tone === 'bad' ? '#ff5b1f' : e.tone === 'good' ? '#62ffb6' : e.tone === 'caution' ? '#ffc24b' : '#8fb3ff' }} />
                  {clockLabel(pack.clock, e.t)}
                </div>
                <div className="mt-0.5" style={{ color: e.tone === 'bad' ? '#ffb39a' : 'var(--xp-ink-2)' }}>
                  {e.text}
                </div>
              </li>
            ))}
            {!log.length && (
              <li className="text-[12.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                Belum ada kabar.
              </li>
            )}
          </ul>
        </aside>
      )}
    </div>
  );
}

const next = (share) => (share === 0 ? 0.5 : share === 0.5 ? 1 : 0);

function Ratio({ a, b }) {
  const r = b > 0 ? a / b : 1;
  return (
    <span className="relative h-1 w-16 rounded-full overflow-hidden inline-block" style={{ background: 'rgba(237,232,221,0.1)' }}>
      <span className="absolute inset-y-0 left-0" style={{ width: `${Math.min(100, r * 50)}%`, background: r >= 0.99 ? '#62ffb6' : '#ff5b1f', transition: 'width 0.4s' }} />
      <span className="absolute inset-y-0 left-1/2 w-px" style={{ background: 'rgba(237,232,221,0.5)' }} />
    </span>
  );
}

function shape(ctx, kind, x, y, r) {
  ctx.beginPath();
  if (kind === 'triangle') {
    ctx.moveTo(x + r * 1.2, y);
    ctx.lineTo(x - r * 0.8, y - r);
    ctx.lineTo(x - r * 0.8, y + r);
  } else if (kind === 'square') ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
  else if (kind === 'diamond') {
    ctx.moveTo(x, y - r * 1.2);
    ctx.lineTo(x + r * 1.2, y);
    ctx.lineTo(x, y + r * 1.2);
    ctx.lineTo(x - r * 1.2, y);
  } else ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
}

/** Integration-board motif: a signal pulse (streak + bright head); impure share = jittering noise. */
function signal(ctx, route, d, x, y, ox, oy, k, color, noisy, p, reduce, now, i) {
  const ahead = pointAt(route, d + 1);
  let nx = -(ahead.y - (y - oy) / k);
  let ny = ahead.x - (x - ox) / k;
  const nl = Math.hypot(nx, ny) || 1;
  nx /= nl;
  ny /= nl;
  if (noisy) {
    // bit errors: static specks scattered across the trace, re-rolled every frame
    ctx.fillStyle = 'rgba(237,232,221,0.7)';
    for (let s = 0; s < 3; s++) {
      const a = reduce ? (s - 1) * 0.7 : Math.random() * 2 - 1;
      const b = reduce ? (s - 1) * 0.8 : Math.random() * 2 - 1;
      const q = pointAt(route, d + a * 5);
      ctx.fillRect(ox + (q.x + nx * b * 5.5) * k - 0.9 * k, oy + (q.y + ny * b * 5.5) * k - 0.9 * k, 1.8 * k, 1.8 * k);
    }
    return;
  }
  const len = 6 + 5 * (p.vel ?? 1) + 6 * (p.oc ?? 0);
  const tail = pointAt(route, d - len);
  const half = pointAt(route, d - len * 0.45);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.32;
  ctx.lineWidth = 3.6 * k;
  ctx.beginPath();
  ctx.moveTo(ox + tail.x * k, oy + tail.y * k);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 1.8 * k;
  ctx.beginPath();
  ctx.moveTo(ox + half.x * k, oy + half.y * k);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = '#f6fffc';
  ctx.beginPath();
  ctx.arc(x, y, 1.5 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
}

function BypassLoop({ r, share, color, look }) {
  return (
    <g pointerEvents="none">
      <path d={r.d} stroke={look === 'board' ? '#7c5130' : look === 'schematic' ? '#1a1714' : '#3a3530'} strokeWidth={6 + share * 6} fill="none" strokeLinejoin={look === 'schematic' ? 'miter' : 'round'} />
      <path d={r.d} stroke={color} strokeOpacity="0.4" strokeWidth={2 + share * 3} fill="none" strokeDasharray="6 4" strokeLinejoin="round" />
      <g transform={`translate(${r.mid.x},${r.mid.y})`}>
        <rect x="-28" y="-11" width="56" height="20" rx="10" fill="#0d0d0c" stroke="#ffc24b" strokeOpacity="0.7" />
        <text textAnchor="middle" y="3.5" className="mod-mono" fontSize="12" fill="#ffc24b">
          ≈ {Math.round(share * 100)}%
        </text>
      </g>
    </g>
  );
}

function BypassHandle({ at, share, color, onClick, onEnter, onLeave }) {
  return (
    <g transform={`translate(${at.x},${at.y})`} className="pl-hit" onPointerDown={(e) => e.stopPropagation()} onClick={onClick} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <title>{`Bypass: ${Math.round(share * 100)}% → ${Math.round(next(share) * 100)}%`}</title>
      <circle r="12" fill="#0d0d0c" stroke={share > 0 ? '#ffc24b' : color} strokeWidth="1.8" />
      <text textAnchor="middle" y="4.5" className="mod-mono" fontSize="13" fill={share > 0 ? '#ffc24b' : color}>
        ≈
      </text>
    </g>
  );
}

function RevDial({ rev, level, sweet }) {
  const R = 30;
  const c = 2 * Math.PI * R;
  return (
    <div className="absolute z-30 pointer-events-none" style={{ left: rev.screen.x - 44, top: rev.screen.y - 92 }}>
      <svg width="88" height="88" viewBox="-44 -44 88 88">
        <circle r={R} fill="rgba(13,13,12,0.92)" stroke="#2b2925" strokeWidth="6" />
        {[0, 1, 2].map((i) => (
          <circle key={i} r={R} fill="none" stroke="#f0c35a" strokeOpacity="0.45" strokeWidth="6" strokeDasharray={`${c * 0.073} ${c}`} strokeDashoffset={-c * (i / 3 + 0.26)} transform="rotate(-90)" />
        ))}
        <circle r={R} fill="none" stroke={sweet ? '#f0c35a' : level >= 3 ? '#ff5b1f' : '#ffc24b'} strokeWidth="6" strokeDasharray={`${rev.prog * c} ${c}`} transform="rotate(-90)" strokeLinecap="round" />
        <text textAnchor="middle" y="6" className="mod-mono" fontSize="18" fill={sweet ? '#f0c35a' : '#ede8dd'}>
          ×{Math.min(3, Math.round(rev.prog * 3))}
        </text>
      </svg>
      <div className="text-center xp-mono text-[12px]" style={{ color: sweet ? '#f0c35a' : 'var(--xp-ink-3)' }}>
        {sweet ? 'LEPAS SEKARANG' : 'tahan…'}
      </div>
    </div>
  );
}

function Seg({ value, options, onPick, onHover }) {
  return (
    <div className="flex rounded-full overflow-hidden border" style={{ borderColor: 'var(--xp-line-2)' }} onPointerLeave={() => onHover?.(null)}>
      {options.map((o) => (
        <button key={o.v} onClick={() => onPick(o.v)} onPointerEnter={() => onHover?.(o.v)} className="flex-1 h-7 xp-mono text-[12px]" style={{ background: value === o.v ? 'var(--xp-ink)' : 'transparent', color: value === o.v ? 'var(--xp-bg)' : 'var(--xp-ink-2)' }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function PlantInspector({ pack, s, node, pipe, act, onClose, onReturnCircuit, setGhost, ghost }) {
  const vocab = pack.vocab ?? {};
  const N = (id) => s.nodes[id]?.name ?? id;
  if (pipe) {
    const bend = canBend(s, pipe.id);
    const shock = shockOf(s, pipe.id);
    return (
      <div className="grid gap-3">
        <Head title={`${N(pipe.from)} → ${N(pipe.to)}`} sub="Pipa" onClose={onClose} />
        <div className="grid grid-cols-3 gap-1.5">
          <Stat label={vocab.volume ?? 'Volume'} value={fmtU(pipe.flow, vocab)} />
          <Stat label={vocab.velocity ?? 'Kecepatan'} value={`×${pipe.vel.toFixed(2)}`} />
          <Stat label={vocab.purity ?? 'Kemurnian'} value={`${Math.round((pipe.pur ?? 0) * 100)}%`} />
          <Stat label="Kapasitas" value={fmtU(pipeCapacity(pipe), vocab)} />
          <Stat label="Tekanan" value={`${Math.round((pipe.pressure ?? 0) * 100)}%`} tone={pipe.pressure > 0.3 ? 'warn' : null} />
          <Stat label="Panas" value={`${Math.round(pipe.heat)}°`} tone={pipe.heat > 60 ? 'bad' : null} />
        </div>
        <Field label={`Katup · ${Math.round(pipe.weight * 100)}%`} hint="Menutup katup perlahan = aliran surut tanpa guncangan.">
          <input type="range" min="0" max="100" value={Math.round(pipe.weight * 100)} onChange={(e) => act({ type: 'valve', pipe: pipe.id, weight: Number(e.target.value) / 100 })} className="w-full accent-[#ede8dd]" aria-label="Katup" />
        </Field>
        <Field label={`${vocab.verbs?.overclock ?? 'Overclock'}`} hint="Atau tahan pipa di peta dan lepas di zona emas.">
          <Seg value={pipe.oc} options={[0, 1, 2, 3].map((v) => ({ v, label: v ? `×${v}` : 'mati' }))} onPick={(v) => act({ type: 'overclock', pipe: pipe.id, level: v })} onHover={(v) => setGhost(v == null ? null : { type: 'overclock', pipe: pipe.id, level: v })} />
        </Field>
        {bend.ok && (
          <Field label={`${vocab.verbs?.bend ?? 'Bypass'} ${N(bend.skip)}`} hint="+kecepatan, −kemurnian. Garis biru di cakrawala = ramalannya.">
            <Seg value={pipe.bypassShare} options={[0, 0.5, 1].map((v) => ({ v, label: `${v * 100}%` }))} onPick={(v) => act({ type: 'bend', pipe: pipe.id, share: v })} onHover={(v) => setGhost(v == null ? null : { type: 'bend', pipe: pipe.id, share: v })} />
          </Field>
        )}
        <button className="xp-btn h-9 text-[12px]" onClick={() => act({ type: 'disconnect', pipe: pipe.id })} style={shock > 2 ? { borderColor: '#ff5b1f', color: '#ffb4a0' } : undefined}>
          <Scissors className="h-3.5 w-3.5" /> Putus {shock > 2 ? `· guncangan ${Math.round(shock)}` : '· bersih'}
        </button>
      </div>
    );
  }
  const n = node;
  const outs = outPipes(s, n.id);
  return (
    <div className="grid gap-3">
      <Head title={n.name} sub={`${pack.vocab?.roles?.[n.role] ?? ROLE_LABEL[n.role]} · ${ORIGIN_LABEL[n.origin] ?? n.origin}${n.vital ? ' · vital' : ''}`} onClose={onClose} />
      {n.role === 'sink' ? (
        <>
          <div className="flex gap-3 items-start">
            <NeedWindow n={n} future={s.future[n.id]} ghost={ghost?.[n.id]} vocab={vocab} />
            <p className="text-[12px] leading-snug flex-1" style={{ color: 'var(--xp-ink-3)' }}>
              Kotak = yang dibutuhkan. Titik = yang benar-benar tiba. Masukkan titik ke kotak.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <Stat label="Butuh" value={fmtU(n.need.rate, vocab)} />
            <Stat label="Tiba" value={fmtU(n.got.vol, vocab)} tone={n.got.vol < n.need.rate * 0.85 ? 'warn' : null} />
            <Stat label="Puas" value={`${Math.round((n.sat ?? 0) * 100)}%`} />
            <Stat label={`min ${(vocab.velocity ?? 'kec.').toLowerCase()}`} value={(n.need.speed ?? 0).toFixed(2)} />
            <Stat label="tiba" value={n.got.vel.toFixed(2)} tone={n.got.vel < (n.need.speed ?? 0) ? 'warn' : null} />
            <Stat label={`min ${(vocab.purity ?? 'murni').toLowerCase()}`} value={`${Math.round((n.need.purity ?? 0) * 100)}%`} />
          </div>
          <p className="text-[12px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
            {n.got.vel < (n.need.speed ?? 0) && 'Terlalu lambat: dorong pipa masuk atau bypass satu tahap. '}
            {n.got.pur < (n.need.purity ?? 0) && 'Kurang bersih: sisipkan proses di jalurnya atau kurangi bypass/dorongan. '}
            {n.got.vol < n.need.rate * 0.85 && 'Kurang pasokan: sambungkan sumber lain atau buka katup. '}
            {n.inBox && 'Di dalam kotak. Pertahankan.'}
          </p>
          {s.future[n.id] && (
            <p className="text-[12px] rounded-md px-2.5 py-2" style={{ background: 'rgba(255,194,75,0.08)', color: '#ffc24b' }}>
              Kotak akan bergeser pada {clockLabel(pack.clock, s.future[n.id].at)}.
            </p>
          )}
          {onReturnCircuit && (
            <button
              type="button"
              onClick={onReturnCircuit}
              className="lg:hidden xp-btn h-9 text-[12px] justify-center"
              style={{ borderColor: 'rgba(143,179,255,0.55)', color: '#8fb3ff' }}
            >
              ← Kembali ke rangkaian
            </button>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            <Stat label="Lewat" value={fmtU(throughputOf(n), vocab)} />
            <Stat label={n.role === 'buffer' ? 'Isi' : 'Antre'} value={n.role === 'buffer' ? `${Math.round((n.stock.vol / storageOf(n)) * 100)}%` : fmtU(n.stock.vol, vocab)} />
            <Stat label={vocab.purity ?? 'Murni'} value={`${Math.round((n.stock.pur ?? 0) * 100)}%`} />
            {n.reserve != null && <Stat label="Cadangan" value={Math.round(n.reserve)} tone={n.reserve < (n.reserve0 ?? 1) * 0.2 ? 'bad' : null} />}
            {n.role === 'transformer' && <Stat label="Pembersihan" value={`+${Math.round((n.gain ?? 0) * 100)}%`} />}
            <Stat label="Panas" value={`${Math.round(n.heat)}°`} tone={n.heat > 60 ? 'bad' : null} />
          </div>
          {['source', 'transformer', 'relay', 'buffer'].includes(n.role) && (
            <Field label={vocab.verbs?.overclock ?? 'Overclock'} hint="Atau tahan mesinnya di peta.">
              <Seg value={n.oc} options={[0, 1, 2, 3].map((v) => ({ v, label: v ? `×${v}` : 'mati' }))} onPick={(v) => act({ type: 'overclock', node: n.id, level: v })} onHover={(v) => setGhost(v == null ? null : { type: 'overclock', node: n.id, level: v })} />
            </Field>
          )}
          {outs.length > 1 && (
            <Field label="Pembagi aliran" hint="Geser untuk membagi keluaran antar pipa.">
              <div className="grid gap-1.5">
                {outs.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-[12px]">
                    <span className="w-[96px] truncate" style={{ color: 'var(--xp-ink-2)' }}>
                      → {N(p.to)}
                    </span>
                    <input type="range" min="0" max="100" value={Math.round(p.weight * 100)} onChange={(e) => act({ type: 'valve', pipe: p.id, weight: Number(e.target.value) / 100 })} className="flex-1 accent-[#ede8dd]" />
                    <span className="xp-mono text-[12px] w-8 text-right">{Math.round(p.weight * 100)}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}
        </>
      )}
      <p className="text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
        <GitBranch className="inline h-3 w-3 mr-1" />
        Tarik dari kopling kanan untuk menambah pipa.
      </p>
    </div>
  );
}

function Head({ title, sub, onClose }) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-bold leading-tight truncate" style={{ fontVariationSettings: "'wdth' 85" }}>
          {title}
        </div>
        <div className="xp-mono text-[12px] mt-1" style={{ color: 'var(--xp-ink-3)' }}>
          {sub}
        </div>
      </div>
      <button className="xp-btn h-7 w-7 p-0 grid place-items-center flex-none" onClick={onClose} aria-label="Tutup">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-md px-2 py-1.5" style={{ background: 'rgba(237,232,221,0.05)' }}>
      <div className="text-[12px] truncate" style={{ color: 'var(--xp-ink-3)' }}>
        {label}
      </div>
      <div className="xp-mono text-[14px] mt-0.5" style={{ color: tone === 'bad' ? '#ff5b1f' : tone === 'warn' ? '#ffc24b' : 'var(--xp-ink)' }}>
        {value}
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="text-[12px] mb-1.5" style={{ color: 'var(--xp-ink-3)' }}>
        {label}
      </div>
      {children}
      {hint && (
        <p className="mt-1 text-[12px] leading-snug" style={{ color: 'var(--xp-ink-3)' }}>
          {hint}
        </p>
      )}
    </div>
  );
}
