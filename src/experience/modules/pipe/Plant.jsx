// PLATFORM · Technical Pipe Operation surface — "Pabrik Skematik".
//
// Grammar: READ (each sink's speed × purity window: box = what the world
// needs, dot = what arrives) → TOUCH the plant directly (pull a cable from a
// port, hold to overclock, slice to cut, drop a token on a pipe, tap ≈ to
// bypass) → FEEL (ghost dots show where the sinks will be) → WATCH the flow
// change (particles speed up, grit gets washed out, tanks fill or drain).
//
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onExperience, onLive, onReplay }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Scissors, X, GitBranch } from 'lucide-react';
import { useRuntime } from '../kit/useRuntime';
import { Clock, Notice, StampToast, Briefing, EndCard, SoundToggle, clockLabel } from '../kit/Hud';
import { glyph } from '../kit/glyphs';
import { setupPipe, tick, applyPipe, canConnect, canBend, shockOf, emits, outPipes, outputOf, summarizePipe, objectivesOf, throughputOf, pipeCapacity, storageOf } from './engine';
import { layoutPlant, routePipes, pointAt, distToRoute, crosses, NODE_R } from './layout';
import { NodeShape, PipeShape, SinkWindow, ClipDefs, flowColor, FLOW_SLOTS, FLOW_GLYPH } from './Parts';
import { sfx, haptic } from '../../sound';
import '../modules.css';

const ROLE_LABEL = { source: 'Sumber', relay: 'Relay', buffer: 'Penyangga', transformer: 'Proses', sink: 'Tujuan' };
const ORIGIN_LABEL = { natural: 'dunia nyata', built: 'dibangun', infrastructure: 'infrastruktur' };
const REV_MS = 1500; // full rev (0 → 3)

export function Plant({ pack, mode = 'lab', onComplete, onFeed, onExperience, onLive, onReplay }) {
  const [log, setLog] = useState([]);
  const [stamp, setStamp] = useState(null);
  const logId = useRef(0);
  const vocab = pack.vocab ?? {};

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
    onState: (s) => onLive?.({ service: s.metrics.service, purity: s.metrics.purity, velocity: s.metrics.velocity, budget: s.budget, spent: s.spent, clock: clockLabel(pack.clock, s.t) }),
  });
  const s = rt.state;

  // ── layout (recomputed only when the topology changes) ─────────────────
  const orderRef = useRef({});
  const topoKey = Object.values(s.nodes)
    .map((n) => n.id)
    .join(',') + '|' + Object.values(s.pipes).map((p) => `${p.from}>${p.to}${p.bypass ? `~${p.bypass}` : ''}`).join(',');
  const L = useMemo(() => {
    const l = layoutPlant(s, orderRef.current);
    orderRef.current = l.order;
    return l;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topoKey]);
  const routes = useMemo(() => routePipes(s, L), [topoKey, L]); // eslint-disable-line react-hooks/exhaustive-deps

  const pipeColor = useCallback((p) => flowColor(pack, emits(s, p.from)), [pack, s]);

  // ── view mapping (svg meet ↔ canvas) ───────────────────────────────────
  const wrap = useRef(null);
  const svg = useRef(null);
  const canvas = useRef(null);
  const [box, setBox] = useState({ w: 1000, h: 600 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const toWorld = useCallback((cx, cy) => {
    const el = svg.current;
    const pt = el.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const p = pt.matrixTransform(el.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }, []);

  // ── particles: one canvas, fixed spacing, speed = velocity, grit = impurity
  const live = useRef({ s, routes, L, box });
  live.current = { s, routes, L, box, pipeColor, paused: rt.paused };
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    const phase = {};
    const draw = (now) => {
      const { s: st, routes: R, L: lay, box: bx, pipeColor: pc, paused } = live.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(bx.w * dpr) || cv.height !== Math.round(bx.h * dpr)) {
        cv.width = Math.round(bx.w * dpr);
        cv.height = Math.round(bx.h * dpr);
      }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, bx.w, bx.h);
      const k = Math.min(bx.w / lay.W, bx.h / lay.H);
      const ox = (bx.w - lay.W * k) / 2;
      const oy = (bx.h - lay.H * k) / 2;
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
        phase[p.id] = ((phase[p.id] ?? 0) + (paused || reduce ? 0 : speed * dt)) % 26;
        const share = p.bypass ? 1 - p.bypassShare : 1;
        const paths = [[r, share]];
        if (p.bypass && R[`${p.id}:bypass`]) paths.push([R[`${p.id}:bypass`], p.bypassShare]);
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
  const [ghostAction, setGhostAction] = useState(null);
  const holdTimer = useRef(0);
  const down = useRef(null);

  const nearestNode = (w, filter) => {
    let best = null;
    for (const n of Object.values(s.nodes)) {
      const p = L.pos[n.id];
      if (!p || (filter && !filter(n))) continue;
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      if (d < 54 && (!best || d < best.d)) best = { id: n.id, d };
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

  const onUp = (e) => {
    clearTimeout(holdTimer.current);
    if (cable) {
      const c = cable;
      setCable(null);
      if (c.target && c.ok) {
        rt.act({ type: 'connect', from: c.from, to: c.target });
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
      const clean = (r.prog * 3) % 1 > 0.78 || (r.prog >= 1 && false);
      rt.act({ type: 'overclock', ...(r.target.pipe ? { pipe: r.target.pipe } : { node: r.target.node }), level: lvl, clean: clean && lvl > 0 });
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
        rt.act({ type: 'disconnect', pipe: sl.hits[0].pipe });
        sfx.spark();
        haptic([20, 40, 20]);
      }
    }
  };

  // build tokens dragged from the tray (window listeners: they start outside the svg)
  useEffect(() => {
    if (!token) return undefined;
    const mv = (e) => {
      const w = toWorld(e.clientX, e.clientY);
      const np = nearestPipe(w, 22);
      const b = wrap.current.getBoundingClientRect();
      setToken((t) => (t ? { ...t, screen: { x: e.clientX - b.left, y: e.clientY - b.top }, pipe: np?.id ?? null } : t));
    };
    const up = () => {
      setToken((t) => {
        if (t?.pipe) {
          rt.act({ type: 'build', kind: t.spec.kind, onPipe: t.pipe });
          sfx.drop();
          haptic([8, 30, 8]);
        } else if (t) sfx.down();
        return null;
      });
      setGhostAction(null);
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

  // ── ghost forecast: where would every sink be in ~10 steps? ───────────
  const ghost = useMemo(() => {
    if (!ghostAction) return null;
    const states = rt.project(10, (st) => applyPipe(st, ghostAction));
    const last = states[states.length - 1];
    if (!last) return null;
    const out = {};
    for (const n of Object.values(last.nodes)) if (n.role === 'sink') out[n.id] = { v: n.got.vel, p: n.got.pur || 0.4, sat: n.sat };
    out.__service = last.metrics.service;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(ghostAction), s.t]);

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

  const objectives = objectivesOf(pack, s);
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

  return (
    <div className="mod-root h-full w-full flex flex-col min-h-0">
      {/* ── top bar ── */}
      <div className="flex-none flex items-center gap-3 sm:gap-6 px-3 sm:px-4 py-2.5 flex-wrap" style={{ borderBottom: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
        <div className="min-w-0 hidden md:block max-w-[280px]">
          <div className="mod-cap truncate">{pack.kicker}</div>
          <div className="text-[14px] font-semibold truncate">{pack.title}</div>
        </div>
        <ServiceGauge s={s} target={pack.objectives?.find((o) => o.kind === 'service')?.value} label={vocab.service ?? 'Layanan'} ghost={ghost?.__service} />
        <Metric label={vocab.purity ?? 'Kemurnian'} value={`${Math.round((s.metrics.purity || 0) * 100)}%`} />
        <Metric label={vocab.velocity ?? 'Kecepatan'} value={(s.metrics.velocity || 0).toFixed(2).replace('.', ',')} />
        <div className="flex items-center gap-4 ml-auto">
          <Metric label={vocab.budget ?? 'Anggaran'} value={Math.round(s.budget)} unit={vocab.budgetUnit} tone={s.budget < 0 ? 'bad' : null} />
          <Clock cfg={pack.clock} t={s.t} duration={s.duration} paused={rt.paused} started={rt.started} speed={rt.speed} onToggle={rt.togglePause} onSpeed={rt.setSpeed} compact={box.w < 520} />
          <SoundToggle />
        </div>
      </div>

      <div className="flex-1 min-h-0 flex">
        <div className="relative flex-1 min-w-0 min-h-0 overflow-x-auto mod-scroll">
          <div ref={wrap} className="relative h-full" style={{ minWidth: Math.min(L.W, 980) }}>
            <svg
              ref={svg}
              className="pl-map absolute inset-0 w-full h-full"
              viewBox={`0 0 ${L.W} ${L.H}`}
              preserveAspectRatio="xMidYMid meet"
              onPointerDown={onBgDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              role="application"
              aria-label={`Diagram aliran ${pack.title}. Tarik dari port kanan sebuah node untuk menyambung.`}
            >
              <ClipDefs />
              <rect x={-2000} y={-2000} width={L.W + 4000} height={L.H + 4000} fill="#0b0e12" />
              <rect x={-2000} y={-2000} width={L.W + 4000} height={L.H + 4000} fill="url(#pl-grid)" />
              <rect x={-2000} y={-2000} width={L.W + 4000} height={L.H + 4000} fill="url(#pl-grid-major)" />
              <Motif motif={pack.motif} W={L.W} H={L.H} />
              {/* column headers */}
              {Array.from({ length: L.layers }, (_, i) => (
                <text key={i} x={96 + i * 236} y={26} textAnchor="middle" className="mod-mono" fontSize="9.5" letterSpacing="2" fill="#4f5967">
                  {i === 0 ? 'SUMBER' : i === L.layers - 1 ? 'TUJUAN' : `TAHAP ${i}`}
                </text>
              ))}
              {/* pipes */}
              {Object.values(s.pipes).map((p) => {
                const r = routes[p.id];
                if (!r) return null;
                const color = pipeColor(p);
                const isSel = sel?.kind === 'pipe' && sel.id === p.id;
                return (
                  <g key={p.id}>
                    <PipeShape
                      r={r}
                      p={p}
                      color={color}
                      selected={isSel}
                      hovered={hover === p.id}
                      drop={token?.pipe === p.id}
                      cut={cutIds.has(p.id)}
                      dim={related && !related.has(p.id)}
                      onDown={(e) => startHold(e, { pipe: p.id })}
                      onEnter={() => setHover(p.id)}
                      onLeave={() => setHover(null)}
                    />
                    {p.bypass && routes[`${p.id}:bypass`] && <BypassLoop r={routes[`${p.id}:bypass`]} share={p.bypassShare} color={color} />}
                  </g>
                );
              })}
              {/* bypass handles on intermediaries (≈) */}
              {Object.values(s.pipes).map((p) => {
                const ok = canBend(s, p.id);
                if (!ok.ok) return null;
                const T = L.pos[p.to];
                const show = hover === p.id || hover === p.to || (sel?.kind === 'pipe' && sel.id === p.id) || (sel?.kind === 'node' && sel.id === p.to) || p.bypassShare > 0;
                if (!show) return null;
                const others = Object.values(s.pipes).filter((q) => q.to === p.to && canBend(s, q.id).ok);
                const k = others.findIndex((q) => q.id === p.id);
                return (
                  <BypassHandle
                    key={`bh${p.id}`}
                    at={{ x: T.x - 10 + k * 24 - ((others.length - 1) * 24) / 2 + 10, y: T.y - NODE_R - 26 }}
                    share={p.bypassShare}
                    color={pipeColor(p)}
                    onEnter={() => setGhostAction({ type: 'bend', pipe: p.id, share: next(p.bypassShare) })}
                    onLeave={() => setGhostAction(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      rt.act({ type: 'bend', pipe: p.id, share: next(p.bypassShare) });
                      setGhostAction(null);
                    }}
                  />
                );
              })}
              {/* elastic cable while connecting */}
              {cable && fromPos && (
                <path
                  d={`M${fromPos.x + NODE_R + 6},${fromPos.y} Q${(fromPos.x + cable.to.x) / 2},${Math.max(fromPos.y, cable.to.y) + 50} ${cable.target && cable.ok ? `${L.pos[cable.target].x - NODE_R - 6},${L.pos[cable.target].y}` : `${cable.to.x},${cable.to.y}`}`}
                  stroke={cable.target ? (cable.ok ? '#f0c35a' : 'var(--bad)') : '#e8ecf0'}
                  strokeWidth="3"
                  strokeDasharray={cable.target && cable.ok ? undefined : '6 4'}
                  fill="none"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              )}
              {/* nodes */}
              {Object.values(s.nodes).map((n) => {
                const at = L.pos[n.id];
                if (!at) return null;
                const portGlow = cable && cable.target === n.id ? (cable.ok ? 'ok' : 'bad') : cable && n.id !== cable.from && canConnect(s, cable.from, n.id).ok ? 'ok-soft' : null;
                return (
                  <NodeShape
                    key={n.id}
                    pack={pack}
                    n={n}
                    at={at}
                    t={s.t}
                    flow={flowColor(pack, emits(s, n.id) ?? n.need?.flow)}
                    selected={sel?.kind === 'node' && sel.id === n.id}
                    hovered={hover === n.id}
                    dim={related && !related.has(n.id)}
                    portGlow={portGlow === 'ok-soft' ? null : portGlow}
                    drop={portGlow === 'ok-soft'}
                    onDown={(e) => startHold(e, { node: n.id })}
                    onEnter={() => setHover(n.id)}
                    onLeave={() => setHover(null)}
                    onPortDown={onPortDown(n.id)}
                  />
                );
              })}
              {/* sink windows */}
              {Object.values(s.nodes)
                .filter((n) => n.role === 'sink' && n.state !== 'pending' && L.pos[n.id])
                .map((n) => (
                  <SinkWindow key={`w${n.id}`} n={n} at={L.pos[n.id]} future={s.future[n.id]} ghost={ghost?.[n.id]} vocab={vocab} />
                ))}
              {/* slash */}
              {slash?.b && (
                <g pointerEvents="none">
                  <line x1={slash.a.x} y1={slash.a.y} x2={slash.b.x} y2={slash.b.y} stroke={slash.hits.length ? 'var(--bad)' : '#9aa3ad'} strokeWidth="2" strokeDasharray="5 4" />
                  {slash.hits.slice(0, 1).map((h) => (
                    <g key={h.pipe} transform={`translate(${h.at.x},${h.at.y})`}>
                      <circle r="10" fill="var(--bad)" opacity="0.25" />
                      <path d="M-6,-6 L6,6 M6,-6 L-6,6" stroke="var(--bad)" strokeWidth="2.4" />
                      <rect x="12" y="-22" width="150" height="20" rx="4" fill="var(--th-bg)" stroke="var(--bad)" strokeOpacity="0.6" />
                      <text x="20" y="-8" className="mod-mono" fontSize="10" fill={h.shock > 2 ? 'var(--bad)' : '#d3d8de'}>
                        {h.shock > 2 ? `guncangan · ${Math.round(h.shock)} tumpah` : 'lepas bersih'}
                      </text>
                    </g>
                  ))}
                </g>
              )}
            </svg>
            <canvas ref={canvas} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden />

            {/* rev dial for overclock */}
            {rev && <RevDial rev={rev} level={revLevel} sweet={revSweet} />}
            {/* cable hint */}
            {cable?.target && !cable.ok && cable.why && (
              <div className="absolute left-1/2 top-3 -translate-x-1/2 z-20 rounded-md px-3 py-1.5 text-[12px] pointer-events-none" style={{ background: 'var(--th-panel)', border: '1px solid var(--bad)', color: '#ffb4a0' }}>
                {cable.why}
              </div>
            )}
            {token && token.screen && (
              <div className="absolute z-20 pointer-events-none" style={{ left: token.screen.x + 14, top: token.screen.y + 14 }}>
                <div className="rounded-lg px-2.5 py-1.5 text-[12px] shadow-xl" style={{ background: 'var(--th-panel)', border: `1px solid ${token.pipe ? '#f0c35a' : 'var(--th-edge-2)'}` }}>
                  {token.pipe ? `Sisipkan ${token.spec.name} di pipa ini` : 'Jatuhkan di atas sebuah pipa'}
                  {token.pipe && ghost?.__service != null && (
                    <span className="mod-mono ml-2" style={{ color: 'var(--ghost)' }}>
                      → {Math.round(ghost.__service * 100)}%
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          <Notice notice={rt.notice} paused={rt.paused} onResume={rt.togglePause} onClose={rt.clearNotice} />
          <StampToast stamp={stamp} />
        </div>

        <aside className="hidden lg:block w-[300px] flex-none p-3 overflow-y-auto mod-scroll" style={{ borderLeft: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
          {selNode || selPipe ? (
            <PlantInspector pack={pack} s={s} node={selNode} pipe={selPipe} act={rt.act} onClose={() => setSel(null)} setGhost={setGhostAction} />
          ) : (
            <>
              <PlantLegend pack={pack} />
              <div className="mt-4" />
              <PlantObjectives objectives={objectives} />
              <div className="mt-4">
                <div className="mod-cap mb-2">Laporan</div>
                <ul className="grid gap-1.5">
                  {log.slice(0, 16).map((e) => (
                    <li key={e.id} className="text-[12.5px] leading-snug flex gap-2">
                      <span className="mod-mono text-[10px] flex-none mt-[2px] w-[40px]" style={{ color: 'var(--th-text-3)' }}>
                        {clockLabel(pack.clock, e.t).replace('Langkah ', 'L')}
                      </span>
                      <span style={{ color: e.tone === 'bad' ? '#ff9a7a' : e.tone === 'good' ? 'var(--good)' : e.tone === 'caution' ? 'var(--warn)' : 'var(--th-text-2)' }}>{e.text}</span>
                    </li>
                  ))}
                  {!log.length && (
                    <li className="text-[12.5px]" style={{ color: 'var(--th-text-3)' }}>
                      Belum ada laporan.
                    </li>
                  )}
                </ul>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* mobile inspector */}
      {(selNode || selPipe) && (
        <div className="lg:hidden flex-none max-h-[42%] overflow-y-auto mod-scroll p-3" style={{ borderTop: '1px solid var(--th-edge-2)', background: 'var(--th-panel)' }}>
          <PlantInspector pack={pack} s={s} node={selNode} pipe={selPipe} act={rt.act} onClose={() => setSel(null)} setGhost={setGhostAction} />
        </div>
      )}

      {/* ── tray: build tokens, requests, timeline ── */}
      <div className="flex-none flex items-center gap-3 px-3 sm:px-4 py-2 overflow-x-auto mod-scroll" style={{ borderTop: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
        <span className="mod-cap flex-none">Bangun</span>
        {(pack.build ?? []).map((b) => {
          const I = glyph(b.glyph);
          const afford = s.budget >= b.cost;
          return (
            <button
              key={b.kind}
              onPointerDown={(e) => {
                if (!afford) return;
                e.preventDefault();
                const bx = wrap.current.getBoundingClientRect();
                setToken({ spec: b, screen: { x: e.clientX - bx.left, y: e.clientY - bx.top }, pipe: null });
                sfx.lift();
              }}
              className="flex items-center gap-2 h-10 pl-2 pr-3 rounded-lg flex-none touch-none"
              style={{ background: 'var(--th-panel-2)', border: '1px dashed #6b7485', opacity: afford ? 1 : 0.4, cursor: afford ? 'grab' : 'not-allowed' }}
              title={`${b.name} · biaya ${b.cost} · kalibrasi ${b.calibration ?? 0} langkah. Seret ke atas pipa.`}
            >
              <I className="h-4 w-4" style={{ color: '#d3d8de' }} />
              <span className="text-left leading-tight">
                <span className="block text-[12px] whitespace-nowrap">{b.name}</span>
                <span className="block mod-mono text-[9.5px]" style={{ color: 'var(--th-text-3)' }}>
                  {b.cost} · kalibrasi {b.calibration ?? 0}
                </span>
              </span>
            </button>
          );
        })}
        <span className="w-px h-8 flex-none" style={{ background: 'var(--th-edge-2)' }} />
        <span className="mod-cap flex-none">Ajukan</span>
        {s.requests.map((r) => {
          const I = glyph(r.glyph);
          const disabled = r.status !== 'available';
          return (
            <button
              key={r.id}
              disabled={disabled}
              onClick={() => rt.act({ type: 'request', id: r.id })}
              className="flex items-center gap-2 h-10 pl-2 pr-3 rounded-lg flex-none"
              style={{ background: 'var(--th-panel-2)', border: `1px dashed ${r.status === 'approved' ? 'var(--good)' : r.status === 'denied' ? 'var(--bad)' : 'var(--ghost)'}`, opacity: disabled && r.status === 'pending' ? 0.7 : disabled ? 0.45 : 1 }}
              title={r.note}
            >
              <I className="h-4 w-4" style={{ color: 'var(--ghost)' }} />
              <span className="text-left leading-tight">
                <span className="block text-[12px] whitespace-nowrap">{r.name}</span>
                <span className="block mod-mono text-[9.5px]" style={{ color: 'var(--th-text-3)' }}>
                  {r.status === 'available' ? `peluang ${Math.round((r.odds ?? 0.6) * 100)}% · ${r.wait ?? 12} langkah` : r.status === 'pending' ? 'menunggu persetujuan' : r.status === 'approved' ? 'disetujui' : 'ditolak'}
                </span>
              </span>
            </button>
          );
        })}
        <ScriptStrip pack={pack} s={s} />
      </div>

      {!rt.started && (
        <div className="contents">
          <Briefing
            kicker={pack.kicker}
            title={pack.title}
            brief={pack.brief}
            gestures={[
              { verb: 'Baca jendela setiap Tujuan.', how: `Kotak = yang dibutuhkan dunia (${(vocab.velocity ?? 'kecepatan').toLowerCase()} × ${(vocab.purity ?? 'kemurnian').toLowerCase()}), titik putih = yang benar-benar tiba. Masukkan titik ke kotak.` },
              { verb: 'Tarik kabel', how: 'dari port kanan sebuah node ke node lain. Tahan pipa/node untuk overclock — lepas di zona emas agar tidak cepat panas.' },
              { verb: 'Sayat pipa untuk memutus, jatuhkan token ke pipa untuk menyisipkan proses,', how: 'klik ≈ di atas node perantara untuk bypass. Titik biru putus-putus = ramalan sebelum kamu memutuskan.' },
            ]}
            onStart={rt.start}
          />
        </div>
      )}
      {summary && (
        <EndCard
          title={`${vocab.service ?? 'Layanan'} akhir`}
          verdict={summary.serviceAvg >= (pack.objectives?.find((o) => o.kind === 'service')?.value ?? 0.8) ? 'Pabrik memenuhi kebutuhan.' : 'Kebutuhan tidak terpenuhi.'}
          tone={summary.serviceAvg >= (pack.objectives?.find((o) => o.kind === 'service')?.value ?? 0.8) ? 'good' : 'bad'}
          rows={[
            { label: `${vocab.service ?? 'Layanan'} rata-rata`, value: `${Math.round(summary.serviceAvg * 100)}%` },
            { label: `${vocab.service ?? 'Layanan'} akhir`, value: `${Math.round(summary.service * 100)}%` },
            { label: vocab.budget ?? 'Anggaran', value: Math.round(summary.budget), tone: summary.budget < 0 ? 'bad' : null },
            { label: 'Guncangan · kepanasan', value: `${summary.shocks} · ${summary.overheats}` },
          ]}
          objectives={objectives}
          onCommit={onComplete ? () => onComplete(outputOf(s)) : undefined}
          commitLabel={mode === 'arena' ? 'Tahan untuk kembali ke meja' : 'Tahan untuk menyimpan hasil'}
          onReplay={onReplay}
        />
      )}
    </div>
  );
}

const next = (share) => (share === 0 ? 0.5 : share === 0.5 ? 1 : 0);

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

function Motif({ motif, W, H }) {
  // a faint domain backdrop chosen by content from a fixed set
  if (motif === 'circuit')
    return (
      <g stroke="#ffffff" strokeOpacity="0.03" fill="none" pointerEvents="none">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${(i * 173) % W},${H} V${H - 60 - ((i * 37) % 120)} L${((i * 173) % W) + 40},${H - 100 - ((i * 37) % 120)} H${((i * 173) % W) + 120}`} />
        ))}
      </g>
    );
  if (motif === 'terrain')
    return (
      <g stroke="#ffffff" strokeOpacity="0.03" fill="none" pointerEvents="none">
        {[0.62, 0.74, 0.86].map((k, i) => (
          <path key={i} d={`M0,${H * k} C${W * 0.25},${H * (k - 0.08)} ${W * 0.5},${H * (k + 0.06)} ${W},${H * (k - 0.04)}`} />
        ))}
      </g>
    );
  return null;
}

function BypassLoop({ r, share, color }) {
  return (
    <g pointerEvents="none">
      <path d={r.d} stroke="#2a3038" strokeWidth={6 + share * 6} fill="none" strokeLinejoin="round" />
      <path d={r.d} stroke={color} strokeOpacity="0.35" strokeWidth={2 + share * 3} fill="none" strokeDasharray="6 4" strokeLinejoin="round" />
      <g transform={`translate(${r.mid.x},${r.mid.y})`}>
        <rect x="-26" y="-10" width="52" height="18" rx="9" fill="var(--th-bg)" stroke="var(--warn)" strokeOpacity="0.7" />
        <text textAnchor="middle" y="3.5" className="mod-mono" fontSize="9.5" fill="var(--warn)">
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
      <circle r="11" fill="var(--th-bg)" stroke={share > 0 ? 'var(--warn)' : color} strokeWidth="1.6" />
      <text textAnchor="middle" y="4" className="mod-mono" fontSize="12" fill={share > 0 ? 'var(--warn)' : color}>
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
        <circle r={R} fill="rgba(11,14,18,0.9)" stroke="#2b323b" strokeWidth="6" />
        {/* sweet spots near the end of each third */}
        {[0, 1, 2].map((i) => (
          <circle key={i} r={R} fill="none" stroke="#f0c35a" strokeOpacity="0.45" strokeWidth="6" strokeDasharray={`${c * 0.073} ${c}`} strokeDashoffset={-c * (i / 3 + 0.26)} transform="rotate(-90)" />
        ))}
        <circle r={R} fill="none" stroke={sweet ? '#f0c35a' : level >= 3 ? 'var(--bad)' : 'var(--warn)'} strokeWidth="6" strokeDasharray={`${rev.prog * c} ${c}`} transform="rotate(-90)" strokeLinecap="round" />
        <text textAnchor="middle" y="6" className="mod-mono" fontSize="18" fill={sweet ? '#f0c35a' : '#e8ecf0'}>
          ×{Math.min(3, Math.round(rev.prog * 3))}
        </text>
      </svg>
      <div className="text-center mod-mono text-[9.5px]" style={{ color: sweet ? '#f0c35a' : 'var(--th-text-3)' }}>
        {sweet ? 'LEPAS SEKARANG' : 'tahan…'}
      </div>
    </div>
  );
}

function ServiceGauge({ s, target, label, ghost }) {
  const v = s.metrics.service || 0;
  const tone = v >= (target ?? 0.8) ? 'var(--good)' : v >= 0.5 ? 'var(--warn)' : 'var(--bad)';
  return (
    <div className="min-w-[180px] flex-1 max-w-[320px]">
      <div className="flex items-baseline justify-between">
        <span className="mod-cap">{label}</span>
        <span className="mod-mono text-[20px] font-medium" style={{ color: tone }}>
          {Math.round(v * 100)}%
          {ghost != null && (
            <span className="text-[12px] ml-1.5" style={{ color: 'var(--ghost)' }}>
              → {Math.round(ghost * 100)}%
            </span>
          )}
        </span>
      </div>
      <div className="relative mt-1 h-[6px] rounded-sm overflow-hidden" style={{ background: 'var(--th-edge)' }}>
        <div className="h-full" style={{ width: `${v * 100}%`, background: tone, transition: 'width 0.6s' }} />
        {ghost != null && <div className="absolute top-0 bottom-0 w-[2px]" style={{ left: `${ghost * 100}%`, background: 'var(--ghost)' }} />}
        {target && <div className="absolute top-[-2px] bottom-[-2px] w-[2px]" style={{ left: `${target * 100}%`, background: 'var(--th-text)' }} />}
      </div>
    </div>
  );
}

function Metric({ label, value, unit, tone }) {
  return (
    <div className="leading-none">
      <div className="mod-cap">{label}</div>
      <div className="mod-mono text-[16px] mt-1" style={{ color: tone === 'bad' ? 'var(--bad)' : 'var(--th-text)' }}>
        {value}
        {unit && (
          <span className="text-[10.5px] ml-1" style={{ color: 'var(--th-text-3)' }}>
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

function PlantLegend({ pack }) {
  return (
    <div className="rounded-lg px-3 py-2 text-[11px] grid gap-1.5" style={{ background: 'var(--th-panel-2)', border: '1px solid var(--th-edge)', color: 'var(--th-text-2)' }}>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {(pack.flows ?? []).map((f) => (
          <span key={f.id} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: FLOW_SLOTS[f.slot ?? 0] }} />
            {f.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2.5 rotate-12" style={{ background: 'rgba(150,145,135,0.85)' }} />
          butir kotor = kurang murni
        </span>
      </div>
      <div style={{ color: 'var(--th-text-3)' }}>Tebal pipa = kapasitas · isi = volume · laju butir = kecepatan</div>
    </div>
  );
}

function PlantObjectives({ objectives }) {
  return (
    <div className="grid gap-1.5">
      <div className="mod-cap">Sasaran</div>
      {objectives.map((o) => (
        <div key={o.id}>
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="mod-mono text-[11px]" style={{ color: o.done ? 'var(--good)' : o.failed ? 'var(--bad)' : 'var(--th-text-3)' }}>
              {o.done ? '✓' : o.failed ? '✕' : '○'}
            </span>
            {o.label}
          </div>
          <div className="ml-5 mt-1 h-[3px] rounded-full overflow-hidden" style={{ background: 'var(--th-edge)' }}>
            <div className="h-full" style={{ width: `${(o.progress ?? 0) * 100}%`, background: o.done ? 'var(--good)' : o.failed ? 'var(--bad)' : 'var(--th-text-3)' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function ScriptStrip({ pack, s }) {
  const W = 260;
  const X = (t) => (t / s.duration) * W;
  const H = 30;
  const Y = (v) => H - v * H;
  const line = s.hist.map((h, i) => `${i ? 'L' : 'M'}${X(h.t).toFixed(1)},${Y(h.service).toFixed(1)}`).join(' ');
  const upcoming = s.script.find((e) => e.announced && !e.done);
  return (
    <div className="ml-auto flex items-center gap-3 flex-none">
      {upcoming && (
        <div className="text-[11.5px] max-w-[220px] leading-snug hidden xl:block" style={{ color: 'var(--warn)' }}>
          ▲ {clockLabel(pack.clock, upcoming.t)} · {upcoming.text ?? upcoming.warnText}
        </div>
      )}
      <svg width={W} height={H + 10} aria-label="Layanan dari waktu ke waktu">
        <rect x="0" y="0" width={W} height={H} fill="rgba(255,255,255,0.02)" />
        <rect x="0" y="0" width={X(s.t)} height={H} fill="rgba(255,255,255,0.03)" />
        {s.script.map((e) => (
          <line key={e.key} x1={X(e.t)} x2={X(e.t)} y1="0" y2={H} stroke={e.done ? '#383e47' : e.announced ? 'var(--warn)' : '#262c34'} strokeDasharray="2 2" />
        ))}
        {s.hist.length > 1 && <path d={line} fill="none" stroke="var(--good)" strokeWidth="1.5" />}
        <line x1={X(s.t)} x2={X(s.t)} y1="0" y2={H} stroke="#e8ecf0" />
        <text x="0" y={H + 9} className="mod-mono" fontSize="8.5" fill="#4f5967">
          {clockLabel(pack.clock, 0)}
        </text>
        <text x={W} y={H + 9} textAnchor="end" className="mod-mono" fontSize="8.5" fill="#4f5967">
          {clockLabel(pack.clock, s.duration)}
        </text>
      </svg>
    </div>
  );
}

function Seg({ value, options, onPick, onHover }) {
  return (
    <div className="flex rounded-md overflow-hidden" style={{ border: '1px solid var(--th-edge-2)' }} onPointerLeave={() => onHover?.(null)}>
      {options.map((o) => (
        <button key={o.v} onClick={() => onPick(o.v)} onPointerEnter={() => onHover?.(o.v)} className="flex-1 h-7 mod-mono text-[11px]" style={{ background: value === o.v ? 'var(--th-text)' : 'transparent', color: value === o.v ? 'var(--th-bg)' : 'var(--th-text-2)' }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function PlantInspector({ pack, s, node, pipe, act, onClose, setGhost }) {
  const vocab = pack.vocab ?? {};
  const N = (id) => s.nodes[id]?.name ?? id;
  if (pipe) {
    const bend = canBend(s, pipe.id);
    const shock = shockOf(s, pipe.id);
    return (
      <div className="grid gap-3">
        <Head title={`${N(pipe.from)} → ${N(pipe.to)}`} sub="Pipa" onClose={onClose} />
        <div className="grid grid-cols-3 gap-1.5">
          <Stat label={vocab.volume ?? 'Volume'} value={pipe.flow.toFixed(1)} />
          <Stat label={vocab.velocity ?? 'Kecepatan'} value={`×${pipe.vel.toFixed(2)}`} />
          <Stat label={vocab.purity ?? 'Kemurnian'} value={`${Math.round((pipe.pur ?? 0) * 100)}%`} />
          <Stat label="Kapasitas" value={Math.round(pipeCapacity(pipe))} />
          <Stat label="Tekanan" value={`${Math.round((pipe.pressure ?? 0) * 100)}%`} tone={pipe.pressure > 0.3 ? 'warn' : null} />
          <Stat label="Panas" value={Math.round(pipe.heat)} tone={pipe.heat > 60 ? 'bad' : null} />
        </div>
        <Field label={`Katup · ${Math.round(pipe.weight * 100)}%`} hint="Menutup katup perlahan = aliran surut tanpa guncangan.">
          <input type="range" min="0" max="100" value={Math.round(pipe.weight * 100)} onChange={(e) => act({ type: 'valve', pipe: pipe.id, weight: Number(e.target.value) / 100 })} className="w-full accent-[#d3d8de]" aria-label="Katup" />
        </Field>
        <Field label={`${vocab.verbs?.overclock ?? 'Overclock'}`} hint="Atau tahan pipa di peta dan lepas di zona emas.">
          <Seg value={pipe.oc} options={[0, 1, 2, 3].map((v) => ({ v, label: v ? `×${v}` : 'mati' }))} onPick={(v) => act({ type: 'overclock', pipe: pipe.id, level: v })} onHover={(v) => setGhost(v == null ? null : { type: 'overclock', pipe: pipe.id, level: v })} />
        </Field>
        {bend.ok && (
          <Field label={`${vocab.verbs?.bend ?? 'Bypass'} ${N(bend.skip)}`} hint="+kecepatan, −kemurnian. Biru putus-putus di jendela = ramalannya.">
            <Seg value={pipe.bypassShare} options={[0, 0.5, 1].map((v) => ({ v, label: `${v * 100}%` }))} onPick={(v) => act({ type: 'bend', pipe: pipe.id, share: v })} onHover={(v) => setGhost(v == null ? null : { type: 'bend', pipe: pipe.id, share: v })} />
          </Field>
        )}
        <button className="mod-btn" onClick={() => act({ type: 'disconnect', pipe: pipe.id })} style={shock > 2 ? { borderColor: 'var(--bad)', color: '#ffb4a0' } : undefined}>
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
          <div className="grid grid-cols-3 gap-1.5">
            <Stat label="Butuh" value={`${n.need.rate}`} />
            <Stat label="Tiba" value={n.got.vol.toFixed(1)} tone={n.got.vol < n.need.rate * 0.85 ? 'warn' : null} />
            <Stat label="Puas" value={`${Math.round((n.sat ?? 0) * 100)}%`} />
            <Stat label={`min ${vocab.velocity ?? 'kec.'}`} value={(n.need.speed ?? 0).toFixed(2)} />
            <Stat label="tiba" value={n.got.vel.toFixed(2)} tone={n.got.vel < (n.need.speed ?? 0) ? 'warn' : null} />
            <Stat label={`min ${vocab.purity ?? 'murni'}`} value={`${Math.round((n.need.purity ?? 0) * 100)}%`} />
          </div>
          <p className="text-[12px] leading-snug" style={{ color: 'var(--th-text-2)' }}>
            {n.got.vel < (n.need.speed ?? 0) && 'Terlalu lambat: overclock pipa masuk atau bypass satu tahap. '}
            {n.got.pur < (n.need.purity ?? 0) && 'Kurang murni: sisipkan proses di jalurnya atau kurangi bypass/overclock. '}
            {n.got.vol < n.need.rate * 0.85 && 'Kurang volume: sambungkan sumber lain atau buka katup. '}
            {n.inBox && 'Di dalam kotak. Pertahankan.'}
          </p>
          {s.future[n.id] && (
            <p className="text-[12px] rounded-md px-2.5 py-2" style={{ background: 'rgba(255,194,75,0.08)', color: 'var(--warn)' }}>
              Kotak akan bergeser pada {clockLabel(pack.clock, s.future[n.id].at)}.
            </p>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            <Stat label="Lewat" value={Math.round(throughputOf(n))} />
            <Stat label={n.role === 'buffer' ? 'Isi' : 'Antre'} value={n.role === 'buffer' ? `${Math.round((n.stock.vol / storageOf(n)) * 100)}%` : n.stock.vol.toFixed(0)} />
            <Stat label={vocab.purity ?? 'Murni'} value={`${Math.round((n.stock.pur ?? 0) * 100)}%`} />
            {n.reserve != null && <Stat label="Cadangan" value={Math.round(n.reserve)} tone={n.reserve < (n.reserve0 ?? 1) * 0.2 ? 'bad' : null} />}
            {n.role === 'transformer' && <Stat label="Pembersihan" value={`+${Math.round((n.gain ?? 0) * 100)}%`} />}
            <Stat label="Panas" value={Math.round(n.heat)} tone={n.heat > 60 ? 'bad' : null} />
          </div>
          {['source', 'transformer', 'relay', 'buffer'].includes(n.role) && (
            <Field label={vocab.verbs?.overclock ?? 'Overclock'} hint="Atau tahan node di peta.">
              <Seg value={n.oc} options={[0, 1, 2, 3].map((v) => ({ v, label: v ? `×${v}` : 'mati' }))} onPick={(v) => act({ type: 'overclock', node: n.id, level: v })} onHover={(v) => setGhost(v == null ? null : { type: 'overclock', node: n.id, level: v })} />
            </Field>
          )}
          {outs.length > 1 && (
            <Field label="Pembagi aliran" hint="Geser untuk membagi keluaran antar pipa.">
              <div className="grid gap-1.5">
                {outs.map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-[12px]">
                    <span className="w-[96px] truncate" style={{ color: 'var(--th-text-2)' }}>
                      → {N(p.to)}
                    </span>
                    <input type="range" min="0" max="100" value={Math.round(p.weight * 100)} onChange={(e) => act({ type: 'valve', pipe: p.id, weight: Number(e.target.value) / 100 })} className="flex-1 accent-[#d3d8de]" />
                    <span className="mod-mono text-[10.5px] w-8 text-right">{Math.round(p.weight * 100)}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}
        </>
      )}
      <p className="text-[11.5px]" style={{ color: 'var(--th-text-3)' }}>
        <GitBranch className="inline h-3 w-3 mr-1" />
        Tarik dari port kanan untuk menambah pipa.
      </p>
    </div>
  );
}

function Head({ title, sub, onClose }) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[16px] font-semibold leading-tight truncate">{title}</div>
        <div className="mod-cap mt-1 normal-case tracking-normal text-[11.5px]" style={{ letterSpacing: 0 }}>
          {sub}
        </div>
      </div>
      <button className="mod-icon h-7 w-7 flex-none" onClick={onClose} aria-label="Tutup">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-md px-2 py-1.5" style={{ background: 'var(--th-panel-2)' }}>
      <div className="mod-cap text-[9px] truncate">{label}</div>
      <div className="mod-mono text-[14px] mt-0.5" style={{ color: tone === 'bad' ? 'var(--bad)' : tone === 'warn' ? 'var(--warn)' : 'var(--th-text)' }}>
        {value}
      </div>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div>
      <div className="mod-cap mb-1.5">{label}</div>
      {children}
      {hint && (
        <p className="mt-1 text-[11px] leading-snug" style={{ color: 'var(--th-text-3)' }}>
          {hint}
        </p>
      )}
    </div>
  );
}
