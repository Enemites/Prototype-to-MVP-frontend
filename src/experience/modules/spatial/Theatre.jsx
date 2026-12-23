// PLATFORM · Spatial Interaction surface — "Papan Teater" (Revisi 5).
//
// Designed for zero cognitive overload across any dynamic/adaptive content pack:
//   top    — slim bar: LIVE + compact clock/speed + TugOfWarBar + mission pills
//   field  — calm painted diorama (no fake traffic!), ≤ 3 diegetic hotspot
//            beacons, offscreen edge pings, and smart action-first popovers
//   bottom — unified SquadDock (resource + living units + reserve cards) +
//            compact Horizon (forecast + command ghost)
// Three seamless ways to command:
//   1. Target-First Smart Dispatch (tap any site/enemy → best unit pre-picked)
//   2. Unit-Aiming / Deploy-Aiming (tap unit/reserve in dock → tap glowing target)
//   3. Direct Drag-and-Drop (map unit or dock card → drop on target)
// Tactical auto-pause holds the clock while aiming/choosing so there is no panic.
//
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onExperience, onLive, onReplay }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AutoLoopIcon,
  BeaconToggleIcon,
  ChevronRightIcon,
  CloseIcon,
  CrisisMark,
  EventMark,
  FactionSwatch,
  FitViewIcon,
  LayersIcon,
  MoonIcon,
  PauseIcon,
  PlayIcon,
  ReinforceMark,
  ReticleIcon,
  ShiftMark,
  StormMark,
  SunIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './icons';
import { useRuntime } from '../kit/useRuntime';
import { Notice, StampToast, SoundToggle, clockLabel } from '../kit/Hud';
import { LiveTitle, Horizon, Crisis, PausedBadge } from '../kit/Shell';
import { optionView } from '../kit/crisis';
import { setupSpatial, tickSpatial, applySpatial, geographyOf, opsFor, previewRoute, outputOfSpatial, summarizeSpatial } from './engine';
import { smartDispatchFor, targetsForUnit, triageHotspots, ordersNow, isUnitBusy, objectiveSiteIds, archetypeOf } from './tactics';
import { Defs, LandCanvas, Sheet, WaterLife, Contours, LandLabels, Zones, RegionLabels, RoadBeds, Bridges, Weather, Fog } from './MapLayers';
import { SiteMark, UnitMark, GhostContact, Links, Intents, Plans, DragPreview, Bursts, SIDE_C, LINK_C, padOf } from './Entities';
import { Legend, IntelLog, OpRadial, TugOfWarBar, TargetActionCard, UnitControlCard, SquadDock } from './Panels';
import { OrderBar, HotspotBeacons, OffscreenPings } from './Guide';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import '../modules.css';

let UID = 0;
/** Keep the board on screen: never pan more than `slack` past the sheet's edge. */
function clampView(v, geo, slack = 0) {
  const s = typeof slack === 'number' ? { left: slack, right: slack, top: slack, bottom: slack } : slack;
  let { x, y } = v;
  if (v.w <= geo.W + s.left + s.right) x = Math.max(-s.left, Math.min(geo.W + s.right - v.w, x));
  else x = (geo.W - v.w) / 2;
  if (v.h <= geo.H + s.top + s.bottom) y = Math.max(-s.top, Math.min(geo.H + s.bottom - v.h, y));
  else y = (geo.H - v.h) / 2;
  return { ...v, x, y };
}
const pct = (v) => `${Math.round(v * 100)}%`;

export function Theatre({ pack, mode = 'lab', onComplete, onFeed, onExperience, onLive, onReplay }) {
  const uid = useMemo(() => `th${++UID}`, []);
  const geo = useMemo(() => geographyOf(pack), [pack]);
  const objIds = useMemo(() => objectiveSiteIds(pack), [pack]);
  const [log, setLog] = useState([]);
  const [bursts, setBursts] = useState([]);
  const [pops, setPops] = useState([]);
  const [stamp, setStamp] = useState(null);
  const [deltaPop, setDeltaPop] = useState(null);
  const [resGain, setResGain] = useState(null);
  const logId = useRef(0);
  const popSeq = useRef(0);
  const didDragRef = useRef(false);
  const panAnimRef = useRef(0);
  const cancelPan = useCallback(() => {
    if (panAnimRef.current) {
      cancelAnimationFrame(panAnimRef.current);
      panAnimRef.current = 0;
    }
  }, []);
  useEffect(() => () => cancelPan(), [cancelPan]);
  const sideLabel = useCallback((k) => pack.sides?.[k]?.label ?? k, [pack]);
  // the player's hands are busy (a unit in hand, choosing an action): framing voice lines wait
  const hands = useRef(false);

  // crisis calls must start the instant the world stops: warm their clips
  useEffect(() => {
    const crises = (pack.script ?? []).filter((e) => e.kind === 'crisis');
    voice.prime([...crises.map((e) => e.title), ...crises.flatMap((e) => (e.options ?? []).map((o) => o.after))].filter(Boolean));
  }, [pack]);

  const spawnBurst = useCallback((x, y, color, celebrate = false) => {
    const id = ++logId.current;
    setBursts((b) => [...b.slice(-8), { id, x, y, color, celebrate }]);
    setTimeout(() => setBursts((b) => b.filter((q) => q.id !== id)), celebrate ? 1800 : 1400);
  }, []);

  const spawnPop = useCallback((x, y, text, color) => {
    const id = ++logId.current;
    setPops((q) => [...q.slice(-6), { id, x, y, text, color }]);
    setTimeout(() => setPops((q) => q.filter((item) => item.id !== id)), 1700);
  }, []);

  const onEvent = useCallback(
    (e, s) => {
      if (!e.text) return;
      const id = ++logId.current;
      if (!e.quietFeed) setLog((l) => [{ ...e, id, t: s.t }, ...l].slice(0, 40));
      if (!e.quietFeed) onFeed?.({ text: e.text, tone: e.tone === 'caution' ? 'warn' : e.tone, t: clockLabel(pack.clock, s.t) });
      const at = e.burst ?? e.at ?? e.contact;
      const p = at && (s.sites[at]?.pos ?? s.units[at]?.pos);
      const celebrate = Boolean(e.capture === 'player' || (e.tone === 'good' && e.burst && e.sound === 'lights'));
      if (p && (e.burst || e.contact)) {
        const color = e.capture ? SIDE_C[e.capture] : e.contact ? 'var(--side-unknown)' : e.tone === 'good' ? 'var(--good)' : 'var(--bad)';
        spawnBurst(p.x, p.y, color, celebrate);
      }
      if (p && e.capture) {
        const text = e.capture === 'player' ? 'DIREBUT!' : e.capture === 'enemy' ? 'Lepas!' : 'Bergabung';
        spawnPop(p.x, p.y - 32, text, e.capture === 'player' ? '#62ffb6' : SIDE_C[e.capture]);
        if (e.capture === 'player') sfx.lights();
      } else if (p && celebrate) {
        spawnPop(p.x, p.y - 32, 'BERHASIL!', '#62ffb6');
        sfx.lights();
      }
      if (e.stamp) {
        const st = { id, tier: e.stamp, tone: e.tone, message: e.text };
        setStamp(st);
        setTimeout(() => setStamp((cur) => (cur?.id === id ? null : cur)), 2600);
        onExperience?.({ kind: 'stamp', tier: e.stamp, tone: e.tone, message: e.text });
        sfx.stamp();
      }
    },
    [pack, onFeed, onExperience, spawnBurst, spawnPop]
  );

  // ── interaction modes (declared before useRuntime so hold stays reactive) ──
  const [lens, setLens] = useState(null);
  const [focusTarget, setFocusTarget] = useState(null); // { id, kind, preferredUnitId? }
  const [aimUnit, setAimUnit] = useState(null);
  const [aimDeploy, setAimDeploy] = useState(null);
  const [unitDetail, setUnitDetail] = useState(null);
  const [hoverOrder, setHoverOrder] = useState(null);
  const [unitChoiceMap, setUnitChoiceMap] = useState({});
  const [hover, setHover] = useState(null);
  const [hoverType, setHoverType] = useState(null);
  const hoverTimer = useRef(0);
  const [hoverLive, setHoverLive] = useState(null);
  const [drag, setDrag] = useState(null);
  const [radial, setRadial] = useState(null);

  const tacticalHold = Boolean(focusTarget || aimUnit || aimDeploy || unitDetail || drag?.live || radial);
  hands.current = tacticalHold;

  const rt = useRuntime({
    init: () => setupSpatial(pack),
    tick: (s, o) => tickSpatial(pack, s, o?.quiet ? { ...o, cheap: true } : o),
    apply: (s, a) => applySpatial(pack, s, a),
    onEvent,
    hush: () => hands.current,
    hold: tacticalHold,
    onState: (s) => onLive?.({ share: s.share, enemyShare: s.enemyShare, resource: s.res.player, progress: s.t / (s.duration || 1), clock: clockLabel(pack.clock, s.t) }),
  });
  const s = rt.state;

  const clearModes = useCallback(() => {
    setFocusTarget(null);
    setAimUnit(null);
    setAimDeploy(null);
    setUnitDetail(null);
    setHoverOrder(null);
    setRadial(null);
    setUnitChoiceMap({});
  }, []);

  // reset hover/selection state on pack switch
  useEffect(() => {
    setUnitChoiceMap({});
  }, [focusTarget?.id]);

  // ── micro-reward deltas (share %, resource income) ─────────────────────
  const prevShareRef = useRef(s.share);
  const prevResRef = useRef(s.res.player);

  useEffect(() => {
    const diff = Math.round((s.share - prevShareRef.current) * 100);
    if (rt.started && Math.abs(diff) >= 1) {
      const id = ++popSeq.current;
      setDeltaPop({ id, val: diff });
      setTimeout(() => setDeltaPop((cur) => (cur?.id === id ? null : cur)), 1900);
    }
    prevShareRef.current = s.share;
  }, [s.share, rt.started]);

  useEffect(() => {
    const diff = Math.floor(s.res.player - prevResRef.current);
    if (rt.started && diff >= 5) {
      const id = ++popSeq.current;
      setResGain({ id, val: diff });
      setTimeout(() => setResGain((cur) => (cur?.id === id ? null : cur)), 1400);
    }
    prevResRef.current = s.res.player;
  }, [s.res.player, rt.started]);

  // ── view (pan / zoom) ──────────────────────────────────────────────────
  const wrap = useRef(null);
  const svg = useRef(null);
  const [size, setSize] = useState({ w: 1000, h: 640 });
  const [view, setView] = useState(null);
  const viewRef = useRef(null);
  const firstSite = useRef(null);
  viewRef.current = view;
  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = useCallback(
    (full) => {
      cancelPan();
      const bw = geo.W + 24;
      const bh = geo.H + 24;
      const A = size.w / Math.max(1, size.h);
      const wide = A >= bw / bh;
      let w;
      let h;
      if (full) {
        h = wide ? bh : bw / A;
        w = wide ? bh * A : bw;
      } else if (A > 1.05) {
        w = wide ? bw * 0.92 : bh * 0.86 * A;
        h = w / A;
      } else {
        h = bh * 0.72;
        w = h * A;
      }
      const home = Object.values(s.sites).find((x) => x.owner === 'player' && x.entry)?.pos ?? { x: geo.W / 2, y: geo.H / 2 };
      const at = !full && size.w < 640 && s.sites[firstSite.current]?.pos;
      if (at) return setView(clampView({ x: at.x - w * 0.5, y: at.y - h * 0.28, w, h }, geo, { left: 80, right: 80, top: 80, bottom: Math.round(h * 0.58) }));
      const cx = A > 1.05 ? (geo.W / 2) * 0.62 + home.x * 0.38 : home.x + 60;
      const cy = (geo.H / 2) * 0.65 + home.y * 0.35 + (full ? 0 : h * 0.09); // the order bar covers the bottom
      return setView(clampView({ x: cx - w / 2, y: cy - h / 2, w, h }, geo));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size.w, size.h, geo, cancelPan]
  );
  useEffect(() => {
    fit();
  }, [fit]);

  // Smooth pan preserving view.w / view.h (no auto-zoom) and placing target above mobile bottom sheet.
  const panToPos = useCallback(
    (pos, { mobileSheet = false } = {}) => {
      const cur = viewRef.current;
      if (!pos || !cur) return;
      const narrow = size.w < 640;
      let target;
      if (narrow && mobileSheet) {
        target = clampView(
          { ...cur, x: pos.x - cur.w * 0.5, y: pos.y - cur.h * 0.28 },
          geo,
          { left: 80, right: 80, top: 80, bottom: Math.round(cur.h * 0.58) }
        );
      } else if (narrow) {
        target = clampView({ ...cur, x: pos.x - cur.w * 0.5, y: pos.y - cur.h * 0.44 }, geo, 40);
      } else {
        const mx = cur.w * 0.16;
        const my = cur.h * 0.16;
        const inside = pos.x >= cur.x + mx && pos.x <= cur.x + cur.w - mx && pos.y >= cur.y + my && pos.y <= cur.y + cur.h - my;
        if (inside) return;
        target = clampView({ ...cur, x: pos.x - cur.w * 0.5, y: pos.y - cur.h * 0.45 }, geo, 40);
      }
      if (Math.hypot(target.x - cur.x, target.y - cur.y) < 4) return;
      cancelPan();
      const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        setView(target);
        return;
      }
      const startX = cur.x;
      const startY = cur.y;
      const startT = performance.now();
      const dur = 200;
      const step = (now) => {
        const p = Math.min(1, (now - startT) / dur);
        const e = 1 - (1 - p) ** 3;
        setView((v) => (v ? { ...v, x: startX + (target.x - startX) * e, y: startY + (target.y - startY) * e } : v));
        if (p < 1) panAnimRef.current = requestAnimationFrame(step);
        else panAnimRef.current = 0;
      };
      panAnimRef.current = requestAnimationFrame(step);
    },
    [geo, size.w, cancelPan]
  );
  const panTo = useCallback((pos) => panToPos(pos, { mobileSheet: false }), [panToPos]);

  const zoom = view ? 1400 / Math.max(view.w, (view.h * 1600) / 1000) : 1;
  const zoomK = Math.max(0.8, Math.min(1.3, 1 / Math.sqrt(Math.max(0.6, zoom))));
  // map units per screen px: names on the map are sized in screen px, so they stay readable on a phone
  const px = view ? Math.round((1 / Math.max(0.05, Math.min(size.w / view.w, size.h / view.h))) * 50) / 50 : 1;
  const labelK = Math.max(zoomK, Math.min(2.4, (12 * px) / 11));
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
    if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m);
    return { x: p.x - box.left, y: p.y - box.top };
  }, []);
  const zoomBy = useCallback(
    (k, cx, cy) => {
      cancelPan();
      setView((v) => {
        if (!v) return v;
        const nw = Math.max(380, Math.min(2600, v.w * k));
        const r = nw / v.w;
        const c = cx != null ? toWorld(cx, cy) : { x: v.x + v.w / 2, y: v.y + v.h / 2 };
        return { x: c.x - (c.x - v.x) * r, y: c.y - (c.y - v.y) * r, w: nw, h: v.h * r };
      });
    },
    [toWorld, cancelPan]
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

  // ── hover / relations / visibility ─────────────────────────────────────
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

  const sel = focusTarget?.id ?? unitDetail ?? aimUnit ?? null;
  const visibleUnit = useCallback((u) => !u.dead && (u.side !== 'enemy' || !s.fog || !!s.vis?.[u.id]), [s]);
  const related = useMemo(() => (sel ? s.links.filter((l) => l.a === sel || l.b === sel) : []), [s.links, sel]);
  const shownLinks = useMemo(() => {
    if (hoverType && sel) return related.filter((l) => l.type === hoverType);
    if (lens) return s.links.filter((l) => l.type === lens);
    return [];
  }, [s.links, sel, lens, related, hoverType]);
  const previewLinks = useMemo(
    () => (!sel && !aimUnit && !aimDeploy && hoverLive ? s.links.filter((l) => (l.a === hoverLive || l.b === hoverLive) && (!lens || l.type === lens)) : []),
    [s.links, sel, aimUnit, aimDeploy, hoverLive, lens]
  );
  const counts = useMemo(() => {
    const c = {};
    for (const l of s.links) c[l.type] = (c[l.type] ?? 0) + 1;
    return c;
  }, [s.links]);

  // at rest: up to three visible opponent intents aimed at you
  const intents = useMemo(() => {
    const list = Object.values(s.units).filter((u) => u.side === 'enemy' && visibleUnit(u) && u.intent && (u.leg || u.route.length || u.airTo || u.task));
    const mine = list.filter((u) => s.sites[u.intent.target]?.owner === 'player');
    return (lens === 'threat' ? list : mine).slice(0, lens === 'threat' ? 8 : 3);
  }, [s, visibleUnit, lens]);

  // ── attention-budget beacons (≤ 1 threat, ≤ 2 opportunities) ───────────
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
      /* private mode */
    }
  };
  const busyKey = Object.values(s.units)
    .filter((u) => u.side === 'player')
    .map((u) => `${u.id}${u.task ? 't' : ''}${u.leg || u.route?.length ? 'm' : ''}${u.dead ? 'x' : ''}`)
    .join('|');
  const hotspots = useMemo(
    () => (guideOn && !s.ended ? triageHotspots(pack, s, intents) : { threat: null, opportunities: [], all: [] }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [guideOn, s.ended, Math.floor(s.t / 3), busyKey, intents.map((u) => u.id + u.intent.target).join(), s.res.player >= 30, Object.values(s.sites).map((x) => `${x.id}:${x.owner ?? ''}:${x.strength < 40 ? 1 : 0}`).join()]
  );
  // the same few places, as orders: one tap each while someone is idle
  const orders = useMemo(() => ordersNow(pack, s, hotspots), [hotspots, s.res.player >= 60, s.res.player >= 90]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── smart dispatch & unit-aim maps ─────────────────────────────────────
  const threatened = useMemo(() => new Set(intents.map((u) => u.intent.target)), [intents]);
  const dispatch = useMemo(() => {
    if (!focusTarget) return null;
    return smartDispatchFor(pack, s, focusTarget.id, {
      preferredUnitId: focusTarget.preferredUnitId ?? null,
      threatened: threatened.has(focusTarget.id),
    });
  }, [pack, s, focusTarget, threatened]);

  const unitTargets = useMemo(
    () => (aimUnit ? targetsForUnit(pack, s, aimUnit, visibleUnit) : {}),
    [pack, s, aimUnit, visibleUnit]
  );

  // ── commands (auto-start time on first action!) ────────────────────────
  const ensureStarted = useCallback(() => {
    if (!rt.started) rt.start();
  }, [rt]);

  const issue = useCallback(
    (unitId, steps, append = false) => {
      ensureStarted();
      rt.act({ type: 'order', unit: unitId, steps, append });
      const tgtId = steps?.[0]?.target ?? steps?.[0]?.to;
      const p = tgtId && (s.sites[tgtId]?.pos ?? s.units[tgtId]?.pos);
      if (p) spawnBurst(p.x, p.y, '#8fd3ff', false);
      sfx.commit();
      haptic([10, 26, 12]);
      clearModes();
    },
    [ensureStarted, rt, s.sites, s.units, spawnBurst, clearModes]
  );

  const doDeploy = useCallback(
    (poolId, siteId) => {
      ensureStarted();
      rt.act({ type: 'deploy', pool: poolId, site: siteId });
      const p = s.sites[siteId]?.pos;
      if (p) spawnBurst(p.x, p.y, '#62ffb6', true);
      sfx.drop();
      haptic([8, 28, 10]);
      clearModes();
    },
    [ensureStarted, rt, s.sites, spawnBurst, clearModes]
  );

  // ── pointer / drag gestures ────────────────────────────────────────────
  const pan = useRef(null);
  const pointers = useRef(new Map());

  const snapTarget = useCallback(
    (w, unit) => {
      const k = (view?.w ?? 1600) / Math.max(1, size.w);
      const R = 42 * k;
      let best = null;
      for (const x of Object.values(s.sites)) {
        const d = Math.hypot(x.pos.x - w.x, x.pos.y - w.y);
        if (d < R && (!best || d < best.d)) best = { id: x.id, d, kind: 'site' };
      }
      if (unit)
        for (const e of Object.values(s.units)) {
          if (e.side !== 'enemy' || !visibleUnit(e)) continue;
          const d = Math.hypot(e.pos.x - w.x, e.pos.y - w.y);
          if (d < R * 0.85 && (!best || d < best.d)) best = { id: e.id, d, kind: 'unit' };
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

  const startUnitDrag = (e, unitId, { append = false, source = 'map' } = {}) => {
    if (source === 'map') e.stopPropagation();
    const u = s.units[unitId];
    if (!u) return;
    if (u.side !== 'player') {
      // tapping an enemy unit directly opens smart dispatch (or 1-tap attack if aiming)
      if (aimUnit) {
        const tgtInfo = unitTargets[unitId];
        if (tgtInfo?.affordableOps?.length === 1) {
          const op = tgtInfo.affordableOps[0];
          issue(aimUnit, [{ to: tgtInfo.toSite, op: op.id, target: unitId }]);
          return;
        }
        if (tgtInfo?.ops?.length) {
          setFocusTarget({ id: unitId, kind: 'unit', preferredUnitId: aimUnit });
          setAimUnit(null);
          panToPos(u.pos, { mobileSheet: true });
          return;
        }
      }
      setAimUnit(null);
      setAimDeploy(null);
      setUnitDetail(null);
      setFocusTarget((cur) => {
        const next = cur?.id === unitId ? null : { id: unitId, kind: 'unit' };
        if (next) panToPos(u.pos, { mobileSheet: true });
        return next;
      });
      sfx.tick();
      return;
    }
    const from = append ? null : u.pos;
    if (source === 'map') {
      try {
        svg.current?.setPointerCapture?.(e.pointerId);
      } catch {
        /* best-effort */
      }
    }
    setDrag({ kind: 'unit', unit: unitId, source, start: { x: e.clientX, y: e.clientY }, from, append, live: false });
  };

  const startDeployDrag = (e, poolItem) => {
    const p = s.pool.find((x) => x.id === poolItem.id);
    if (!p) return;
    setDrag({ kind: 'deploy', source: 'dock', pool: p, start: { x: e.clientX, y: e.clientY }, live: false });
  };

  const onMove = (e) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag) {
      const moved = Math.hypot(e.clientX - drag.start.x, e.clientY - drag.start.y) > 7;
      if (!moved && !drag.live) return;
      if (!drag.live) {
        didDragRef.current = true;
        sfx.lift();
        haptic(6);
        setFocusTarget(null);
        setUnitDetail(null);
      }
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
          if (u.mobility !== 'air' && !preview && u.at !== toSite) ops = [];
        } else {
          preview = null;
          ops = null;
        }
      }
      setDrag({ ...drag, live: true, cursor: w, screen: { x: e.clientX, y: e.clientY }, target: tgt, preview, ops });
      return;
    }
    const p = pan.current;
    if (!p) return;
    if (p.pinch && pointers.current.size === 2) {
      cancelPan();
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
    if (!p.moved && Math.hypot(dx, dy) < 6) return;
    cancelPan();
    p.moved = true;
    const k = p.view.w / Math.max(1, size.w);
    const kk = Math.max(k, p.view.h / Math.max(1, size.h));
    const sheetSlack = size.w < 640 && (focusTarget || unitDetail) ? { left: 80, right: 80, top: 80, bottom: Math.round(p.view.h * 0.58) } : 40;
    setView(clampView({ ...p.view, x: p.view.x - dx * kk, y: p.view.y - dy * kk }, geo, sheetSlack));
  };

  const onUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (drag) {
      const d = drag;
      setDrag(null);
      if (!d.live) {
        if (d.kind === 'unit' && d.source === 'map' && !d.append) {
          // map unit tap toggles Unit-Aiming mode
          setFocusTarget(null);
          setAimDeploy(null);
          setUnitDetail(null);
          setAimUnit((cur) => (cur === d.unit ? null : d.unit));
          sfx.tick();
        }
        return;
      }
      setTimeout(() => {
        didDragRef.current = false;
      }, 90);
      if (d.kind === 'deploy') {
        const site = d.target?.kind === 'site' ? s.sites[d.target.id] : null;
        if (site && site.owner === 'player') doDeploy(d.pool.id, site.id);
        else sfx.down();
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
      const affordable = ops.filter((o) => o.afford);
      if (affordable.length === 1 && !d.append) {
        issue(u.id, [{ to: toSite, op: affordable[0].id, target: tgt.id }], false);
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
    // interactive entities call stopPropagation() on pointerdown, so any non-moved tap here hit empty map space
    if (p && !p.moved && !p.pinch) clearModes();
  };

  useEffect(() => {
    if (drag?.source !== 'dock') return undefined;
    const mv = (e) => onMove(e);
    const up = (e) => onUp(e);
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  });

  // ── tap handlers for sites & SquadDock ─────────────────────────────────
  const handleSiteTap = useCallback(
    (siteId) => {
      const site = s.sites[siteId];
      if (!site) return;
      if (aimDeploy) {
        if (site.owner === 'player') {
          doDeploy(aimDeploy, siteId);
        } else {
          spawnPop(site.pos.x, site.pos.y - 26, 'Pilih titik milikmu', '#ffc24b');
          sfx.down();
        }
        return;
      }
      if (aimUnit) {
        const tgtInfo = unitTargets[siteId];
        if (tgtInfo) {
          if (tgtInfo.affordableOps.length === 1) {
            const op = tgtInfo.affordableOps[0];
            issue(aimUnit, [{ to: siteId, op: op.id, target: siteId }]);
            return;
          }
          if (tgtInfo.ops.length > 0) {
            setAimUnit(null);
            setFocusTarget({ id: siteId, kind: 'site', preferredUnitId: aimUnit });
            panToPos(site.pos, { mobileSheet: true });
            sfx.tick();
            return;
          }
        }
        // no ops for this unit here → pivot smoothly to Target-First Smart Dispatch
        setAimUnit(null);
        setFocusTarget({ id: siteId, kind: 'site' });
        panToPos(site.pos, { mobileSheet: true });
        sfx.tick();
        return;
      }
      setUnitDetail(null);
      setHoverOrder(null);
      setFocusTarget((cur) => {
        const next = cur?.id === siteId ? null : { id: siteId, kind: 'site' };
        if (next) panToPos(site.pos, { mobileSheet: true });
        return next;
      });
      sfx.tick();
    },
    [s.sites, aimDeploy, aimUnit, unitTargets, doDeploy, issue, spawnPop, panToPos]
  );

  const handleDockPickUnit = (unitId) => {
    if (didDragRef.current) return;
    setFocusTarget(null);
    setAimDeploy(null);
    setUnitDetail(null);
    setAimUnit((cur) => (cur === unitId ? null : unitId));
    sfx.tick();
  };

  const handleDockPickDeploy = (poolId) => {
    if (didDragRef.current) return;
    setFocusTarget(null);
    setAimUnit(null);
    setUnitDetail(null);
    setAimDeploy((cur) => (cur === poolId ? null : poolId));
    sfx.tick();
  };

  const handleOpenUnitSettings = (unitId) => {
    const u = s.units[unitId];
    setFocusTarget(null);
    setAimUnit(null);
    setAimDeploy(null);
    setHoverOrder(null);
    setUnitDetail((cur) => {
      const next = cur === unitId ? null : unitId;
      if (next && u?.pos) panToPos(u.pos, { mobileSheet: true });
      return next;
    });
    sfx.tick();
  };

  // keyboard: Esc clears, L cycles lenses
  useEffect(() => {
    const onKey = (e) => {
      if (e.target?.closest?.('input, textarea')) return;
      if (e.key === 'Escape') clearModes();
      else if (e.key === 'l' || e.key === 'L') {
        const order = [null, ...(pack.lenses ?? []).map((l) => l.type)];
        setLens((cur) => order[(order.indexOf(cur) + 1) % order.length]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pack, clearModes]);

  // a crisis brings its place into view and clears active modes
  const crisis = rt.interrupt;
  const [crisisHover, setCrisisHover] = useState(null);
  const focus = crisis?.focus && (s.sites[crisis.focus]?.pos ?? s.units[crisis.focus]?.pos);
  useEffect(() => {
    if (!focus) return;
    panTo(focus);
    clearModes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crisis?.key]);

  // ── unified route preview + Horizon ghost ──────────────────────────────
  const activePreview = useMemo(() => {
    if (drag?.kind === 'unit' && drag.live && drag.target) {
      const def = drag.ops?.[0];
      const toSite = drag.target.kind === 'site' ? drag.target.id : s.units[drag.target.id]?.at;
      return {
        preview: drag.preview,
        cursor: drag.cursor,
        from: drag.from ?? s.units[drag.unit]?.pos,
        ok: (drag.ops?.length ?? 0) > 0,
        eta: drag.preview?.ticks,
        color: def ? archetypeOf(def.kind).color : 'var(--target)',
        unitId: drag.unit,
        opId: def?.id ?? null,
        targetId: drag.target.id,
        toSite,
      };
    }
    if (hoverOrder?.preview) {
      return {
        preview: hoverOrder.preview,
        eta: hoverOrder.eta,
        color: hoverOrder.archetype?.color ?? '#8fd3ff',
        unitId: hoverOrder.unit?.id,
        opId: hoverOrder.op?.id ?? null,
        targetId: hoverOrder.targetId ?? null,
        toSite: hoverOrder.toSite ?? null,
      };
    }
    if (focusTarget && dispatch?.recommendations?.length) {
      const rec = dispatch.recommendations[0];
      const idx = unitChoiceMap[rec.op.id] ?? 0;
      const cand = rec.altUnits[idx % rec.altUnits.length] ?? rec;
      if (cand?.preview || rec.toSite) {
        return {
          preview: cand.preview,
          eta: cand.eta,
          color: rec.archetype.color,
          unitId: cand.unit.id,
          opId: rec.op.id,
          targetId: rec.targetId,
          toSite: rec.toSite,
        };
      }
    }
    if (aimUnit && hover && unitTargets[hover]?.preview) {
      const info = unitTargets[hover];
      return {
        preview: info.preview,
        eta: info.eta,
        color: info.archetype.color,
        unitId: aimUnit,
        opId: info.bestOp.id,
        targetId: info.id,
        toSite: info.toSite,
      };
    }
    return null;
  }, [drag, hoverOrder, focusTarget, dispatch, unitChoiceMap, aimUnit, hover, unitTargets, s.units]);

  // ── the horizon: your share against the rival's, now and ahead ─────────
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
  const ghost = useMemo(() => {
    if (span <= 0) return null;
    if (crisis && crisisHover) return [{ t: s.t, a: s.enemyShare, b: s.share }, ...proj((st) => applySpatial(pack, st, { type: 'crisis', option: crisisHover }))];
    if (activePreview?.unitId && activePreview?.opId && activePreview?.toSite) {
      return [
        { t: s.t, a: s.enemyShare, b: s.share },
        ...proj((st) =>
          applySpatial(pack, st, {
            type: 'order',
            unit: activePreview.unitId,
            steps: [{ to: activePreview.toSite, op: activePreview.opId, target: activePreview.targetId ?? activePreview.toSite }],
          })
        ),
      ];
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crisisHover, crisis?.key, activePreview?.unitId, activePreview?.opId, activePreview?.targetId]);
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
          icon: e.kind === 'spawn' ? ReinforceMark : e.kind === 'weather' ? StormMark : e.kind === 'crisis' ? CrisisMark : e.kind === 'site' ? ShiftMark : EventMark,
          text: e.mark ?? (e.kind === 'spawn' ? 'lawan bertambah' : e.kind === 'weather' ? (e.name ?? 'cuaca').toLowerCase() : e.kind === 'crisis' ? 'krisis' : e.kind === 'site' ? 'nilai berubah' : 'peristiwa'),
          tone: e.kind === 'crisis' || e.kind === 'spawn' ? 'bad' : e.kind === 'weather' ? 'info' : null,
          span: e.kind === 'weather' ? e.duration ?? 30 : 0,
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s.script.map((e) => `${e.done}${e.announced}`).join(''), s.t > 0]
  );

  const views = pack.fog === false ? [] : s.views ?? [];
  const highlight = useMemo(() => {
    if (!activePreview?.preview?.legs || activePreview.preview.legs === 'air') return null;
    return new Set(activePreview.preview.legs.map((l) => l.edge));
  }, [activePreview]);
  const captures = useMemo(() => {
    const c = {};
    for (const u of Object.values(s.units)) if (u.task && s.sites[u.task.target] && ['capture', 'partner', 'build'].includes(pack.ops?.[u.task.op]?.kind)) c[u.task.target] = { frac: u.task.prog / u.task.total, side: u.side };
    return c;
  }, [s, pack]);

  useEffect(() => {
    if (!s.ended) return undefined;
    const id = setTimeout(() => onComplete?.(outputOfSpatial(pack, rt.state)), 900);
    return () => clearTimeout(id);
  }, [s.ended]); // eslint-disable-line react-hooks/exhaustive-deps

  // after an order the map is yours for a moment: watch it start
  const [watch, setWatch] = useState(false);
  useEffect(() => {
    if (!watch) return undefined;
    const id = setTimeout(() => setWatch(false), 1500);
    return () => clearTimeout(id);
  }, [watch]);

  const barOn = orders.length > 0 && !watch && !focusTarget && !aimUnit && !aimDeploy && !unitDetail && !radial && !drag?.live && !crisis && !s.ended;
  // phones: the place the first order is about sits above the bar
  const barSite = barOn ? orders[0].site.id : null;
  firstSite.current = barSite;
  useEffect(() => {
    if (barSite && size.w < 640) panToPos(s.sites[barSite]?.pos, { mobileSheet: true });
  }, [barSite]); // eslint-disable-line react-hooks/exhaustive-deps
  const lensLegend = [...new Set([...shownLinks, ...previewLinks].map((l) => l.type))];
  if (intents.length && !lensLegend.includes('threat')) lensLegend.push('threat');

  const selectedPlanUnit = aimUnit ?? unitDetail ?? (focusTarget && s.units[focusTarget.id]?.side === 'player' ? focusTarget.id : null);
  const shown = useMemo(() => {
    const at = {};
    const out = [];
    for (const u of Object.values(s.units)) {
      if (!visibleUnit(u)) continue;
      if (u.at && !u.leg && !u.airTo && s.sites[u.at]) {
        const k = (at[u.at] = (at[u.at] ?? -1) + 1);
        const a = ([14, 166, -42, 222][k % 4] * Math.PI) / 180;
        const site = s.sites[u.at];
        const d = padOf(site) + 22;
        out.push({ ...u, pos: { x: site.pos.x + Math.cos(a) * d, y: site.pos.y + Math.sin(a) * d * 0.58 } });
      } else out.push(u);
    }
    return out;
  }, [s, visibleUnit]);

  // ── offscreen urgent pings ─────────────────────────────────────────────
  const offscreenItems = useMemo(() => {
    const list = [];
    if (hotspots.threat) {
      list.push({ id: hotspots.threat.key, label: `${hotspots.threat.site.name} ${hotspots.threat.label.toLowerCase()}`, pos: hotspots.threat.site.pos, siteId: hotspots.threat.site.id });
    }
    if (focus && crisis?.focus) {
      list.push({ id: `crisis:${crisis.key}`, label: 'Krisis!', pos: focus, siteId: s.sites[crisis.focus] ? crisis.focus : null });
    }
    return list;
  }, [hotspots.threat, focus, crisis, s.sites]);

  // ── aim badge builder ──────────────────────────────────────────────────
  const aimBadgeForSite = (site) => {
    if (aimDeploy) {
      if (site.owner === 'player') return { label: '+ Turunkan', color: '#62ffb6', afford: true };
      return null;
    }
    if (drag?.kind === 'deploy' && drag.live) {
      if (site.owner === 'player') return { label: '+ Lepas di sini', color: '#ffe08a', afford: true };
      return null;
    }
    if (aimUnit) {
      const info = unitTargets[site.id];
      if (!info) return null;
      const gain = info.gain >= 0.01 ? ` +${Math.round(info.gain * 100)}%` : '';
      return {
        label: `${info.bestOp.label}${gain}`,
        color: info.archetype.color,
        afford: info.afford,
      };
    }
    return null;
  };

  // ── slim header helpers (live situational state, no fixed win checklist) ──
  const ahead = s.share >= s.enemyShare;
  const siteCounts = useMemo(() => {
    let player = 0;
    let enemy = 0;
    let free = 0;
    for (const x of Object.values(s.sites)) {
      if (x.owner === 'player') player += 1;
      else if (x.owner === 'enemy') enemy += 1;
      else free += 1;
    }
    return { player, enemy, free };
  }, [s.sites]);
  const movingEnemies = useMemo(
    () => Object.values(s.units).filter((u) => u.side === 'enemy' && visibleUnit(u) && (u.leg || u.airTo || u.route?.length || u.task)).length,
    [s.units, visibleUnit]
  );
  const threatenedList = useMemo(() => [...threatened].map((id) => s.sites[id]).filter(Boolean), [threatened, s.sites]);
  const ticks = [0, 1 / 3, 2 / 3, 1].map((f) => ({ t: Math.round(f * s.duration), label: clockLabel(pack.clock, Math.round(f * s.duration)) }));
  const dayLight = (s.night ?? 0) < 0.5;
  const showBeacons = guideOn && !drag?.live && !radial && !crisis && !aimUnit && !aimDeploy && !focusTarget && !unitDetail;
  const screenAt = (id) => {
    const p = s.sites[id]?.pos ?? shown.find((u) => u.id === id)?.pos ?? s.units[id]?.pos;
    return p ? toScreen(p.x, p.y) : { x: size.w / 2, y: size.h / 2 };
  };

  return (
    <div className={`mod-root th-warm h-full w-full flex flex-col min-h-0 gap-2 overflow-y-auto lg:overflow-visible xp-noscroll ${mode === 'lab' ? 'px-2 sm:px-3 pt-2' : ''}`} style={{ background: 'transparent' }}>
      {/* ── slim top header (~54px) ── */}
      <div className="flex-none flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-1.5">
        <div className="flex flex-col gap-1 min-w-0 max-w-[280px] xl:max-w-[330px]">
          <div className="flex items-center gap-2 min-w-0">
            <LiveTitle title={pack.title} kicker={pack.mission} />
            {mode === 'lab' && (
              <span className="lg:hidden shrink-0 ml-auto">
                <SoundToggle />
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {dayLight ? <SunIcon className="h-3.5 w-3.5" style={{ color: '#ffb15e' }} /> : <MoonIcon className="h-3.5 w-3.5" style={{ color: '#dfe6ff' }} />}
            <span className="xp-mono text-[13.5px] font-medium tabular-nums whitespace-nowrap">{clockLabel(pack.clock, s.t)}</span>
            <button
              type="button"
              className="xp-btn h-6 w-6 p-0 grid place-items-center"
              onClick={rt.togglePause}
              aria-label={rt.paused ? 'Jalankan waktu (spasi)' : 'Jeda (spasi)'}
              title="Spasi"
              style={rt.paused && rt.started ? { borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' } : undefined}
            >
              {rt.paused ? <PlayIcon className="h-3 w-3" /> : <PauseIcon className="h-3 w-3" />}
            </button>
            <div className="flex rounded-full border overflow-hidden" style={{ borderColor: 'var(--xp-line-2)' }} role="radiogroup" aria-label="Kecepatan waktu">
              {[1, 2, 4].map((v, i) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={rt.speed === v}
                  onClick={() => rt.setSpeed(v)}
                  className="xp-mono text-[12px] h-5 w-6"
                  style={{ background: rt.speed === v ? 'var(--xp-ink)' : 'transparent', color: rt.speed === v ? 'var(--xp-bg)' : 'var(--xp-ink-2)' }}
                  title={`Tombol ${i + 1}`}
                >
                  {v}×
                </button>
              ))}
            </div>
            {rt.held && (
              <span className="text-[12px] px-1.5 py-0.5 rounded-full border whitespace-nowrap" style={{ color: '#ffc24b', borderColor: 'rgba(255,194,75,0.55)', background: 'rgba(255,194,75,0.12)' }}>
                Membidik
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 min-w-[200px] sm:min-w-[260px] flex justify-center">
          <TugOfWarBar pack={pack} s={s} deltaPop={deltaPop} />
        </div>

        <div className="hidden lg:flex items-center gap-2 shrink-0" data-testid="spatial-situation">
          <div
            className="flex items-center gap-2.5 rounded-full px-2.5 h-8 border text-[12px] tabular-nums"
            style={{ background: 'rgba(13,17,24,0.82)', borderColor: 'var(--xp-line-2)' }}
            title={`Kepemilikan ${pack.vocab?.site?.toLowerCase() ?? 'titik'} saat ini`}
          >
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--side-player)' }}>
              <FactionSwatch side="player" size={8} /> {siteCounts.player}
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--side-enemy)' }}>
              <FactionSwatch side="enemy" size={8} /> {siteCounts.enemy}
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--xp-ink-3)' }}>
              <FactionSwatch side="free" size={8} /> {siteCounts.free}
            </span>
          </div>
          {threatenedList.length > 0 ? (
            <button
              type="button"
              onClick={() => panTo(threatenedList[0].pos)}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 h-8 border xp-mono text-[12px] font-semibold whitespace-nowrap hover:brightness-110 transition-all"
              style={{ background: 'rgba(255,94,77,0.16)', borderColor: 'rgba(255,94,77,0.6)', color: '#ffd5cd' }}
              title={`Sorot ${threatenedList[0].name}`}
            >
              <span className="h-1.5 w-1.5 rounded-full th-pulse" style={{ background: '#ff5e4d' }} />
              {threatenedList.length} terancam
            </button>
          ) : movingEnemies > 0 ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 h-8 border xp-mono text-[12px] whitespace-nowrap"
              style={{ background: 'rgba(13,17,24,0.72)', borderColor: 'var(--xp-line-2)', color: 'var(--xp-ink-2)' }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: '#ff8a5c' }} />
              {movingEnemies} gerak lawan
            </span>
          ) : null}
          {mode === 'lab' && <SoundToggle />}
        </div>
      </div>

      {/* ── field ── */}
      <div className="flex-1 min-h-[380px] lg:min-h-0 flex gap-3">
        <div
          ref={wrap}
          className={`relative flex-1 min-w-0 min-h-[320px] rounded-[18px] border overflow-clip ${rt.paused && rt.started ? 'mod-paused' : ''} ${rt.held ? 'th-tactical-hold' : ''}`}
          style={{ borderColor: rt.held ? 'rgba(255,194,75,0.55)' : rt.paused && rt.started && !crisis ? 'rgba(255,194,75,0.45)' : 'var(--xp-line-2)', background: '#11161f' }}
        >
          {view && <LandCanvas land={geo.land} tf={tf} night={s.night ?? 0} />}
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
          {/* NOTE: decorative Traffic layer intentionally omitted so ONLY real units move on roads */}
          {view && (
            <Sheet geo={geo} tf={tf}>
              <Bridges geo={geo} />
              {px < 1.35 && <LandLabels geo={geo} pack={pack} uid={uid} px={px} />}
              <RegionLabels pack={pack} geo={geo} control={s.control} zoom={zoom} px={px} sideLabel={sideLabel} />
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
              onPointerMove={(e) => drag?.source !== 'dock' && onMove(e)}
              onPointerUp={(e) => drag?.source !== 'dock' && onUp(e)}
              onPointerCancel={(e) => drag?.source !== 'dock' && onUp(e)}
              role="application"
              aria-label={`Peta ${pack.title}. Ketuk titik atau unit untuk memberi perintah.`}
            >
              <Defs uid={uid} />
              <Weather w={s.weather} uid={uid} />
              <Links pack={pack} s={s} links={previewLinks} uid={uid} names={pack.linkNames ?? {}} preview />
              <Links pack={pack} s={s} links={shownLinks} uid={uid} names={pack.linkNames ?? {}} focus={!!hoverType} />
              <Intents pack={pack} s={s} items={intents} uid={uid} />
              <Plans pack={pack} s={s} selected={selectedPlanUnit} uid={uid} onChipDown={(e, id) => startUnitDrag(e, id, { append: true, source: 'map' })} />
              {activePreview && (
                <DragPreview
                  preview={activePreview.preview}
                  cursor={activePreview.cursor}
                  from={activePreview.from}
                  ok={activePreview.ok !== false}
                  eta={activePreview.eta}
                  color={activePreview.color}
                />
              )}

              {Object.values(s.sites)
                .sort((a, b) => a.pos.y - b.pos.y)
                .map((x) => {
                  const isSel = focusTarget?.id === x.id;
                  const dragTarget = drag?.live && drag.target?.id === x.id;
                  const aimOpt = aimBadgeForSite(x);
                  const dim = Boolean(
                    (aimUnit && !aimOpt) ||
                      (aimDeploy && !aimOpt) ||
                      (drag?.kind === 'deploy' && drag.live && !aimOpt)
                  );
                  return (
                    <SiteMark
                      key={x.id}
                      site={x}
                      uid={uid}
                      night={s.night}
                      zoomK={zoomK}
                      labelK={labelK}
                      capture={captures[x.id]}
                      threatened={threatened.has(x.id)}
                      pack={pack}
                      isObjective={false}
                      aimOption={aimOpt}
                      selected={isSel}
                      hovered={hover === x.id}
                      target={dragTarget}
                      dim={dim}
                      label={isSel || hover === x.id || (x.size ?? 0) >= 2 || !!x.owner || zoom > 1.2 || dragTarget || x.kind === 'slot' || !!aimOpt}
                      onDown={(e) => {
                        e.stopPropagation();
                        handleSiteTap(x.id);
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
              {shown.map((u) => {
                const isSel = aimUnit === u.id || unitDetail === u.id || focusTarget?.id === u.id;
                const aimEnemy = aimUnit && u.side === 'enemy' ? Boolean(unitTargets[u.id]) : false;
                const dim = Boolean((aimUnit && u.id !== aimUnit && !aimEnemy) || aimDeploy);
                return (
                  <UnitMark
                    key={u.id}
                    u={u}
                    t={s.t}
                    night={s.night}
                    zoomK={zoomK}
                    labelK={labelK}
                    selected={isSel}
                    hovered={hover === u.id}
                    target={(drag?.live && drag.target?.id === u.id) || aimEnemy}
                    idle={u.side === 'player' && !isUnitBusy(u)}
                    dim={dim}
                    label={u.side !== 'npc' && (isSel || hover === u.id || zoom > 1.45 || (u.side === 'player' && (u.leg || u.airTo || !u.at)))}
                    draggable={u.side === 'player'}
                    onDown={(e) => startUnitDrag(e, u.id, { source: 'map' })}
                    onEnter={enter(u.id)}
                    onLeave={leave}
                  />
                );
              })}

              {/* ≤ 3 diegetic beacons (≤ 1 threat, ≤ 2 opportunities) */}
              {showBeacons && (
                <HotspotBeacons
                  hotspots={hotspots}
                  started={rt.started}
                  shownUnits={shown}
                  k={Math.max(1 / Math.max(0.7, Math.min(1.55, zoom)), Math.min(2.4, (12 * px) / 10.2))}
                  onPickSite={handleSiteTap}
                />
              )}

              <Bursts items={bursts} />
              {pops.map((p) => (
                <g key={p.id} transform={`translate(${p.x},${p.y})`} pointerEvents="none">
                  <text className="wm-rise" textAnchor="middle" fontSize="15.5" fontWeight="800" fill={p.color} stroke="#14110c" strokeWidth="3.8" paintOrder="stroke">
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

          {/* Offscreen threat/crisis directional pings */}
          <OffscreenPings
            items={offscreenItems}
            view={view}
            size={size}
            onFocus={(pos, siteId) => {
              panTo(pos);
              if (siteId && !crisis) handleSiteTap(siteId);
            }}
          />

          {/* lens bar: compact by default */}
          <LensBar pack={pack} lens={lens} setLens={setLens} counts={counts} siteCounts={siteCounts} showKey={rt.started} />

          {/* Aiming banner (Unit-Aiming or Deploy-Aiming) */}
          <AnimatePresence>
            {(aimUnit || aimDeploy) && !crisis && !s.ended && (
              <motion.div
                key={aimUnit ?? aimDeploy}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute inset-x-0 top-12 sm:top-2.5 z-20 flex justify-center px-2 pointer-events-none"
              >
                <div
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-full px-3 py-1.5 border shadow-xl text-[12px]"
                  style={{ background: 'rgba(13,13,12,0.94)', borderColor: aimDeploy ? '#62ffb6' : '#8fb3ff' }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <ReticleIcon className="h-3.5 w-3.5 shrink-0" style={{ color: aimDeploy ? '#62ffb6' : '#8fb3ff' }} />
                  <span className="truncate max-w-[230px] sm:max-w-none">
                    {aimDeploy ? (
                      <>
                        <b>{s.pool.find((p) => p.id === aimDeploy)?.name}</b>, ketuk titik milikmu
                      </>
                    ) : (
                      <>
                        <b>{s.units[aimUnit]?.name}</b> siap, ketuk titik menyala
                      </>
                    )}
                  </span>
                  {aimUnit && (
                    <button
                      type="button"
                      onClick={() => handleOpenUnitSettings(aimUnit)}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold"
                      style={{ background: 'rgba(255,210,125,0.16)', color: '#ffd27d' }}
                    >
                      <AutoLoopIcon className="h-3 w-3" /> Otomasi
                    </button>
                  )}
                  <button type="button" onClick={clearModes} className="mod-icon h-6 w-6 rounded-full" aria-label="Batal">
                    <CloseIcon className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {barOn && <OrderBar pack={pack} orders={orders} threat={hotspots.threat} started={rt.started} clock={(n) => clockLabel(pack.clock, s.t + n)} onPick={(o) => { setWatch(true); panToPos(o.site.pos); if (o.pool)  doDeploy(o.pool.id, o.site.id); else issue(o.unit.id, [{ to: o.site.id, op: o.op.id, target: o.site.id }]); }} cost={(n) => `${n} ${pack.vocab?.resourceUnit ?? pack.resource?.unit ?? ''}`.trim()} />}

          {drag?.live && drag.screen && wrap.current && <DragChip drag={drag} s={s} pack={pack} box={wrap.current.getBoundingClientRect()} />}

          {lens && lensLegend.length > 0 && (
            <div className="absolute left-2 bottom-2 z-10 hidden sm:block pointer-events-none">
              <Legend pack={pack} types={lensLegend} roads={false} />
            </div>
          )}
          <div className="sp-zoom absolute right-2 top-2 sm:top-auto sm:bottom-2 z-10 flex flex-col gap-1">
            <button type="button" className="mod-icon" onClick={() => zoomBy(1 / 1.25)} aria-label="Perbesar">
              <ZoomInIcon className="h-3.5 w-3.5" />
            </button>
            <button type="button" className="mod-icon" onClick={() => zoomBy(1.25)} aria-label="Perkecil">
              <ZoomOutIcon className="h-3.5 w-3.5" />
            </button>
            <button type="button" className="mod-icon" onClick={() => fit(true)} aria-label="Tampilkan seluruh peta">
              <FitViewIcon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              className="mod-icon"
              onClick={() => setGuide(!guideOn)}
              aria-pressed={guideOn}
              aria-label={guideOn ? 'Matikan suar saran' : 'Nyalakan suar saran'}
              title="Suar saran (maks. 3 penanda di peta)"
              style={guideOn ? { color: '#8fd3ff', borderColor: '#8fd3ff' } : undefined}
            >
              <BeaconToggleIcon className="h-3.5 w-3.5" />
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

          {/* Target-First Smart Dispatch popover */}
          <AnimatePresence>
            {focusTarget && dispatch?.target && !radial && !drag?.live && !crisis && (
              <TargetActionCard
                key={focusTarget.id}
                pack={pack}
                s={s}
                dispatch={dispatch}
                at={screenAt(focusTarget.id)}
                size={size}
                related={related}
                unitChoiceMap={unitChoiceMap}
                onCycleUnit={(opId, len) =>
                  setUnitChoiceMap((m) => ({ ...m, [opId]: ((m[opId] ?? 0) + 1) % len }))
                }
                onExecute={(rec) =>
                  issue(rec.unit.id, [{ to: rec.toSite, op: rec.op.id, target: rec.targetId }], false)
                }
                onMoveOnly={(mf) => issue(mf.unit.id, [{ to: mf.toSite }], false)}
                onDeploy={doDeploy}
                onHoverOrder={setHoverOrder}
                hoverType={hoverType}
                setHoverType={setHoverType}
                onClose={clearModes}
              />
            )}
          </AnimatePresence>

          {/* Unit automation / settings popover */}
          <AnimatePresence>
            {unitDetail && s.units[unitDetail] && !focusTarget && !radial && !drag?.live && !crisis && (
              <UnitControlCard
                key={unitDetail}
                pack={pack}
                s={s}
                unit={s.units[unitDetail]}
                related={related}
                at={screenAt(unitDetail)}
                size={size}
                onDoctrine={(id, rule) => rt.act({ type: 'doctrine', unit: id, rule })}
                onCancel={(id) => rt.act({ type: 'cancel', unit: id })}
                onAim={(id) => {
                  setUnitDetail(null);
                  setAimUnit(id);
                }}
                hoverType={hoverType}
                setHoverType={setHoverType}
                onClose={clearModes}
              />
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
        </div>

        {mode === 'lab' && (
          <aside className="hidden xl:block w-[252px] flex-none overflow-y-auto mod-scroll pr-1">
            <IntelLog pack={pack} items={log.slice(0, 18)} />
          </aside>
        )}
      </div>

      {/* ── unified Squad Dock + compact Horizon ── */}
      <div className="flex-none grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(260px,29%)] gap-x-4 gap-y-2 items-end pb-5">
        <SquadDock
          pack={pack}
          s={s}
          aimUnit={aimUnit}
          aimDeploy={aimDeploy}
          onPickUnit={handleDockPickUnit}
          onDragUnit={(e, id) => startUnitDrag(e, id, { source: 'dock' })}
          onOpenUnitSettings={handleOpenUnitSettings}
          onPickDeploy={handleDockPickDeploy}
          onDragDeploy={startDeployDrag}
          resGain={resGain}
        />
        <div className="h-[66px] min-w-0">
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
function LensBar({ pack, lens, setLens, counts, siteCounts, showKey = true }) {
  const list = pack.lenses ?? [];
  const cur = list.find((l) => l.type === lens);
  const [open, setOpen] = useState(false);
  const shownList = open || lens ? list : [];
  return (
    <div className="absolute left-2 top-2 z-10 max-w-[calc(100%-64px)]" onPointerDown={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1 rounded-full p-1 overflow-x-auto mod-scroll" role="toolbar" aria-label="Lensa relasi" style={{ background: 'rgba(13,17,24,0.84)', border: '1px solid var(--xp-line-2)', backdropFilter: 'blur(4px)' }}>
        <button type="button" className="mod-chip h-6 text-[12px]" aria-pressed={!lens} onClick={() => setLens(null)} title="Peta bersih: wilayah, jalan, unit">
          <LayersIcon className="h-3 w-3" /> Peta
        </button>
        {list.length > 0 && !open && !lens && (
          <button type="button" className="mod-chip h-6 text-[12px]" onClick={() => setOpen(true)} title="Lihat hubungan antar tempat">
            Lensa <ChevronRightIcon className="h-2.5 w-2.5" />
          </button>
        )}
        {shownList.map((l) => (
          <button key={l.id} type="button" className="mod-chip h-6 text-[12px]" aria-pressed={lens === l.type} onClick={() => setLens(lens === l.type ? null : l.type)} title={l.question}>
            <span className="h-2 w-2 rounded-full" style={{ background: LINK_C[l.type] }} />
            {l.label}
            {counts[l.type] ? <span className="mod-mono text-[12px] opacity-70">{counts[l.type]}</span> : null}
          </button>
        ))}
      </div>
      {cur ? (
        <div className="mt-1 ml-1.5 inline-block rounded-full px-2.5 py-0.5 text-[12px]" style={{ background: 'rgba(13,17,24,0.84)', color: LINK_C[cur.type] }}>
          {cur.question}
        </div>
      ) : (
        showKey && (
          <div className="mt-1 ml-1 inline-flex items-center gap-2.5 rounded-full px-2.5 py-0.5 text-[12px]" style={{ background: 'rgba(13,17,24,0.78)' }}>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--side-player)' }}>
              <FactionSwatch side="player" size={8} /> {pack.sides?.player?.label ?? 'Kamu'}
              {siteCounts && <b className="xp-mono tabular-nums ml-0.5">{siteCounts.player}</b>}
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--side-enemy)' }}>
              <FactionSwatch side="enemy" size={8} /> {pack.sides?.enemy?.label ?? 'Lawan'}
              {siteCounts && <b className="xp-mono tabular-nums ml-0.5">{siteCounts.enemy}</b>}
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--xp-ink-3)' }}>
              <FactionSwatch side="free" size={8} /> bebas
              {siteCounts && <b className="xp-mono tabular-nums ml-0.5">{siteCounts.free}</b>}
            </span>
          </div>
        )
      )}
    </div>
  );
}

function DragChip({ drag, s, pack, box }) {
  const x = drag.screen.x - box.left;
  const y = drag.screen.y - box.top;
  const def = drag.ops?.[0];
  const name = drag.target ? s.sites[drag.target.id]?.name ?? s.units[drag.target.id]?.name : null;
  if (drag.kind === 'deploy') {
    const ok = drag.target && s.sites[drag.target.id]?.owner === 'player';
    return (
      <div className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-[130%]" style={{ left: x, top: y }}>
        <div className="xp-paper flex items-center gap-2 px-2.5 py-1.5 text-[12px] font-bold shadow-xl" style={{ outline: ok ? '2px solid var(--target)' : 'none' }}>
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
            <div className="mod-mono text-[12px] mt-0.5" style={{ color: 'var(--th-text-2)' }}>
              {drag.preview ? `tiba ±${drag.preview.ticks} langkah` : 'tidak ada jalur'}
              {drag.preview?.segments?.some((g) => g.risky.some(Boolean)) && <span style={{ color: 'var(--ln-threat)' }}> · lewat zona lawan</span>}
            </div>
            {def && (
              <div className="mod-mono text-[12px] mt-0.5" style={{ color: 'var(--target)' }}>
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
