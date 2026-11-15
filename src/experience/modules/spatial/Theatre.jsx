// PLATFORM · Spatial Interaction surface — "Papan Teater".
//
// A game map inside the shared live shell:
//   top    — LIVE + mission, sun clock, the tug-of-war needle, missions
//   field  — painted land, hex territory, roads, buildings, units
//   bottom — resource + reinforcement cards, the horizon (share forecast)
// Grammar: SEE (colour on the hexes = who holds what) → ASK (a lens or a tap
// shows only the relations you asked about) → DRAG (a unit to a place; the
// route snaps to roads with ETA and risk) → DROP (≤4 operations, default
// first) → WATCH (time runs, rivals show intent, the world model interrupts
// with crises that stop the clock and ask one question).
//
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onExperience, onLive, onReplay }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Maximize2, Minus, Plus, Coins, Move, Layers, X, Swords, CloudRain, AlertTriangle, TrendingUp, Flag as FlagIcon, Compass as CompassIcon } from 'lucide-react';
import { useRuntime } from '../kit/useRuntime';
import { Notice, StampToast, SoundToggle, clockLabel } from '../kit/Hud';
import { LiveTitle, SunClock, Gauge, SplitBar, Missions, Horizon, Toolbox, Crisis, Verdict, PausedBadge } from '../kit/Shell';
import { optionView } from '../kit/crisis';
import { glyph } from '../kit/glyphs';
import { setupSpatial, tickSpatial, applySpatial, geographyOf, opsFor, previewRoute, outputOfSpatial, summarizeSpatial } from './engine';
import { Defs, LandCanvas, Sheet, WaterLife, Contours, LandLabels, Zones, RegionLabels, RoadBeds, Traffic, Bridges, Weather, Fog } from './MapLayers';
import { SiteMark, UnitMark, GhostContact, Links, Intents, Plans, DragPreview, Bursts, SIDE_C, LINK_C } from './Entities';
import { Legend, Inspector, IntelLog, OpRadial } from './Panels';
import { FieldPrimer, NextMoveCard, GuideArrow, nextMove } from './Guide';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import '../modules.css';

let UID = 0;
/** Keep the board on screen: never pan more than `slack` past the sheet's edge. */
function clampView(v, geo, slack = 0) {
  let { x, y } = v;
  if (v.w <= geo.W + slack * 2) x = Math.max(-slack, Math.min(geo.W + slack - v.w, x));
  else x = (geo.W - v.w) / 2;
  if (v.h <= geo.H + slack * 2) y = Math.max(-slack, Math.min(geo.H + slack - v.h, y));
  else y = (geo.H - v.h) / 2;
  return { ...v, x, y };
}
const pct = (v) => `${Math.round(v * 100)}%`;

export function Theatre({ pack, mode = 'lab', onComplete, onFeed, onExperience, onLive, onReplay }) {
  const uid = useMemo(() => `th${++UID}`, []);
  const geo = useMemo(() => geographyOf(pack), [pack]);
  const [log, setLog] = useState([]);
  const [bursts, setBursts] = useState([]);
  const [pops, setPops] = useState([]);
  const [stamp, setStamp] = useState(null);
  const logId = useRef(0);
  const sideLabel = useCallback((k) => pack.sides?.[k]?.label ?? k, [pack]);
  // the player's hands are busy (a unit in hand, the op ring open): the world's framing lines wait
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
      if (!e.quietFeed) setLog((l) => [{ ...e, id, t: s.t }, ...l].slice(0, 40));
      if (!e.quietFeed) onFeed?.({ text: e.text, tone: e.tone === 'caution' ? 'warn' : e.tone, t: clockLabel(pack.clock, s.t) });
      const at = e.burst ?? e.at ?? e.contact;
      const p = at && (s.sites[at]?.pos ?? s.units[at]?.pos);
      if (p && (e.burst || e.contact)) {
        const color = e.capture ? SIDE_C[e.capture] : e.contact ? 'var(--side-unknown)' : e.tone === 'good' ? 'var(--good)' : 'var(--bad)';
        setBursts((b) => [...b.slice(-8), { id, x: p.x, y: p.y, color }]);
        setTimeout(() => setBursts((b) => b.filter((q) => q.id !== id)), 1600);
      }
      if (p && e.capture) {
        const text = e.capture === 'player' ? 'Direbut!' : e.capture === 'enemy' ? 'Lepas!' : 'Bergabung';
        setPops((q) => [...q.slice(-6), { id, x: p.x, y: p.y - 30, text, color: SIDE_C[e.capture] }]);
        setTimeout(() => setPops((q) => q.filter((x) => x.id !== id)), 1700);
      }
      if (e.stamp) {
        const st = { id, tier: e.stamp, tone: e.tone, message: e.text };
        setStamp(st);
        setTimeout(() => setStamp((cur) => (cur?.id === id ? null : cur)), 2600);
        onExperience?.({ kind: 'stamp', tier: e.stamp, tone: e.tone, message: e.text });
        sfx.stamp();
      }
    },
    [pack, onFeed, onExperience]
  );

  const rt = useRuntime({
    init: () => setupSpatial(pack),
    // projections (ghosts, horizon) skip the sensor geometry: same outcome, a fraction of the cost
    tick: (s, o) => tickSpatial(pack, s, o?.quiet ? { ...o, cheap: true } : o),
    apply: (s, a) => applySpatial(pack, s, a),
    onEvent,
    hush: () => hands.current,
    onState: (s) => onLive?.({ share: s.share, enemyShare: s.enemyShare, resource: s.res.player, clock: clockLabel(pack.clock, s.t) }),
  });
  const s = rt.state;

  // ── view (pan / zoom) ─────────────────────────────────────────────────
  const wrap = useRef(null);
  const svg = useRef(null);
  const [size, setSize] = useState({ w: 1000, h: 640 });
  const [view, setView] = useState(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = useCallback(
    (full) => {
      const bw = geo.W + 24;
      const bh = geo.H + 24;
      const A = size.w / Math.max(1, size.h);
      const wide = A >= bw / bh;
      let w;
      let h;
      if (full) {
        // the whole sheet
        h = wide ? bh : bw / A;
        w = wide ? bh * A : bw;
      } else if (A > 1.05) {
        // open inside the land: fill the field, never show empty margins
        w = wide ? bw * 0.92 : bh * 0.86 * A;
        h = w / A;
      } else {
        h = bh * 0.72;
        w = h * A;
      }
      const home = Object.values(s.sites).find((x) => x.owner === 'player' && x.entry)?.pos ?? { x: geo.W / 2, y: geo.H / 2 };
      const z = 1;
      const cx = A > 1.05 ? (geo.W / 2) * 0.6 + home.x * 0.4 : home.x + 60;
      const cy = (geo.H / 2) * 0.65 + home.y * 0.35;
      setView(clampView({ x: cx - (w * z) / 2, y: cy - (h * z) / 2, w: w * z, h: h * z }, geo));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size.w, size.h, geo]
  );
  useEffect(() => {
    fit();
  }, [fit]);
  const zoom = view ? 1400 / Math.max(view.w, (view.h * 1600) / 1000) : 1;
  const zoomK = Math.max(0.8, Math.min(1.3, 1 / Math.sqrt(Math.max(0.6, zoom))));
  // the painted land is a canvas under the svg, moved with the same transform
  const tf = useMemo(() => {
    if (!view) return 'none';
    const sc = Math.min(size.w / view.w, size.h / view.h);
    const tx = (size.w - view.w * sc) / 2 - view.x * sc;
    const ty = (size.h - view.h * sc) / 2 - view.y * sc;
    return `translate(${tx}px, ${ty}px) scale(${sc})`;
  }, [view, size]);

  const toWorld = useCallback((cx, cy) => {
    const el = svg.current;
    if (!el) return { x: 0, y: 0 };
    const pt = el.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const m = el.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }, []);
  const toScreen = useCallback((x, y) => {
    const el = svg.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!el || !box) return { x: 0, y: 0 };
    const pt = el.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const m = el.getScreenCTM();
    const p = pt.matrixTransform(m);
    return { x: p.x - box.left, y: p.y - box.top };
  }, []);
  const zoomBy = useCallback(
    (k, cx, cy) => {
      setView((v) => {
        if (!v) return v;
        const nw = Math.max(380, Math.min(2600, v.w * k));
        const r = nw / v.w;
        const c = cx != null ? toWorld(cx, cy) : { x: v.x + v.w / 2, y: v.y + v.h / 2 };
        return { x: c.x - (c.x - v.x) * r, y: c.y - (c.y - v.y) * r, w: nw, h: v.h * r };
      });
    },
    [toWorld]
  );
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      zoomBy(e.deltaY > 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  // ── selection / lens ───────────────────────────────────────────────────
  const [lens, setLens] = useState(null);
  const [sel, setSel] = useState(null);
  const [hover, setHover] = useState(null);
  const [hoverType, setHoverType] = useState(null);
  const hoverTimer = useRef(0);
  const [hoverLive, setHoverLive] = useState(null);
  const enter = (id) => () => {
    setHover(id);
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setHoverLive(id), 150);
  };
  const leave = () => {
    setHover(null);
    setHoverLive(null);
    clearTimeout(hoverTimer.current);
  };

  const visibleUnit = useCallback((u) => !u.dead && (u.side !== 'enemy' || !s.fog || !!s.vis?.[u.id]), [s]);
  const related = useMemo(() => (sel ? s.links.filter((l) => l.a === sel || l.b === sel) : []), [s.links, sel]);
  const shownLinks = useMemo(() => {
    if (sel) return related.filter((l) => (!lens || l.type === lens) && (!hoverType || l.type === hoverType));
    if (lens) return s.links.filter((l) => l.type === lens);
    return [];
  }, [s.links, sel, lens, related, hoverType]);
  const previewLinks = useMemo(() => (!sel && hoverLive ? s.links.filter((l) => (l.a === hoverLive || l.b === hoverLive) && (!lens || l.type === lens)) : []), [s.links, sel, hoverLive, lens]);
  const counts = useMemo(() => {
    const c = {};
    for (const l of s.links) c[l.type] = (c[l.type] ?? 0) + 1;
    return c;
  }, [s.links]);
  const near = useMemo(() => {
    const set = new Set();
    for (const l of related) {
      set.add(l.a);
      set.add(l.b);
    }
    return set;
  }, [related]);
  // at rest: up to three visible opponent intents aimed at you
  const intents = useMemo(() => {
    const list = Object.values(s.units).filter((u) => u.side === 'enemy' && visibleUnit(u) && u.intent && (u.leg || u.route.length || u.airTo || u.task));
    const mine = list.filter((u) => s.sites[u.intent.target]?.owner === 'player');
    return (lens === 'threat' ? list : mine).slice(0, lens === 'threat' ? 8 : 3);
  }, [s, visibleUnit, lens]);

  // ── the compass: one good move, read off the board every few ticks ─────
  const [guideOn, setGuideOn] = useState(() => {
    try {
      return localStorage.getItem('spatial-guide') !== '0';
    } catch {
      return true;
    }
  });
  const setGuide = (on) => {
    setGuideOn(on);
    try {
      localStorage.setItem('spatial-guide', on ? '1' : '0');
    } catch {
      /* private mode: this visit only */
    }
  };
  const [skipped, setSkipped] = useState(() => new Set());
  const busyKey = Object.values(s.units)
    .filter((u) => u.side === 'player')
    .map((u) => `${u.id}${u.task ? 't' : ''}${u.leg || u.route?.length ? 'm' : ''}${u.dead ? 'x' : ''}`)
    .join('|');
  const move = useMemo(
    () => (guideOn && rt.started && !s.ended ? nextMove(pack, s, intents, skipped) : null),
    // the board moves every tick; the advice only needs a fresh look every few
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [guideOn, rt.started, s.ended, Math.floor(s.t / 4), busyKey, intents.map((u) => u.id + u.intent.target).join(), skipped, s.res.player >= 60]
  );

  // ── gestures ───────────────────────────────────────────────────────────
  const [drag, setDrag] = useState(null);
  const [radial, setRadial] = useState(null);
  hands.current = !!(drag || radial);
  const pan = useRef(null);
  const pointers = useRef(new Map());

  const snapTarget = useCallback(
    (w, unit) => {
      const k = (view?.w ?? 1600) / Math.max(1, size.w);
      const R = 38 * k;
      let best = null;
      for (const x of Object.values(s.sites)) {
        const d = Math.hypot(x.pos.x - w.x, x.pos.y - w.y);
        if (d < R && (!best || d < best.d)) best = { id: x.id, d, kind: 'site' };
      }
      if (unit)
        for (const e of Object.values(s.units)) {
          if (e.side !== 'enemy' || !visibleUnit(e)) continue;
          const d = Math.hypot(e.pos.x - w.x, e.pos.y - w.y);
          if (d < R * 0.8 && (!best || d < best.d)) best = { id: e.id, d, kind: 'unit' };
        }
      return best;
    },
    [s, view, size.w, visibleUnit]
  );

  const onBgDown = (e) => {
    if (radial) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pan.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y), view };
      return;
    }
    pan.current = { x: e.clientX, y: e.clientY, view, moved: false };
  };

  const startUnitDrag = (e, unitId, append = false) => {
    e.stopPropagation();
    const u = s.units[unitId];
    if (!u) return;
    if (u.side !== 'player') {
      setSel(unitId);
      return;
    }
    const from = append ? null : u.pos;
    try {
      svg.current?.setPointerCapture?.(e.pointerId);
    } catch {
      /* capture is best-effort */
    }
    setDrag({ kind: 'unit', unit: unitId, start: { x: e.clientX, y: e.clientY }, from, append, live: false });
  };

  const onMove = (e) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag) {
      const moved = Math.hypot(e.clientX - drag.start.x, e.clientY - drag.start.y) > 6;
      if (!moved && !drag.live) return;
      const w = toWorld(e.clientX, e.clientY);
      const tgt = snapTarget(w, drag.kind === 'unit');
      let preview = drag.preview;
      let ops = drag.ops;
      if (tgt?.id !== drag.target?.id) {
        if (drag.kind === 'unit' && tgt) {
          const u = s.units[drag.unit];
          const toSite = tgt.kind === 'site' ? tgt.id : s.units[tgt.id]?.at ?? s.units[tgt.id]?.leg?.to;
          preview = toSite ? previewRoute(pack, s, drag.unit, toSite) : null;
          ops = opsFor(pack, s, drag.unit, tgt.id);
          if (!drag.live || drag.target) sfx.tick();
          if (u.mobility !== 'air' && !preview) ops = [];
        } else {
          preview = null;
          ops = null;
        }
      }
      if (!drag.live) {
        sfx.lift();
        haptic(6);
      }
      setDrag({ ...drag, live: true, cursor: w, screen: { x: e.clientX, y: e.clientY }, target: tgt, preview, ops });
      return;
    }
    const p = pan.current;
    if (!p) return;
    if (p.pinch && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const k = p.pinch / Math.max(1, d);
      const nw = Math.max(380, Math.min(2600, p.view.w * k));
      const r = nw / p.view.w;
      setView({ x: p.view.x + (p.view.w - nw) / 2, y: p.view.y + (p.view.h - p.view.h * r) / 2, w: nw, h: p.view.h * r });
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) < 4) return;
    p.moved = true;
    const k = p.view.w / Math.max(1, size.w);
    const kk = Math.max(k, p.view.h / Math.max(1, size.h));
    setView(clampView({ ...p.view, x: p.view.x - dx * kk, y: p.view.y - dy * kk }, geo, 40));
  };

  const onUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (drag) {
      const d = drag;
      setDrag(null);
      if (!d.live) {
        if (d.kind === 'unit') {
          setSel((cur) => (cur === d.unit && !d.append ? null : d.unit));
          sfx.tick();
        }
        return;
      }
      if (d.kind === 'deploy') {
        const site = d.target?.kind === 'site' ? s.sites[d.target.id] : null;
        if (site && site.owner === 'player') {
          rt.act({ type: 'deploy', pool: d.pool.id, site: site.id });
          sfx.drop();
          haptic([8, 30, 8]);
        } else sfx.down();
        return;
      }
      if (!d.target) {
        sfx.down();
        return;
      }
      const u = s.units[d.unit];
      const tgt = d.target;
      const toSite = tgt.kind === 'site' ? tgt.id : s.units[tgt.id]?.at ?? s.units[tgt.id]?.leg?.to;
      const ops = d.ops ?? [];
      if (!ops.length) {
        if (toSite) issue(u.id, [{ to: toSite }], d.append);
        return;
      }
      const tp = tgt.kind === 'site' ? s.sites[tgt.id].pos : s.units[tgt.id].pos;
      const sc = toScreen(tp.x, tp.y);
      setRadial({ unit: u.id, target: tgt, toSite, ops, at: sc, eta: d.preview ? d.preview.ticks : '—', append: d.append });
      sfx.drop();
      return;
    }
    const p = pan.current;
    pan.current = null;
    if (p && !p.moved && !p.pinch && e.target === e.currentTarget) setSel(null);
  };

  const issue = (unitId, steps, append) => {
    rt.act({ type: 'order', unit: unitId, steps, append });
    sfx.commit();
    haptic([10, 30, 14]);
    setSel(unitId);
  };

  const startDeploy = (e, item) => {
    e.preventDefault();
    const p = s.pool.find((x) => x.id === item.id);
    if (!p) return;
    setDrag({ kind: 'deploy', pool: p, start: { x: e.clientX, y: e.clientY }, live: false });
  };
  useEffect(() => {
    if (drag?.kind !== 'deploy') return undefined;
    const mv = (e) => onMove(e);
    const up = (e) => onUp(e);
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
  });

  // keyboard: Esc clears, L cycles lenses
  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.closest?.('input, textarea')) return;
      if (e.key === 'Escape') {
        setRadial(null);
        setSel(null);
        setDrag(null);
      } else if (e.key === 'l' || e.key === 'L') {
        const order = [null, ...(pack.lenses ?? []).map((l) => l.type)];
        setLens((cur) => order[(order.indexOf(cur) + 1) % order.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pack]);

  // a crisis brings its place into view
  const crisis = rt.interrupt;
  const [crisisHover, setCrisisHover] = useState(null);
  const focus = crisis?.focus && (s.sites[crisis.focus]?.pos ?? s.units[crisis.focus]?.pos);
  useEffect(() => {
    if (!focus) return;
    setView((v) => (v ? clampView({ ...v, x: focus.x - v.w / 2, y: focus.y - v.h * 0.38 }, geo, 40) : v));
    setSel(null);
    setRadial(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crisis?.key]);

  // ── the horizon: your share against the rival's, now and ahead ────────
  const span = Math.min(40, s.duration - s.t);
  const proj = useCallback(
    (mutate) => {
      const out = rt.project(span, mutate);
      return out.filter((x, i) => i % 2 === 1 || i === out.length - 1).map((x) => ({ t: x.t, a: x.enemyShare, b: x.share }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, span]
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const future = useMemo(() => (span > 0 ? [{ t: s.t, a: s.enemyShare, b: s.share }, ...proj()] : []), [Math.floor(s.t / 3), s.log.length, crisis?.key, span]);
  const dragDefault = drag?.kind === 'unit' && drag.live && drag.target && drag.ops?.[0];
  const ghost = useMemo(() => {
    if (span <= 0) return null;
    if (crisis && crisisHover) return [{ t: s.t, a: s.enemyShare, b: s.share }, ...proj((st) => applySpatial(pack, st, { type: 'crisis', option: crisisHover }))];
    if (dragDefault) {
      const toSite = drag.target.kind === 'site' ? drag.target.id : s.units[drag.target.id]?.at;
      if (!toSite) return null;
      return [{ t: s.t, a: s.enemyShare, b: s.share }, ...proj((st) => applySpatial(pack, st, { type: 'order', unit: drag.unit, steps: [{ to: toSite, op: dragDefault.id, target: drag.target.id }] }))];
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crisisHover, crisis?.key, dragDefault?.id, drag?.target?.id]);
  const past = useMemo(() => s.hist.map((h) => ({ t: h.t, a: h.enemy, b: h.share })), [s.hist]);
  const lead = (pts) => {
    const g = pts.find((p) => p.t > s.t && p.b < p.a);
    return g ? `${sideLabel('enemy')} menyalip ${clockLabel(pack.clock, g.t)}` : `${sideLabel('player')} unggul s.d. ${clockLabel(pack.clock, pts.at(-1)?.t ?? s.t)}`;
  };
  const horizonStatus = future.length > 1 ? lead(future) : s.share >= s.enemyShare ? `${sideLabel('player')} unggul` : `${sideLabel('enemy')} unggul`;
  const marks = useMemo(
    () =>
      s.script
        .filter((e) => e.done || (e.lead && s.t >= e.t - e.lead))
        .map((e) => ({
          t: e.t,
          icon: e.kind === 'spawn' ? Swords : e.kind === 'weather' ? CloudRain : e.kind === 'crisis' ? AlertTriangle : e.kind === 'site' ? TrendingUp : FlagIcon,
          text: e.mark ?? (e.kind === 'spawn' ? 'lawan bertambah' : e.kind === 'weather' ? (e.name ?? 'cuaca').toLowerCase() : e.kind === 'crisis' ? 'krisis' : e.kind === 'site' ? 'nilai berubah' : 'peristiwa'),
          tone: e.kind === 'crisis' || e.kind === 'spawn' ? 'bad' : e.kind === 'weather' ? 'info' : null,
          span: e.kind === 'weather' ? e.duration ?? 30 : 0,
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.script.map((e) => `${e.done}${e.announced}`).join(''), s.t > 0]
  );

  const views = pack.fog === false ? [] : s.views ?? [];
  const highlight = useMemo(() => {
    if (!drag?.preview?.legs || drag.preview.legs === 'air') return null;
    return new Set(drag.preview.legs.map((l) => l.edge));
  }, [drag]);
  const captures = useMemo(() => {
    const c = {};
    for (const u of Object.values(s.units)) if (u.task && s.sites[u.task.target] && ['capture', 'partner', 'build'].includes(pack.ops?.[u.task.op]?.kind)) c[u.task.target] = { frac: u.task.prog / u.task.total, side: u.side };
    return c;
  }, [s, pack]);
  const validDeploy = drag?.kind === 'deploy';
  // places a visible rival is heading for get a bubble, like a plant in trouble
  const threatened = useMemo(() => new Set(intents.map((u) => u.intent.target)), [intents]);
  const summary = s.ended ? summarizeSpatial(pack, s) : null;
  const lensLegend = [...new Set([...shownLinks, ...previewLinks].map((l) => l.type))];
  if (intents.length && !lensLegend.includes('threat')) lensLegend.push('threat');

  const selectedPlanUnit = sel && s.units[sel]?.side === 'player' ? sel : null;
  const shown = useMemo(() => {
    const at = {};
    const out = [];
    for (const u of Object.values(s.units)) {
      if (!visibleUnit(u)) continue;
      if (u.at && !u.leg && !u.airTo && s.sites[u.at]) {
        const k = (at[u.at] = (at[u.at] ?? -1) + 1);
        const a = ([25, 155, 65, 115][k % 4] * Math.PI) / 180;
        const site = s.sites[u.at];
        const P = site.kind === 'slot' ? 17 : [16, 18, 24, 32][Math.min(3, site.size ?? 1)] * 1.45;
        const d = P + 14;
        out.push({ ...u, pos: { x: site.pos.x + Math.cos(a) * d, y: site.pos.y + Math.sin(a) * d * 0.62 + 4 } });
      } else out.push(u);
    }
    return out;
  }, [s, visibleUnit]);

  // ── instruments ────────────────────────────────────────────────────────
  const bal = Math.max(0, Math.min(1, 0.5 + (s.share - s.enemyShare) * 0.95));
  const ahead = s.share >= s.enemyShare;
  const missionValue = (o) => {
    if (o.kind === 'share') return pct(s.share);
    if (o.kind === 'regions') return `${Object.values(s.control).filter((c) => c.owner === 'player').length}/${o.value}`;
    if (o.kind === 'protect') return o.failed ? 'lepas' : 'aman';
    if (o.kind === 'hold') return `${Math.round((o.progress ?? 0) * o.sites.length)}/${o.sites.length}`;
    if (o.kind === 'resource') return `${Math.round(s.res.player)}`;
    return o.done ? '✓' : '…';
  };
  const missions = (s.objectives ?? []).map((o) => ({ id: o.id, label: o.label, ok: !!o.done, failed: !!o.failed, value: missionValue(o) }));
  const res = Math.round(s.res.player);
  const tools = [
    ...s.pool.map((p) => ({
      id: p.id,
      icon: glyph(p.glyph),
      title: p.name,
      sub: p.used ? 'sudah diturunkan' : s.res.player < (p.cost ?? 0) ? `butuh ${p.cost} ${pack.vocab?.resourceUnit ?? ''}` : `${p.cost ?? 0} ${pack.vocab?.resourceUnit ?? ''} · seret ke titikmu`,
      kind: 'drag',
      disabled: p.used || s.res.player < (p.cost ?? 0),
      accent: 'var(--side-player)',
    })),
    { id: 'hint-drag', kind: 'hint', icon: Move, title: `Seret ${pack.vocab?.unit?.toLowerCase() ?? 'unit'} di peta`, sub: 'ke sebuah titik' },
  ];
  const ticks = [0, 1 / 3, 2 / 3, 1].map((f) => ({ t: Math.round(f * s.duration), label: clockLabel(pack.clock, Math.round(f * s.duration)) }));

  return (
    <div className={`mod-root th-warm h-full w-full flex flex-col min-h-0 gap-2 overflow-y-auto lg:overflow-visible xp-noscroll ${mode === 'lab' ? 'px-2 sm:px-3 pt-2' : ''}`} style={{ background: 'transparent' }}>
      {/* ── instruments ── */}
      <div className="flex-none grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <LiveTitle title={pack.mission ?? pack.title} kicker={pack.kicker} />
            {mode === 'lab' && (
              <span className="ml-auto sm:ml-2">
                <SoundToggle />
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-3">
            <SunClock cfg={pack.clock} t={s.t} duration={s.duration} night={s.night ?? 0} paused={rt.paused} started={rt.started} speed={rt.speed} onToggle={rt.togglePause} onSpeed={rt.setSpeed} />
            {/* phones: the needle folds into a tug-of-war bar */}
            <div className="sm:hidden text-right leading-tight">
              <div className="xp-mono text-[20px]" style={{ color: ahead ? 'var(--side-player)' : 'var(--side-enemy)' }}>
                {pct(s.share)}
              </div>
              <SplitBar a={s.share} b={s.enemyShare} ca="var(--side-player)" cb="var(--side-enemy)" w={84} />
              <div className="xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                {sideLabel('enemy').toLowerCase()} {pct(s.enemyShare)}
              </div>
            </div>
          </div>
        </div>
        <div className="hidden sm:flex justify-center">
          <Gauge
            pos={bal}
            value={pct(s.share)}
            label={pack.vocab?.score ?? 'Kendali'}
            left={sideLabel('enemy').toUpperCase().slice(0, 12)}
            right={sideLabel('player').toUpperCase().slice(0, 12)}
            color={ahead ? 'var(--side-player)' : 'var(--side-enemy)'}
            bands={[
              [0, 0.42, 'var(--side-enemy)', 0.55],
              [0.42, 0.5, '#ffc24b', 0.45],
              [0.5, 0.58, 'var(--side-player)', 0.3],
              [0.58, 1, 'var(--side-player)', 0.55],
            ]}
            sub={
              <>
                <span>
                  {pack.vocab?.score?.toLowerCase() ?? 'kendali'} {pct(s.share)}
                </span>
                <SplitBar a={s.share} b={s.enemyShare} ca="var(--side-player)" cb="var(--side-enemy)" />
                <span>
                  {sideLabel('enemy').toLowerCase()} {pct(s.enemyShare)}
                </span>
              </>
            }
          />
        </div>
        <div className="hidden lg:flex flex-col items-end gap-1.5">
          <Missions items={missions} />
        </div>
      </div>

      {/* ── field ── */}
      <div className="flex-1 min-h-[360px] lg:min-h-0 flex gap-3">
        <div
          ref={wrap}
          className={`relative flex-1 min-w-0 min-h-[300px] rounded-[18px] border overflow-hidden ${rt.paused && rt.started ? 'mod-paused' : ''}`}
          style={{ borderColor: rt.paused && rt.started && !crisis ? 'rgba(255,194,75,0.45)' : 'var(--xp-line-2)', background: '#1f1b18' }}
        >
          {view && <LandCanvas land={geo.land} tf={tf} night={s.night ?? 0} />}
          {/* everything under the sites that never takes a tap lives on its own layers (see Sheet), in the same order */}
          {view && (
            <Sheet geo={geo} tf={tf} clip>
              <WaterLife geo={geo} night={s.night ?? 0} />
            </Sheet>
          )}
          {view && (
            <Sheet geo={geo} tf={tf}>
              <clipPath id={`${uid}-clip`}>
                <rect x="0" y="0" width={geo.W} height={geo.H} />
              </clipPath>
              <g clipPath={`url(#${uid}-clip)`}>
                <Contours geo={geo} night={s.night ?? 0} />
                <Zones geo={geo} control={s.control} uid={uid} night={s.night ?? 0} hoverRegion={hover && s.sites[hover]?.region} />
              </g>
              <RoadBeds geo={geo} highlight={highlight} night={s.night ?? 0} />
            </Sheet>
          )}
          {view && (
            <Sheet geo={geo} tf={tf}>
              <Traffic geo={geo} night={s.night ?? 0} />
            </Sheet>
          )}
          {view && (
            <Sheet geo={geo} tf={tf}>
              <Bridges geo={geo} />
              <LandLabels geo={geo} pack={pack} uid={uid} />
              <RegionLabels pack={pack} geo={geo} control={s.control} zoom={zoom} sideLabel={sideLabel} />
              {pack.fog !== false && <Fog geo={geo} views={views} uid={uid} night={s.night} />}
            </Sheet>
          )}
          {view && (
            <svg
              ref={svg}
              className={`th-map absolute inset-0 w-full h-full ${pan.current?.moved ? 'is-panning' : ''}`}
              viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
              preserveAspectRatio="xMidYMid meet"
              onPointerDown={onBgDown}
              onPointerMove={(e) => drag?.kind !== 'deploy' && onMove(e)}
              onPointerUp={(e) => drag?.kind !== 'deploy' && onUp(e)}
              onPointerCancel={(e) => drag?.kind !== 'deploy' && onUp(e)}
              role="application"
              aria-label={`Peta ${pack.title}. Seret unit ke sebuah titik untuk memberi perintah.`}
            >
              <Defs uid={uid} />
              <Weather w={s.weather} uid={uid} />
              <Links pack={pack} s={s} links={previewLinks} uid={uid} names={pack.linkNames ?? {}} preview />
              <Links pack={pack} s={s} links={shownLinks} uid={uid} names={pack.linkNames ?? {}} focus={!!sel} />
              <Intents pack={pack} s={s} items={intents} uid={uid} />
              <Plans pack={pack} s={s} selected={selectedPlanUnit} uid={uid} onChipDown={(e, id) => startUnitDrag(e, id, true)} />
              {move && !drag && !radial && !sel && !crisis && <GuideArrow move={move} from={shown.find((u) => u.id === move.unit.id)?.pos ?? move.unit.pos} k={1 / Math.max(0.7, Math.min(1.6, zoom))} />}
              {drag?.kind === 'unit' && drag.live && <DragPreview preview={drag.preview} cursor={drag.cursor} from={drag.from ?? s.units[drag.unit]?.pos} ok={drag.ops?.length > 0} />}

              {Object.values(s.sites)
                .sort((a, b) => a.pos.y - b.pos.y)
                .map((x) => {
                  const isSel = sel === x.id;
                  const isNear = near.has(x.id);
                  const dragTarget = drag?.live && drag.target?.id === x.id;
                  const deployOk = validDeploy && x.owner === 'player';
                  return (
                    <SiteMark
                      key={x.id}
                      site={x}
                      uid={uid}
                      night={s.night}
                      zoomK={zoomK}
                      capture={captures[x.id]}
                      threatened={threatened.has(x.id)}
                      pack={pack}
                      selected={isSel}
                      hovered={hover === x.id}
                      target={dragTarget || deployOk}
                      dim={!!sel && !isSel && !isNear}
                      label={isSel || hover === x.id || isNear || (x.size ?? 0) >= 2 || !!x.owner || zoom > 1.25 || dragTarget || x.kind === 'slot'}
                      onDown={(e) => {
                        e.stopPropagation();
                        setSel((cur) => (cur === x.id ? null : x.id));
                        sfx.tick();
                      }}
                      onEnter={enter(x.id)}
                      onLeave={leave}
                    />
                  );
                })}
              {Object.entries(s.seen).map(([id, seen]) => {
                const u = s.units[id];
                if (!u || u.dead || visibleUnit(u) || s.t - seen.t > 30) return null;
                return <GhostContact key={`g${id}`} id={id} seen={seen} t={s.t} name={u.name} zoomK={zoomK} />;
              })}
              {shown.map((u) => (
                <UnitMark
                  key={u.id}
                  u={u}
                  t={s.t}
                  night={s.night}
                  zoomK={zoomK}
                  selected={sel === u.id}
                  hovered={hover === u.id}
                  target={drag?.live && drag.target?.id === u.id}
                  dim={!!sel && sel !== u.id && !near.has(u.id)}
                  label={u.side !== 'npc' && (sel === u.id || hover === u.id || near.has(u.id) || zoom > 1.5 || (u.side === 'player' && (u.leg || u.airTo || !u.at)))}
                  draggable={u.side === 'player'}
                  onDown={(e) => startUnitDrag(e, u.id)}
                  onEnter={enter(u.id)}
                  onLeave={leave}
                />
              ))}
              <Bursts items={bursts} />
              {pops.map((p) => (
                <g key={p.id} transform={`translate(${p.x},${p.y})`} pointerEvents="none">
                  <text className="wm-rise" textAnchor="middle" fontSize="15" fontWeight="800" fill={p.color} stroke="#14110c" strokeWidth="3.6" paintOrder="stroke">
                    {p.text}
                  </text>
                </g>
              ))}
              {focus && (
                <g pointerEvents="none">
                  <mask id={`${uid}-spot`}>
                    <rect x={view.x - 10} y={view.y - 10} width={view.w + 20} height={view.h + 20} fill="white" />
                    <circle cx={focus.x} cy={focus.y} r="95" fill="black" />
                  </mask>
                  <rect x={view.x - 10} y={view.y - 10} width={view.w + 20} height={view.h + 20} fill="rgba(6,6,6,0.5)" mask={`url(#${uid}-spot)`} />
                  <circle cx={focus.x} cy={focus.y} r="95" fill="none" stroke="#ff5b1f" strokeWidth="2.4" className="xp-breathe" />
                </g>
              )}
              <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={`url(#${uid}-vignette)`} pointerEvents="none" />
            </svg>
          )}

          {/* lens bar: relations appear only when asked for */}
          <LensBar pack={pack} lens={lens} setLens={setLens} counts={counts} />

          <AnimatePresence>
            {move && !drag && !radial && !sel && !crisis && (
              <NextMoveCard
                key={move.key}
                move={move}
                pack={pack}
                s={s}
                onDo={() => issue(move.unit.id, [{ to: move.site.id, op: move.op.id, target: move.site.id }], false)}
                onSkip={() => setSkipped((k) => new Set([...k, move.key]))}
                onOff={() => setGuide(false)}
              />
            )}
          </AnimatePresence>

          {drag?.live && drag.screen && wrap.current && <DragChip drag={drag} s={s} pack={pack} box={wrap.current.getBoundingClientRect()} />}

          {lensLegend.length > 0 && (
            <div className="absolute left-2 bottom-2 z-10 hidden sm:block pointer-events-none">
              <Legend pack={pack} types={lensLegend} roads={false} />
            </div>
          )}
          <div className="absolute right-2 bottom-2 z-10 flex flex-col gap-1">
            <button className="mod-icon" onClick={() => zoomBy(1 / 1.25)} aria-label="Perbesar">
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button className="mod-icon" onClick={() => zoomBy(1.25)} aria-label="Perkecil">
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button className="mod-icon" onClick={() => fit(true)} aria-label="Tampilkan seluruh peta">
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button className="mod-icon" onClick={() => setGuide(!guideOn)} aria-pressed={guideOn} aria-label={guideOn ? 'Matikan kompas' : 'Nyalakan kompas'} title="Kompas: satu langkah bagus sekarang" style={guideOn ? { color: '#8fd3ff', borderColor: '#8fd3ff' } : undefined}>
              <CompassIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          {radial && (
            <OpRadial
              at={radial.at}
              ops={radial.ops}
              eta={typeof radial.eta === 'number' ? `${radial.eta} langkah` : radial.eta}
              title={`${s.units[radial.unit]?.name} → ${s.sites[radial.target.id]?.name ?? s.units[radial.target.id]?.name}`}
              onPick={(o) => {
                issue(radial.unit, [{ to: radial.toSite, op: o.id, target: radial.target.id }], radial.append);
                setRadial(null);
              }}
              onMoveOnly={() => {
                if (radial.toSite) issue(radial.unit, [{ to: radial.toSite }], radial.append);
                setRadial(null);
              }}
              onClose={() => setRadial(null)}
            />
          )}

          {/* selection card: what this is, what it is tied to, what you can tell it */}
          <AnimatePresence>
            {sel && (s.sites[sel] || s.units[sel]) && !radial && !drag?.live && !crisis && (
              <SelectionCard key={sel} at={(() => {
                const p = s.sites[sel]?.pos ?? shown.find((u) => u.id === sel)?.pos ?? s.units[sel]?.pos;
                return toScreen(p.x, p.y);
              })()} size={size} onClose={() => setSel(null)}>
                <Inspector pack={pack} s={s} sel={sel} related={related} hoverType={hoverType} setHoverType={setHoverType} onClose={() => setSel(null)} onDoctrine={(id, rule) => rt.act({ type: 'doctrine', unit: id, rule })} onCancel={(id) => rt.act({ type: 'cancel', unit: id })} />
              </SelectionCard>
            )}
          </AnimatePresence>

          <Notice notice={crisis ? null : rt.notice} paused={rt.paused} onResume={rt.togglePause} onClose={rt.clearNotice} />
          {rt.started && rt.paused && !rt.notice && !crisis && !s.ended && (
            <div className="absolute left-1/2 -translate-x-1/2 bottom-3 z-10 pointer-events-none">
              <PausedBadge inline />
            </div>
          )}
          <StampToast stamp={stamp} />
          <AnimatePresence>
            {crisis && !s.ended && (
              <Crisis
                key={crisis.key}
                it={{ ...crisis, options: crisis.options.map(optionView) }}
                onHover={setCrisisHover}
                onChoose={(id) => {
                  setCrisisHover(null);
                  rt.choose(id);
                }}
              />
            )}
          </AnimatePresence>
          <AnimatePresence>
            {!rt.started && (
              <FieldPrimer
                key="coach"
                pack={pack}
                tips={[
                  { k: 'Wilayah', v: `Garis berpendar = siapa memegang ${pack.vocab?.region?.toLowerCase() ?? 'wilayah'} itu. Kota yang terang sedang kuat; gelembung di atasnya berarti ada masalah. Jarum di atas menunjukkan siapa unggul.` },
                  { k: 'Seret', v: `Seret ${pack.vocab?.unit?.toLowerCase() ?? 'unit'}mu ke sebuah titik. Rute menempel ke jalan; lepas untuk memilih operasi.` },
                  { k: 'Lensa', v: 'Peta tetap bersih. Pilih lensa di pojok kiri atas, atau ketuk sesuatu, untuk melihat relasinya saja.' },
                  { k: 'Cakrawala', v: 'Di bawah peta: ramalan pangsa. Arsir merah = lawan akan menyalip. Garis biru = akibat perintah yang sedang kamu timbang.' },
                ]}
                note="Medan ikut bermain: tanjakan memperlambat, hutan menyamarkan, punggung bukit menghalangi pandangan."
                onStart={rt.start}
              />
            )}
          </AnimatePresence>
          <AnimatePresence>
            {summary && (
              <Verdict
                key="end"
                kicker={`${clockLabel(pack.clock, s.t)} · ${pack.vocab?.score ?? 'Kendali'} akhir`}
                title={summary.share >= summary.enemyShare ? `${sideLabel('player')} memegang papan.` : `${sideLabel('enemy')} memegang papan.`}
                tone={summary.share >= summary.enemyShare ? 'good' : 'bad'}
                rows={[
                  { label: pack.vocab?.score ?? 'Kendali', value: pct(summary.share), tone: summary.share >= summary.enemyShare ? 'good' : 'bad' },
                  { label: sideLabel('enemy'), value: pct(summary.enemyShare) },
                  { label: `${pack.vocab?.site ?? 'Titik'} dipegang`, value: summary.sites },
                ]}
                objectives={summary.objectives}
                onCommit={onComplete ? () => onComplete(outputOfSpatial(pack, s)) : undefined}
                commitLabel={mode === 'arena' ? 'Lihat akibatnya' : 'Simpan hasil'}
                onReplay={onReplay}
              />
            )}
          </AnimatePresence>
        </div>

        {mode === 'lab' && (
          <aside className="hidden xl:block w-[260px] flex-none overflow-y-auto mod-scroll pr-1">
            <IntelLog pack={pack} items={log.slice(0, 18)} />
          </aside>
        )}
      </div>

      {/* ── resource, reinforcements, horizon ── */}
      <div className="flex-none grid grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 items-end pb-6">
        <div className="flex items-stretch gap-2 min-w-0">
          <div className="flex items-center gap-2 pl-2.5 pr-3 rounded-[12px] border shrink-0" style={{ borderColor: 'var(--xp-line-2)' }} title={pack.vocab?.resource ?? 'Sumber daya'}>
            <Coins className="h-4 w-4" style={{ color: '#ffc24b' }} />
            <span className="leading-tight">
              <span className="block xp-kicker">{pack.vocab?.resource ?? 'Sumber daya'}</span>
              <span className="block xp-mono text-[15px]">
                {res}
                <span className="text-[10px] ml-1" style={{ color: 'var(--xp-ink-3)' }}>
                  {pack.vocab?.resourceUnit ?? ''}
                </span>
              </span>
            </span>
          </div>
          <Toolbox items={tools} onDragStart={startDeploy} />
        </div>
        <div className="h-[78px] min-w-0">
          <Horizon
            t={s.t}
            duration={s.duration}
            past={past}
            future={future}
            ghost={ghost}
            ticks={ticks}
            marks={marks}
            legend={{ a: sideLabel('enemy').toLowerCase(), b: sideLabel('player').toLowerCase() }}
            status={horizonStatus}
            statusTone={(future.length > 1 ? future.some((p) => p.t > s.t && p.b < p.a) : !ahead) ? 'bad' : 'good'}
            ghostStatus={ghost ? `Jika diperintahkan: ${lead(ghost).toLowerCase()}` : null}
          />
        </div>
      </div>
    </div>
  );
}

/** The lens bar: one question per chip; the map stays clean until you ask. */
function LensBar({ pack, lens, setLens, counts }) {
  const list = pack.lenses ?? [];
  const cur = list.find((l) => l.type === lens);
  // the relation lenses fold behind one chip: a first look sees the map, not six questions
  const [open, setOpen] = useState(false);
  const shownList = open || lens ? list : [];
  return (
    <div className="absolute left-2 top-2 z-10 max-w-[calc(100%-16px)]" onPointerDown={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1 rounded-full p-1 overflow-x-auto mod-scroll" role="toolbar" aria-label="Lensa relasi" style={{ background: 'rgba(14,14,13,0.82)', border: '1px solid var(--xp-line-2)', backdropFilter: 'blur(4px)' }}>
        <button className="mod-chip h-7" aria-pressed={!lens} onClick={() => setLens(null)} title="Peta bersih: wilayah, jalan, unit">
          <Layers className="h-3 w-3" /> Peta
        </button>
        {list.length > 0 && !open && !lens && (
          <button className="mod-chip h-7" onClick={() => setOpen(true)} title="Lihat hubungan antar tempat: pasokan, tekanan, kepemilikan…">
            Hubungan ▸
          </button>
        )}
        {shownList.map((l) => (
          <button key={l.id} className="mod-chip h-7" aria-pressed={lens === l.type} onClick={() => setLens(lens === l.type ? null : l.type)} title={l.question}>
            <span className="h-2 w-2 rounded-full" style={{ background: LINK_C[l.type] }} />
            {l.label}
            {counts[l.type] ? (
              <span className="mod-mono text-[9.5px] opacity-70">{counts[l.type]}</span>
            ) : null}
          </button>
        ))}
      </div>
      {cur ? (
        <div className="mt-1 ml-2 inline-block rounded-full px-2.5 py-1 text-[11px]" style={{ background: 'rgba(14,14,13,0.82)', color: LINK_C[cur.type] }}>
          {cur.question}
        </div>
      ) : (
        // who is who, always one glance away
        <div className="mt-1 ml-1 inline-flex items-center gap-2.5 rounded-full px-2.5 py-1 text-[11px]" style={{ background: 'rgba(14,14,13,0.82)' }}>
          <span style={{ color: 'var(--side-player)' }}>● {pack.sides?.player?.label ?? 'Kamu'} = kamu</span>
          <span style={{ color: 'var(--side-enemy)' }}>● {pack.sides?.enemy?.label ?? 'Lawan'} = lawan</span>
          <span className="hidden sm:inline" style={{ color: 'var(--xp-ink-3)' }}>○ bebas</span>
        </div>
      )}
    </div>
  );
}

/** A floating card next to the thing you touched (bottom sheet on phones). */
function SelectionCard({ at, size, onClose, children }) {
  const narrow = size.w < 640;
  const left = at.x > size.w - 340 ? Math.max(8, at.x - 330) : Math.min(size.w - 316, at.x + 34);
  const top = Math.max(52, Math.min(size.h - 360, at.y - 120));
  return (
    <motion.div
      className={`absolute z-20 rounded-[14px] border shadow-2xl overflow-y-auto mod-scroll ${narrow ? 'left-2 right-2 bottom-2 max-h-[52%]' : 'w-[300px] max-h-[min(440px,80%)]'}`}
      style={{ ...(narrow ? {} : { left, top }), background: 'rgba(14,14,13,0.96)', borderColor: 'var(--xp-line-2)' }}
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="p-3">{children}</div>
    </motion.div>
  );
}

function DragChip({ drag, s, pack, box }) {
  const x = drag.screen.x - box.left;
  const y = drag.screen.y - box.top;
  const def = drag.ops?.[0];
  const name = drag.target ? s.sites[drag.target.id]?.name ?? s.units[drag.target.id]?.name : null;
  if (drag.kind === 'deploy') {
    const I = glyph(drag.pool.glyph);
    const ok = drag.target && s.sites[drag.target.id]?.owner === 'player';
    return (
      <div className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-[130%]" style={{ left: x, top: y }}>
        <div className="xp-paper flex items-center gap-2 px-2.5 py-1.5 text-[12px] font-bold shadow-xl" style={{ outline: ok ? '2px solid var(--target)' : 'none' }}>
          <I className="relative z-[1] h-4 w-4" />
          <span className="relative z-[1]">{ok ? `Turunkan di ${name}` : 'Lepas di titik milikmu'}</span>
        </div>
      </div>
    );
  }
  return (
    <div className="absolute z-20 pointer-events-none" style={{ left: x + 16, top: y + 16 }}>
      <div className="rounded-lg px-2.5 py-1.5 text-[12px] shadow-xl max-w-[230px]" style={{ background: 'rgba(14,14,13,0.95)', border: `1px solid ${drag.target ? 'var(--target)' : 'var(--xp-line-2)'}` }}>
        {drag.target ? (
          <>
            <div className="font-semibold truncate">{name}</div>
            <div className="mod-mono text-[10.5px] mt-0.5" style={{ color: 'var(--th-text-2)' }}>
              {drag.preview ? `tiba ±${drag.preview.ticks} langkah` : 'tidak ada jalur'}
              {drag.preview?.segments?.some((g) => g.risky.some(Boolean)) && <span style={{ color: 'var(--ln-threat)' }}> · lewat zona lawan</span>}
            </div>
            {def && (
              <div className="mod-mono text-[10.5px] mt-0.5" style={{ color: 'var(--target)' }}>
                lepas → {def.label}
                {def.forecast?.share ? ` (${def.forecast.share > 0 ? '+' : ''}${Math.round(def.forecast.share * 100)}% ${pack.vocab?.score?.toLowerCase() ?? ''})` : ''}
              </div>
            )}
          </>
        ) : (
          <span style={{ color: 'var(--th-text-2)' }}>Arahkan ke sebuah titik</span>
        )}
      </div>
    </div>
  );
}
