// PLATFORM · Flow — "Bengkel Mesin" (the living workshop).
//
// Confluence primitive: nodes + connections + constraints → user modifies
// structure → system evaluates structure. The structure is a small machine
// on a warm diorama floor; the platform lays it out, so the user only ever
// works on RELATIONSHIPS:
//   drag from a station's ⊕ nozzle → wire to another station      (connect)
//   drag a station onto a pipe     → it is spliced in there        (reorder)
//   drag a part from the tray      → onto a pipe / station / floor (add_node)
//   slash across a pipe            → it is cut                     (disconnect)
//   tap a station / pipe           → inspector: retype, remove, edge type
// While anything is in the hand, the ghost forecast says what will arrive at
// every output and how the test score moves. "Uji jalan" pulls the lever: a
// flow front runs through the pipes layer by layer, stations light up,
// jams pile crates, blockers spark, outputs fill — then the lamps settle.
// Flow as OUTPUT (parameters.mode = 'output'): the structure is read-only, the
// user can still run it; if editable it can be taken over and becomes INPUT.
//
// Props: { pack, mode: 'lab'|'arena'|'dock', onComplete, onReplay, onChange, onPreview }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Play, RotateCcw, Undo2, Hand, PencilRuler, Scissors, MousePointerClick, Cable, Lock } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import * as E from './engine';
import { layoutFlow, routeEdges, distToRoute, crosses, ports, pointAt } from './layout';
import { Station, Link, QueuePile, C, FOOT } from './Stations';
import { Lamps, Tray, Inspector } from './Panels';
import './flow.css';

const STEP = 0.46; // seconds per layer when the flow front runs
const SNAP = 74; // wire snapping radius (svg units)

/* ── layout tween: stations glide to their new place after each edit ──── */

function useTween(L, off) {
  const [shown, setShown] = useState(L);
  const cur = useRef(L);
  useEffect(() => {
    const from = cur.current;
    if (off || from.orient !== L.orient) {
      cur.current = L;
      setShown(L);
      return undefined;
    }
    const t0 = performance.now();
    let raf;
    const lerp = (x, y, k) => x + (y - x) * k;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 420);
      const e = 1 - Math.pow(1 - k, 3);
      const pos = {};
      for (const id in L.pos) {
        const b = L.pos[id];
        const a = from.pos[id] ?? b;
        const u = lerp(a.u, b.u, e);
        const v = lerp(a.v, b.v, e);
        pos[id] = { ...b, u, v, ...(L.orient === 'h' ? { x: u, y: v } : { x: v, y: u }) };
      }
      const frame = { ...L, pos, W: lerp(from.W, L.W, e), H: lerp(from.H, L.H, e), Wv: lerp(from.Wv, L.Wv, e), Wu: lerp(from.Wu, L.Wu, e) };
      cur.current = frame;
      setShown(frame);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [L, off]);
  return shown;
}

function useWidth(ref, fallback) {
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([en]) => setW(Math.round(en.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

const PAD = 14;

export default function FlowSurface({ pack, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const m = useMemo(() => E.normalize(pack), [pack]);
  const reduce = useReducedMotion();
  const dock = mode === 'dock';

  const [hist, setHist] = useState(() => ({ g: m.graph, log: [], past: [], ver: 0 }));
  const { g, log, ver } = hist;
  const [editing, setEditing] = useState(m.mode === 'input' && m.editable);
  const [run, setRun] = useState({ phase: 'idle', ver: -1, t: 0 });
  const [sel, setSel] = useState(null);
  const [drag, setDrag] = useState(null);
  const [trail, setTrail] = useState(null);
  const [sparks, setSparks] = useState([]);
  const [shake, setShake] = useState(null);
  const [toast, setToast] = useState(null);
  const [armed, setArmed] = useState(null);
  const [focus, setFocus] = useState(null);
  const [done, setDone] = useState(false);
  const [say, setSay] = useState('');

  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const width = useWidth(wrapRef, typeof window !== 'undefined' ? Math.min(window.innerWidth, 900) : 900);
  const orient = width < 620 ? 'v' : 'h';

  /* analysis of the current structure */
  const a = useMemo(() => E.analyze(g), [g]);
  const ran = run.phase === 'done' && run.ver === ver;
  const running = run.phase === 'running' && run.ver === ver;
  const ev = useMemo(() => E.evaluate(m, g, a, ran), [m, g, a, ran]);
  const evForecast = useMemo(() => E.evaluate(m, g, a, true), [m, g, a]);
  const spent = E.spentOf(g);

  /* layout (target) + tween (shown) */
  const orderRef = useRef({});
  const L = useMemo(() => {
    const L0 = layoutFlow(g, orient, orderRef.current);
    if (orient !== 'h' || L0.layers.length < 3) return L0;
    // long chains: tighten the yards so stations stay legible (≥ ~0.8×)
    const avail = width / 0.9 - PAD * 2 - L0.S.PU * 2;
    const sp = Math.max(158, Math.min(L0.S.L, avail / (L0.layers.length - 1)));
    return sp < L0.S.L - 1 ? layoutFlow(g, orient, orderRef.current, { L: sp }) : L0;
  }, [g, orient, width]);
  useEffect(() => {
    orderRef.current = L.order;
  }, [L]);
  const S = useTween(L, reduce);
  const R = useMemo(() => routeEdges(g, S), [g, S]);
  // never blow stations up on a narrow screen: the board keeps a minimum width
  const minW = orient === 'v' ? 440 : 760;
  const extra = Math.max(0, minW - (S.W + PAD * 2));
  const vb = { x: -PAD - extra / 2, y: -PAD - (orient === 'h' ? 26 : 30), w: S.W + PAD * 2 + extra, h: S.H + PAD * 2 + (orient === 'h' ? 26 : 30) };
  const svgW = Math.max(width, Math.round(vb.w * (orient === 'h' ? 0.8 : 0.7)));
  const k = svgW / vb.w;

  /* ── runtime: the flow front ─────────────────────────────────────── */
  useEffect(() => {
    if (run.phase !== 'running') return undefined;
    const t0 = performance.now() - run.t * 1000;
    const maxLayer = Math.max(0, ...Object.values(L.pos).map((p) => p.layer));
    const end = reduce ? 0.05 : maxLayer * STEP + 0.45;
    let last = -1;
    let raf;
    const tick = (now) => {
      const t = (now - t0) / 1000;
      const layer = Math.floor(t / STEP);
      if (layer !== last && layer <= maxLayer && !reduce) {
        last = layer;
        sfx.tick();
      }
      if (t >= end) {
        setRun((r) => ({ ...r, phase: 'done', t: end }));
        return;
      }
      setRun((r) => ({ ...r, t }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.phase, run.ver]);

  const verdictRef = useRef(-1);
  useEffect(() => {
    if (!ran || verdictRef.current === ver) return;
    verdictRef.current = ver;
    const bad = ev.checks.filter((c) => !c.ok);
    if (ev.pass) {
      sfx.lights();
      setTimeout(() => sfx.stamp(), 220);
      haptic([10, 30, 10, 30, 40]);
    } else {
      if (a.totals.lost > 0) sfx.spark();
      setTimeout(() => sfx.down(), 120);
      haptic([30, 50, 30]);
    }
    setSay(ev.pass ? `Uji jalan: ${m.messages.pass ?? 'mesin bekerja'}. Skor ${Math.round(ev.score * 100)}%.` : `Uji jalan: ${bad.length} masalah. ${bad.map((c) => c.label).join('; ')}.`);
    // the lamps settle and the workshop says how the run went, once per tested
    // structure (voice plan: content.messages.pass / fail, narrator, P1); the
    // problem bubbles and the score stay text
    const line = ev.pass ? m.messages.pass : m.messages.fail;
    if (typeof line === 'string') voice.say(line, { by: 'narrator', pri: 1, delay: 280 });
  }, [ran, ver, ev, a, m]);

  const arrive = useCallback((id) => (L.pos[id]?.layer ?? 0) * (reduce ? 0 : STEP), [L, reduce]);
  const powered = (id) => ran || (running && run.t >= arrive(id));
  const fillOf = (e) => {
    if (ran) return 1;
    if (!running) return 0;
    const t0 = arrive(e.from);
    const t1 = Math.max(t0 + STEP * 0.6, arrive(e.to));
    return Math.max(0, Math.min(1, (run.t - t0) / (t1 - t0)));
  };

  /* ── output ──────────────────────────────────────────────────────── */
  const finalMode = editing ? 'input' : m.mode;
  const outputOf = useCallback(
    (gg, partial) => {
      const aa = gg === g ? a : E.analyze(gg);
      const ee = gg === g ? ev : E.evaluate(m, gg, aa, true);
      const out = E.buildOutput(m, gg, log, aa, ee, { mode: finalMode, partial });
      if (dock) out.canvas_state = { nodes: out.action_data.nodes, edges: out.action_data.edges, viewport: { x: 0, y: 0, zoom: 1 } };
      return out;
    },
    [g, a, ev, m, log, finalMode, dock],
  );
  useEffect(() => {
    if (!onChange) return;
    onChange(outputOf(g, !ran));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ver, ran, editing]);

  /* ── feedback helpers ────────────────────────────────────────────── */
  const spark = (p, tone = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setSparks((s) => [...s, { id, ...p, tone }]);
    setTimeout(() => setSparks((s) => s.filter((x) => x.id !== id)), 760);
  };
  const reject = (why, at, nodeId) => {
    sfx.thud();
    haptic([20, 40, 20]);
    if (at) spark(at, 'bad');
    if (nodeId) {
      setShake(nodeId);
      setTimeout(() => setShake(null), 420);
    }
    if (why) {
      setToast({ t: why, tone: 'bad', k: Date.now() });
      setSay(why);
    }
  };
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const apply = (res, { at, msg, select } = {}) => {
    if (!res || res.error != null) {
      reject(res?.error, at);
      return false;
    }
    setHist((h) => ({ g: res.g, log: res.op ? [...h.log, res.op] : h.log, past: [...h.past, { g: h.g, log: h.log }].slice(-40), ver: h.ver + 1 }));
    if (at) spark(at, 'ok');
    if (msg) {
      setToast({ t: msg, tone: 'ok', k: Date.now() });
      setSay(msg);
    }
    setSel(select ?? null);
    setArmed(null);
    return true;
  };
  const undo = () => {
    if (!hist.past.length) return;
    sfx.whoosh();
    setHist((h) => {
      const p = h.past[h.past.length - 1];
      return { g: p.g, log: p.log, past: h.past.slice(0, -1), ver: h.ver + 1 };
    });
    setSel(null);
    setArmed(null);
  };
  const reset = () => {
    if (!hist.past.length) return;
    sfx.whoosh();
    setHist((h) => ({ g: m.graph, log: [], past: [...h.past, { g: h.g, log: h.log }], ver: h.ver + 1 }));
    setSel(null);
    setArmed(null);
  };
  const startRun = () => {
    if (running || done) return;
    sfx.power();
    haptic(16);
    setSel(null);
    setArmed(null);
    setRun({ phase: 'running', ver, t: 0 });
  };
  const takeOver = () => {
    sfx.lift();
    haptic(10);
    setEditing(true);
    setSay('Struktur diambil alih: sekarang bisa diubah.');
    setToast({ t: 'Kamu memegang kendali — ubah strukturnya', tone: 'ok', k: Date.now() });
  };

  const nameOf = (id) => g.nodes.find((n) => n.id === id)?.label ?? id;

  /* ── operations (shared by gestures, taps and keys) ──────────────── */
  const ops = {
    connect: (from, to, at) => apply(E.connect(m, g, from, to), { at, msg: `${nameOf(from)} → ${nameOf(to)} tersambung` }),
    move: (id, edgeId, at) => apply(E.moveNode(g, id, edgeId), { at, msg: `${nameOf(id)} disisipkan`, select: { kind: 'node', id } }),
    add: (part, where, at) => {
      const r = E.addNode(m, g, part, where);
      return apply(r, { at, msg: `${part.label} dipasang`, select: r.node ? { kind: 'node', id: r.node.id } : null });
    },
    cut: (id, at) => {
      const e = g.edges.find((x) => x.id === id);
      const ok = apply(E.disconnect(g, id), { at, msg: e ? `${nameOf(e.from)} ✕ ${nameOf(e.to)} diputus` : undefined });
      if (ok) {
        sfx.spark();
        haptic([8, 20, 8]);
      }
      return ok;
    },
    remove: (id) => {
      const n = g.nodes.find((x) => x.id === id);
      const ok = apply(E.removeNode(g, id), { msg: `${n?.label} dilepas` });
      if (ok) sfx.whoosh();
      return ok;
    },
    retype: (id, type) => apply(E.retype(g, id, type), { msg: `${nameOf(id)} → ${m.typeLabel(type)}`, select: { kind: 'node', id } }),
    edgeType: (id, type) => apply(E.setEdgeType(g, id, type), { msg: `Sambungan → ${m.edgeLabel(type)}`, select: { kind: 'edge', id } }),
  };

  /* ── geometry helpers ────────────────────────────────────────────── */
  const toSvg = (cx, cy) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  };
  const inBoard = (p) => p.x > vb.x && p.x < vb.x + vb.w && p.y > vb.y && p.y < vb.y + vb.h;
  const nodeAt = (p, { except, radius } = {}) => {
    let best = null;
    let bd = Infinity;
    for (const n of g.nodes) {
      if (n.id === except) continue;
      const q = S.pos[n.id];
      if (!q) continue;
      const inside = p.x > q.x + FOOT[0] - 12 && p.x < q.x + FOOT[2] + 12 && p.y > q.y + FOOT[1] - 12 && p.y < q.y + FOOT[3] + 34;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if ((inside || (radius && d < radius)) && d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  };
  const edgeAt = (p, { except, tol = 18 } = {}) => {
    let best = null;
    let bd = tol;
    for (const e of g.edges) {
      if (except && (e.from === except || e.to === except)) continue;
      const r = R[e.id];
      if (!r) continue;
      const d = distToRoute(r, p);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  };

  /* resolve what a gesture would do at point p (ghost forecast) */
  const resolve = (G, p) => {
    const base = { kind: G.t, p, from: G.from, id: G.id, part: G.part };
    if (G.t === 'wire') {
      const t = nodeAt(p, { except: G.from, radius: SNAP });
      if (!t) return { ...base, label: 'Tarik ke stasiun tujuan' };
      const c = E.canConnect(m, g, G.from, t.id);
      const pr = ports(S, t.id);
      if (!c.ok) return { ...base, target: { kind: 'node', id: t.id }, snap: pr?.in, ok: false, why: c.why };
      const r = E.connect(m, g, G.from, t.id);
      return { ...base, target: { kind: 'node', id: t.id }, snap: pr?.in, ok: true, g2: r.g, label: `Sambung ke ${t.label}` };
    }
    if (G.t === 'node') {
      const e = edgeAt(p, { except: G.id, tol: 22 });
      if (e) {
        const r = E.moveNode(g, G.id, e.id);
        if (r.error != null) return { ...base, target: { kind: 'edge', id: e.id }, ok: false, why: r.error || 'Tidak bisa di sini' };
        return { ...base, target: { kind: 'edge', id: e.id }, ok: true, g2: r.g, label: `Sisipkan di ${nameOf(e.from)} → ${nameOf(e.to)}` };
      }
      const t = nodeAt(p, { except: G.id });
      if (t) {
        const r = E.connect(m, g, G.id, t.id);
        if (r.error != null) return { ...base, target: { kind: 'node', id: t.id }, ok: false, why: r.error };
        return { ...base, target: { kind: 'node', id: t.id }, ok: true, g2: r.g, label: `Sambung ke ${t.label}` };
      }
      return { ...base, label: 'Lepas di atas pipa untuk menyisipkan' };
    }
    if (G.t === 'part') {
      if (!inBoard(p)) return { ...base, label: 'Seret ke papan' };
      const e = edgeAt(p, { tol: 22 });
      const t = e ? null : nodeAt(p);
      const where = e ? { edge: e.id } : t ? { after: t.id } : {};
      const r = E.addNode(m, g, G.part, where);
      const target = e ? { kind: 'edge', id: e.id } : t ? { kind: 'node', id: t.id } : { kind: 'floor' };
      if (r.error != null) return { ...base, target, ok: false, why: r.error || 'Tidak bisa di sini' };
      return {
        ...base,
        target,
        ok: true,
        g2: r.g,
        res: r,
        label: e ? `Sisipkan di ${nameOf(e.from)} → ${nameOf(e.to)}` : t ? `Pasang setelah ${t.label}` : 'Taruh lepas di lantai',
      };
    }
    return base;
  };

  /* ── gestures: one pointer pipeline, window-level while held ──────── */
  const gest = useRef(null);
  const H = useRef({});
  const onMove = useCallback((e) => H.current.move?.(e), []);
  const onUp = useCallback((e) => H.current.up?.(e), []);
  const onCancel = useCallback((e) => H.current.cancel?.(e), []);
  const detach = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
  };
  const attach = () => {
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };
  useEffect(() => detach, []); // eslint-disable-line react-hooks/exhaustive-deps

  // gentle auto-scroll when a drag nears the edge of the scrolling page
  const autoRef = useRef(null);
  useEffect(() => {
    if (!drag) return undefined;
    const sc = wrapRef.current?.closest('.xp-scroll');
    if (!sc) return undefined;
    let raf;
    let inside = false; // a drag that starts in the footer tray must not scroll the board away
    const loop = () => {
      const c = autoRef.current;
      if (c) {
        const r = sc.getBoundingClientRect();
        if (c.y > r.top + 56 && c.y < r.bottom - 56) inside = true;
        if (inside && c.y > r.bottom - 56 && c.y < r.bottom + 8) sc.scrollTop += 9;
        else if (inside && c.y < r.top + 56) sc.scrollTop -= 9;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [!!drag]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = (e, G) => {
    if (done) return;
    e.stopPropagation();
    gest.current = { ...G, sx: e.clientX, sy: e.clientY, pid: e.pointerId };
    attach();
  };
  const onDownNode = (e, id) => {
    if (e.button > 0) return;
    begin(e, { t: 'pnode', id });
  };
  const onDownKnob = (e, id) => {
    if (e.button > 0 || !editing || done) return;
    e.preventDefault();
    begin(e, { t: 'wire', from: id });
    sfx.lift();
    haptic(6);
    const G = gest.current;
    setDrag(resolve(G, toSvg(e.clientX, e.clientY)));
  };
  const onDownPart = (e, part) => {
    if (e.button > 0 || !editing) return;
    begin(e, { t: 'ppart', part });
  };
  const onDownBg = (e) => {
    if (e.button > 0 || done) return;
    begin(e, { t: 'pbg', trail: [toSvg(e.clientX, e.clientY)] });
  };

  H.current.move = (e) => {
    const G = gest.current;
    if (!G) return;
    const p = toSvg(e.clientX, e.clientY);
    autoRef.current = { x: e.clientX, y: e.clientY };
    const far = Math.hypot(e.clientX - G.sx, e.clientY - G.sy) > 6;
    if (far) G.moved = true;
    if (G.t === 'pnode' && far) {
      const n = g.nodes.find((x) => x.id === G.id);
      if (!editing || n?.locked) {
        if (editing) reject(n?.locked ? 'Node ini dikunci AI' : null, null, G.id);
        G.t = 'none';
        return;
      }
      G.t = 'node';
      setSel(null);
      sfx.lift();
      haptic(8);
    }
    if (G.t === 'ppart' && far) {
      G.t = 'part';
      setArmed(null);
      sfx.lift();
      haptic(8);
    }
    if (G.t === 'pbg' && far && editing) G.t = 'slash';
    if (G.t === 'wire' || G.t === 'node' || G.t === 'part') {
      const r = resolve(G, p);
      const key = r.target ? `${r.target.kind}:${r.target.id}:${r.ok}` : '';
      if (key && key !== G.key) {
        sfx.tick();
        haptic(4);
      }
      G.key = key;
      setDrag(r);
      if (onPreview) onPreview(r.ok && r.g2 ? outputOf(r.g2, true) : null);
    }
    if (G.t === 'slash') {
      const prev = G.trail[G.trail.length - 1];
      G.trail = [...G.trail.slice(-14), p];
      for (const ed of g.edges) {
        if (G.cut?.includes(ed.id)) continue;
        const r = R[ed.id];
        if (!r) continue;
        const hit = crosses(r, prev, p);
        if (!hit) continue;
        G.cut = [...(G.cut ?? []), ed.id];
        if (ed.locked) reject('Sambungan ini dikunci AI', hit);
        else ops.cut(ed.id, hit);
        break; // one cut per frame; the graph changes underneath
      }
      setTrail(G.trail);
    }
  };
  H.current.up = (e) => {
    const G = gest.current;
    gest.current = null;
    autoRef.current = null;
    detach();
    if (!G) return;
    const p = toSvg(e.clientX, e.clientY);
    if (G.t === 'pnode') tapNode(G.id);
    else if (G.t === 'wire' && !G.moved) {
      // a tap on ⊕ (no drag) never wires to whatever happens to be near: it arms tap-to-connect
      setDrag(null);
      if (onPreview) onPreview(null);
      tapKnob(G.from);
    } else if (G.t === 'ppart') armPart(G.part);
    else if (G.t === 'pbg') tapFloor(p);
    else if (G.t === 'wire' || G.t === 'node' || G.t === 'part') {
      const r = resolve(G, p);
      setDrag(null);
      if (onPreview) onPreview(null);
      if (r.ok) {
        const at = r.snap ?? p;
        if (G.t === 'wire') ops.connect(G.from, r.target.id, at);
        else if (G.t === 'node') r.target.kind === 'edge' ? ops.move(G.id, r.target.id, at) : ops.connect(G.id, r.target.id, at);
        else ops.add(G.part, r.target.kind === 'edge' ? { edge: r.target.id } : r.target.kind === 'node' ? { after: r.target.id } : {}, at);
        sfx.drop();
        haptic(12);
      } else if (r.target && r.why) reject(r.why, p, G.t === 'node' ? G.id : null);
      else sfx.thud();
    }
    setTrail(null);
  };
  H.current.cancel = () => {
    gest.current = null;
    autoRef.current = null;
    detach();
    setDrag(null);
    setTrail(null);
    if (onPreview) onPreview(null);
  };

  /* taps (also the keyboard path) */
  const tapNode = (id) => {
    if (armed?.kind === 'move') {
      setArmed(null);
      return undefined;
    }
    if (armed?.kind === 'wire') {
      if (armed.from === id) return setArmed(null);
      const q = S.pos[id];
      ops.connect(armed.from, id, q ? { x: q.x, y: q.y } : null);
      return undefined;
    }
    if (armed?.kind === 'part') {
      const q = S.pos[id];
      ops.add(armed.part, { after: id }, q ? { x: q.x, y: q.y } : null);
      return undefined;
    }
    sfx.tick();
    setSel((s) => (s?.kind === 'node' && s.id === id ? null : { kind: 'node', id }));
    return undefined;
  };
  const tapKnob = (id) => {
    if (armed && !(armed.kind === 'wire' && armed.from === id)) return tapNode(id);
    if (armed) return setArmed(null);
    sfx.tick();
    setSel(null);
    setArmed({ kind: 'wire', from: id });
    setSay(`Menyambung dari ${nameOf(id)}: ketuk stasiun tujuan.`);
    return undefined;
  };
  const tapEdge = (id, at) => {
    if (armed?.kind === 'part') return ops.add(armed.part, { edge: id }, at);
    if (armed?.kind === 'move') return ops.move(armed.id, id, at);
    sfx.tick();
    setSel((s) => (s?.kind === 'edge' && s.id === id ? null : { kind: 'edge', id }));
    return undefined;
  };
  const tapFloor = (p) => {
    const e = edgeAt(p, { tol: 20 });
    if (e) return tapEdge(e.id, p);
    if (armed?.kind === 'part') return ops.add(armed.part, {}, p);
    if (armed?.kind === 'wire' || armed?.kind === 'move') return setArmed(null);
    setSel(null);
    return undefined;
  };
  const armPart = (part) => {
    const c = E.canAdd(m, g, part);
    if (!c.ok) return reject(c.why);
    sfx.tick();
    setSel(null);
    setArmed((x) => (x?.kind === 'part' && x.part.id === part.id ? null : { kind: 'part', part }));
    return undefined;
  };
  const onKeyNode = (e, id) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      tapNode(id);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && editing) {
      e.preventDefault();
      ops.remove(id);
    } else if ((e.key === 'c' || e.key === 'C') && editing) {
      setArmed({ kind: 'wire', from: id });
      setSay(`Menyambung dari ${nameOf(id)}: pilih stasiun tujuan lalu Enter.`);
    } else if ((e.key === 'm' || e.key === 'M') && editing) {
      setArmed({ kind: 'move', id });
      setSay(`Memindahkan ${nameOf(id)}: pilih pipa tujuan lalu Enter.`);
    } else if (e.key === 'Escape') {
      setArmed(null);
      setSel(null);
    }
  };
  const onKeyEdge = (e, id) => {
    const r = R[id];
    const at = r ? pointAt(r, r.len / 2) : null;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      tapEdge(id, at);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && editing) {
      e.preventDefault();
      ops.cut(id, at);
    } else if (e.key === 'Escape') {
      setArmed(null);
      setSel(null);
    }
  };
  const onKeyPart = (e, part) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      armPart(part);
      setSay(`${part.label} di tangan: pilih pipa atau stasiun lalu Enter.`);
    }
  };
  useEffect(() => {
    const k = (e) => {
      if (e.target?.closest?.('input,textarea')) return;
      if (e.key === 'Escape') {
        setArmed(null);
        setSel(null);
      }
      if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey) && editing) undo();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  /* ── ghost forecast of the thing in hand ─────────────────────────── */
  const ghost = useMemo(() => {
    if (!drag?.ok || !drag.g2) return null;
    const a2 = E.analyze(drag.g2);
    const e2 = E.evaluate(m, drag.g2, a2, true);
    return { a: a2, ev: e2 };
  }, [drag, m]);

  /* ── commit ──────────────────────────────────────────────────────── */
  const ready = ran && !done;
  const commit = useCallback(() => {
    if (!ran || done) return;
    const out = outputOf(g, false);
    setDone(true);
    sfx.commit();
    haptic([12, 40, 24]);
    setTimeout(() => onComplete?.(out), reduce ? 150 : 700);
  }, [ran, done, outputOf, g, onComplete, reduce]);

  /* ── derived view state ──────────────────────────────────────────── */
  const focusCheck = focus ? ev.checks.find((c) => c.id === focus) : null;
  const culprits = new Set(focusCheck && !focusCheck.ok ? focusCheck.culprits : []);
  const hasFocus = culprits.size > 0;
  const selNode = sel?.kind === 'node' ? sel.id : null;
  const selEdge = sel?.kind === 'edge' ? sel.id : null;
  const dragTarget = drag?.target;
  const unit = m.unit;

  const inspPlace = useMemo(() => {
    if (!sel) return null;
    let q;
    if (sel.kind === 'node') q = S.pos[sel.id];
    else if (R[sel.id]) q = pointAt(R[sel.id], R[sel.id].len / 2);
    if (!q) return null;
    const cardW = Math.min(290, width - 16);
    const left = Math.max(8, Math.min(svgW - cardW - 8, (q.x - vb.x) * k - cardW / 2));
    const yPx = (q.y - vb.y) * k;
    const hPx = vb.h * k;
    const below = yPx < hPx * 0.55;
    const style = below ? { left, width: cardW, top: yPx + (sel.kind === 'node' ? 62 : 16) * k + 6 } : { left, width: cardW, bottom: hPx - yPx + (sel.kind === 'node' ? 52 : 16) * k + 6 };
    return { style };
  }, [sel, S, R, width, svgW, k, vb.x, vb.y, vb.h]);

  const verdict = ran ? (ev.pass ? 'pass' : 'fail') : null;
  const badCount = ev.checks.filter((c) => c.known && !c.ok).length;

  /* ── the board ───────────────────────────────────────────────────── */
  const layers = L.layers.length;
  const zone = (i) => (i === 0 ? m.typeLabel('source') : i === layers - 1 ? m.typeLabel('output') : `Tahap ${i}`);
  const board = (
    <div ref={wrapRef} className={`flow-wrap ${done ? 'is-done' : ''} ${editing ? 'is-edit' : 'is-read'}`}>
      <div className="flow-strip">
        <span className={`flow-modechip ${editing ? 'is-edit' : ''}`}>
          {editing ? <PencilRuler className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {editing ? (m.mode === 'output' ? 'Diambil alih · bisa diubah' : 'Struktur bisa diubah') : 'Struktur dari AI · hanya lihat'}
        </span>
        {editing && (
          <span className="flow-grammar">
            <span>
              <Cable className="h-3 w-3" /> tarik ⊕ = sambung
            </span>
            <span>
              <Hand className="h-3 w-3" /> seret stasiun ke pipa = sisip
            </span>
            <span>
              <Scissors className="h-3 w-3" /> gores pipa = putus
            </span>
            <span>
              <MousePointerClick className="h-3 w-3" /> ketuk = detail
            </span>
          </span>
        )}
      </div>
      <div className="flow-field">
        <svg
          ref={svgRef}
          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
          width={svgW > width ? svgW : '100%'}
          className="flow-svg"
          onPointerDown={onDownBg}
          role="group"
          aria-label={`Diagram alur: ${g.nodes.length} stasiun, ${g.edges.length} sambungan`}
          style={{ touchAction: drag ? 'none' : 'pan-y' }}
        >
          <defs>
            <radialGradient id="flow-floor" cx="50%" cy="40%" r="75%">
              <stop offset="0%" stopColor="#332c27" />
              <stop offset="100%" stopColor="#1d1916" />
            </radialGradient>
            <pattern id="flow-dots" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="11" cy="11" r="0.9" fill="rgba(237,232,221,0.07)" />
            </pattern>
          </defs>
          <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} rx={18} fill="url(#flow-floor)" />
          <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} rx={18} fill="url(#flow-dots)" />
          {/* yards per layer */}
          {L.layers.map((_, i) => {
            const u0 = S.S.PU + i * S.S.L - S.S.L / 2 + 6;
            const span = S.S.L - 12;
            const rect = orient === 'h' ? { x: u0, y: vb.y + 8, width: span, height: vb.h - 16 } : { x: vb.x + 8, y: u0, width: vb.w - 16, height: span };
            const lab = orient === 'h' ? { x: u0 + span / 2, y: vb.y + 22 } : { x: vb.x + 18, y: u0 + 14 };
            return (
              <g key={i} pointerEvents="none">
                <rect {...rect} rx={14} fill={i % 2 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.08)'} />
                <text {...lab} textAnchor={orient === 'h' ? 'middle' : 'start'} className="mod-mono" fontSize="10" letterSpacing="1.6" fill="rgba(237,232,221,0.32)">
                  {zone(i).toUpperCase()}
                </text>
              </g>
            );
          })}

          {/* links */}
          {g.edges.map((e) => {
            const r = R[e.id];
            if (!r) return null;
            const flow = a.ef[e.id] ?? 0;
            const B = g.nodes.find((n) => n.id === e.to);
            const fill = flow > 1e-9 ? fillOf(e) : 0;
            const flowing = (ran || (running && fill >= 1)) && flow > 1e-9;
            const gating = e.type === 'dependency' && (ran || running) && a.st[e.to]?.waiting.includes(e.from);
            const mid = pointAt(r, r.len / 2);
            const isDrop = dragTarget?.kind === 'edge' && dragTarget.id === e.id;
            const label =
              ran && e.type !== 'dependency' && flow > 1e-9
                ? { x: mid.x, y: mid.y - (orient === 'h' ? 12 : 0), w: 30 + String(E.fmt(flow)).length * 5, text: E.fmt(flow), tone: B?.type === 'blocker' ? 'bad' : null }
                : selEdge === e.id
                  ? { x: mid.x, y: mid.y - 12, w: 18 + m.edgeLabel(e.type).length * 6, text: m.edgeLabel(e.type) }
                  : null;
            return (
              <g key={e.id} className="flow-link">
                <Link
                  r={r}
                  e={e}
                  flow={flow}
                  max={a.maxEdge}
                  flowing={flowing}
                  fill={fill}
                  intoBlock={B?.type === 'blocker'}
                  gating={gating}
                  sel={selEdge === e.id}
                  hover={false}
                  drop={isDrop && drag?.ok}
                  cut={isDrop && !drag?.ok}
                  culprit={culprits.has(e.id)}
                  dim={hasFocus && !culprits.has(e.id) && !culprits.has(e.from) && !culprits.has(e.to)}
                  reduced={reduce}
                  label={label}
                />
                {e.locked && editing && (
                  <g transform={`translate(${mid.x} ${mid.y})`} pointerEvents="none">
                    <circle r={7} fill="#26221e" stroke="rgba(237,232,221,0.3)" />
                    <Lock x={-4} y={-4} width={8} height={8} color="rgba(237,232,221,0.6)" strokeWidth={2.6} />
                  </g>
                )}
                <path
                  d={r.d}
                  stroke="transparent"
                  strokeWidth={22}
                  fill="none"
                  tabIndex={done ? -1 : 0}
                  role="button"
                  aria-label={`${m.edgeLabel(e.type)} ${nameOf(e.from)} ke ${nameOf(e.to)}${e.locked ? ', dikunci' : ''}${ran ? `, ${E.fmt(flow)} ${unit}` : ''}`}
                  className="flow-hit"
                  onKeyDown={(ev2) => onKeyEdge(ev2, e.id)}
                />
              </g>
            );
          })}

          {/* crates piling up in front of jammed stations */}
          {g.nodes.map((n) => {
            const s = a.st[n.id];
            if (!powered(n.id) || s.queue <= 1e-9 || s.waiting.length) return null;
            const pr = ports(S, n.id);
            return pr ? <QueuePile key={`q${n.id}`} at={pr.in} orient={orient} amount={s.queue} cap={Number(n.capacity) || s.queue} /> : null;
          })}

          {/* ghost wire */}
          {drag?.kind === 'wire' &&
            (() => {
              const pr = ports(S, drag.from);
              if (!pr) return null;
              const a0 = pr.out;
              const b0 = drag.snap ?? drag.p;
              const dx = orient === 'h' ? Math.max(40, Math.abs(b0.x - a0.x) / 2) : 0;
              const dy = orient === 'v' ? Math.max(40, Math.abs(b0.y - a0.y) / 2) : 0;
              const d = `M${a0.x},${a0.y} C${a0.x + dx},${a0.y + dy} ${b0.x - dx},${b0.y - dy} ${b0.x},${b0.y}`;
              const col = drag.target ? (drag.ok ? C.gold : C.bad) : C.cream;
              return (
                <g pointerEvents="none">
                  <path d={d} stroke="rgba(0,0,0,0.35)" strokeWidth={9} fill="none" strokeLinecap="round" transform="translate(0 3)" />
                  <path d={d} stroke={col} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={drag.ok ? undefined : '6 6'} className={drag.ok ? '' : 'flow-ants'} />
                  <circle cx={b0.x} cy={b0.y} r={drag.target ? 9 : 6} fill={col} stroke="#1a1915" strokeWidth={2} />
                </g>
              );
            })()}

          {/* stations */}
          {g.nodes.map((n) => {
            const q = S.pos[n.id];
            if (!q) return null;
            const s = a.st[n.id];
            const pw = powered(n.id);
            const isDrop = dragTarget?.kind === 'node' && dragTarget.id === n.id;
            const lifted = drag?.kind === 'node' && drag.id === n.id;
            let ghostStat = null;
            if (ghost && n.type === 'output') {
              const got2 = ghost.a.st[n.id]?.got ?? 0;
              if (Math.abs(got2 - s.got) > 0.05 || !ran) ghostStat = `${E.fmt(got2)}${n.need != null ? `/${E.fmt(Number(n.need))}` : ''}`;
            }
            const pr = ports(S, n.id);
            const knob = editing && !done && n.type !== 'output' && pr;
            const wireFrom = (drag?.kind === 'wire' && drag.from === n.id) || (armed?.kind === 'wire' && armed.from === n.id);
            return (
              <g key={n.id}>
                {pr && n.type !== 'source' && (
                  <circle cx={pr.in.x} cy={pr.in.y} r={4.5} fill="#151311" stroke="rgba(237,232,221,0.35)" strokeWidth={1.2} pointerEvents="none" />
                )}
                <g
                  transform={`translate(${q.x} ${q.y})`}
                  className={`flow-station ${shake === n.id ? 'flow-shake' : ''} ${lifted ? 'is-lifted' : ''} ${n.origin === 'user' ? 'is-new' : ''}`}
                  onPointerDown={(ev2) => onDownNode(ev2, n.id)}
                  onKeyDown={(ev2) => onKeyNode(ev2, n.id)}
                  tabIndex={done ? -1 : 0}
                  role="button"
                  aria-pressed={selNode === n.id}
                  aria-label={`${n.label}, ${m.typeLabel(n.type)}${n.locked ? ', dikunci' : ''}${pw ? `. ${a.issues[n.id].map((x) => E.issueText(m, g, n, a, x)).join(' ')}` : ''}`}
                  style={{ touchAction: 'none' }}
                >
                  <rect x={FOOT[0] - 10} y={FOOT[1] - 10} width={FOOT[2] - FOOT[0] + 20} height={FOOT[3] - FOOT[1] + 46} fill="transparent" />
                  <Station
                    n={n}
                    s={s}
                    issues={a.issues[n.id]}
                    powered={pw}
                    typeLabel={m.typeLabel(n.type)}
                    unit={unit}
                    sel={selNode === n.id || wireFrom}
                    hover={false}
                    drop={isDrop}
                    dropBad={isDrop && !drag?.ok}
                    culprit={culprits.has(n.id)}
                    dim={(hasFocus && !culprits.has(n.id)) || lifted}
                    lifted={false}
                    orient={orient}
                    ghostStat={ghostStat}
                    fmt={E.fmt}
                  />
                </g>
                {knob && (
                  <g
                    transform={`translate(${pr.out.x} ${pr.out.y})`}
                    className={`flow-knob ${wireFrom ? 'is-on' : ''}`}
                    onPointerDown={(ev2) => onDownKnob(ev2, n.id)}
                    style={{ touchAction: 'none' }}
                    aria-hidden
                  >
                    <circle r={20} fill="transparent" />
                    <circle r={9.5} fill={wireFrom ? C.gold : '#26221e'} stroke={wireFrom ? '#1a1915' : C.gold} strokeWidth={1.8} />
                    <path d="M-4,0 H4 M0,-4 V4" stroke={wireFrom ? '#1a1915' : C.gold} strokeWidth={2} strokeLinecap="round" />
                  </g>
                )}
              </g>
            );
          })}

          {/* station / part in hand */}
          {(drag?.kind === 'node' || drag?.kind === 'part') &&
            (() => {
              const n = drag.kind === 'node' ? g.nodes.find((x) => x.id === drag.id) : { id: 'ghost', label: drag.part.label, type: drag.part.type, glyph: drag.part.glyph, capacity: drag.part.capacity, origin: 'user' };
              if (!n) return null;
              const s0 = { inflow: 0, avail: 0, thru: 0, queue: 0, lost: 0, stuck: 0, got: 0, loop: 0, waiting: [] };
              return (
                <g transform={`translate(${drag.p.x} ${drag.p.y - 18})`} pointerEvents="none" className="flow-inhand">
                  <g transform="scale(1.06)">
                    <Station n={n} s={drag.kind === 'node' ? a.st[n.id] : s0} issues={[]} powered={false} typeLabel={m.typeLabel(n.type)} unit={unit} sel={false} hover={false} drop={false} orient={orient} fmt={E.fmt} />
                  </g>
                </g>
              );
            })()}

          {/* slash trail */}
          {trail && trail.length > 1 && <polyline points={trail.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={C.cream} strokeOpacity="0.85" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" className="flow-blade" />}

          {/* sparks */}
          {sparks.map((sp) => (
            <g key={sp.id} transform={`translate(${sp.x} ${sp.y})`} pointerEvents="none" className={`flow-spark tone-${sp.tone}`}>
              {Array.from({ length: 8 }, (_, i) => {
                const ang = (i / 8) * Math.PI * 2;
                return <line key={i} x1={Math.cos(ang) * 4} y1={Math.sin(ang) * 4} x2={Math.cos(ang) * 15} y2={Math.sin(ang) * 15} strokeWidth={2.4} strokeLinecap="round" />;
              })}
              <circle r={5} />
            </g>
          ))}
        </svg>

        {/* ghost forecast chip, near the finger */}
        <AnimatePresence>
          {drag && (drag.label || drag.why) && (
            <motion.div
              key="ghost"
              className={`flow-ghost ${drag.target ? (drag.ok ? 'is-ok' : 'is-bad') : ''}`}
              style={{ left: Math.max(8, Math.min(svgW - 236, (drag.p.x - vb.x) * k - 110)), top: Math.max(4, (drag.p.y - vb.y) * k - 96) }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
            >
              <div className="text-[12px] font-semibold leading-tight">{drag.ok === false ? `✕ ${drag.why}` : drag.label}</div>
              {ghost && (
                <div className="xp-mono text-[10.5px] mt-0.5">
                  skor {Math.round(evForecast.score * 100)}% → <b style={{ color: ghost.ev.score > evForecast.score + 1e-9 ? C.good : ghost.ev.score < evForecast.score - 1e-9 ? C.bad : 'inherit' }}>{Math.round(ghost.ev.score * 100)}%</b>
                  {' · '}sampai {E.fmt(a.totals.delivered)} → {E.fmt(ghost.a.totals.delivered)}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* verdict */}
        <AnimatePresence>
          {verdict && !drag && (
            <motion.div
              key={`v${ver}`}
              className={`flow-verdict is-${verdict}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.4, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: -2 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              role="status"
            >
              <span className="xp-mono text-[10px] tracking-[0.2em]">{verdict === 'pass' ? 'MESIN BEKERJA' : `BELUM BEKERJA · ${badCount} MASALAH`}</span>
              <span className="text-[12.5px] leading-snug">{verdict === 'pass' ? m.messages.pass ?? 'Semua sasaran terpenuhi.' : m.messages.fail ?? 'Lihat gelembung di atas stasiun.'}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {armed && (
          <div className="flow-armed" role="status">
            {armed.kind === 'part' ? `${armed.part.label} di tangan — ketuk pipa, stasiun, atau lantai` : armed.kind === 'move' ? `Memindahkan ${nameOf(armed.id)} — ketuk pipa tujuan` : `Menyambung dari ${nameOf(armed.from)} — ketuk stasiun tujuan`}
            <button type="button" onClick={() => setArmed(null)} className="flow-armed-x">
              Batal
            </button>
          </div>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div key={toast.k} className={`flow-toast tone-${toast.tone}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {toast.t}
            </motion.div>
          )}
        </AnimatePresence>

        <Inspector
          m={m}
          g={g}
          a={a}
          sel={drag ? null : sel}
          editing={editing && !done}
          ran={ran}
          issueText={E.issueText}
          place={inspPlace}
          onClose={() => setSel(null)}
          onRetype={ops.retype}
          onRemove={ops.remove}
          onWire={(id) => {
            setSel(null);
            setArmed({ kind: 'wire', from: id });
          }}
          onMove={(id) => {
            setSel(null);
            setArmed({ kind: 'move', id });
          }}
          onCut={(id) => ops.cut(id, R[id] ? pointAt(R[id], R[id].len / 2) : null)}
          onEdgeType={ops.edgeType}
        />
      </div>
      <div className="sr-only" aria-live="polite">
        {say}
      </div>
    </div>
  );

  const toolRow =
    editing && !done ? (
      <div className="flow-toolrow">
        <div className="flow-actions">
          <button type="button" className="flow-icon-btn" onClick={undo} disabled={!hist.past.length} aria-label="Urungkan">
            <Undo2 className="h-4 w-4" />
          </button>
          <button type="button" className="flow-icon-btn" onClick={reset} disabled={!hist.past.length} aria-label="Kembalikan struktur awal AI">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        <Tray m={m} g={g} spent={spent} armed={armed} canAddPart={(p) => E.canAdd(m, g, p)} onDownPart={onDownPart} onKeyPart={onKeyPart} />
      </div>
    ) : null;
  const runRow = (
    <>
      {!editing && m.editable && !done && (
        <button type="button" className="flow-take" onClick={takeOver}>
          <PencilRuler className="h-4 w-4" /> Ambil alih
        </button>
      )}
      <button type="button" className={`flow-run ${running ? 'is-running' : ''} ${ran ? 'is-ran' : 'is-due'}`} onClick={startRun} disabled={running || done} aria-label={ran ? 'Uji jalan lagi' : 'Uji jalan'}>
        <span className="flow-run-lever" aria-hidden>
          <Play className="h-4 w-4" />
        </span>
        <span className="leading-tight text-left">
          <span className="block text-[13px] font-semibold whitespace-nowrap">{running ? 'Berjalan…' : ran ? 'Uji lagi' : 'Uji jalan'}</span>
          <span className="flow-run-sub block xp-mono text-[9.5px] opacity-70 whitespace-nowrap">{ran ? `skor ${Math.round(ev.score * 100)}%` : 'apakah strukturnya bekerja?'}</span>
        </span>
      </button>
    </>
  );

  const lamps = <Lamps m={m} ev={ev} ran={ran} running={running} a={a} focus={focus} setFocus={setFocus} compact={dock} />;

  if (dock)
    return (
      <div className="flow-root is-dock">
        {board}
        {toolRow}
        <div className="flow-commitrow">{runRow}</div>
        {lamps}
      </div>
    );

  const hint = done ? 'Struktur terkunci' : running ? 'Mesin sedang diuji…' : !ran ? 'Uji jalan dulu struktur terakhirmu' : ev.pass ? 'Struktur bekerja — tahan untuk mengunci' : 'Struktur belum lulus uji — tetap bisa dikunci';
  return (
    <ModuleStage
      chip={m.mode === 'output' && !editing ? 'Struktur AI' : 'Rakit struktur'}
      chipTone={m.mode === 'output' && !editing ? 'info' : 'signal'}
      kicker={m.kicker}
      title={m.title}
      prompt={m.prompt}
      wide
      aside={lamps}
      footer={
        <div className="flow-foot">
          {toolRow}
          <div className={`flow-commitrow ${!editing && m.editable && !done ? 'has-take' : ''}`}>
            {runRow}
            {onReplay && done && (
              <button type="button" className="xp-btn" onClick={onReplay}>
                <RotateCcw className="h-3.5 w-3.5" /> Ulangi
              </button>
            )}
            <div className="flex-1 min-w-0">
              <CommitBar
              ready={ready}
              hint={hint}
              label={editing ? 'Tahan untuk mengunci struktur' : 'Tahan untuk mengonfirmasi struktur'}
              onCommit={commit}
              note={ran && !ev.valid ? 'Aturan dilanggar — akan tercatat valid: false' : undefined}
              />
            </div>
          </div>
        </div>
      }
    >
      <div className="flow-root">{board}</div>
    </ModuleStage>
  );
}
