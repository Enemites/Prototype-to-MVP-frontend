// PLATFORM · Spatial Interaction surface — "Papan Teater".
//
// Grammar: SEE (territory = score, roads = movement) → ASK (lens / select a
// thing to see only its relations) → DRAG (a unit to a place; the route snaps
// to roads with ETA and risk) → DROP (≤4 valid operations, default first) →
// WATCH (time runs, opponents show intent, consequences ripple).
//
// Props: { pack, mode: 'lab'|'arena', onComplete(output), onFeed, onExperience, onLive }

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { useRuntime } from '../kit/useRuntime';
import { Clock, Notice, StampToast, Briefing, EndCard, SoundToggle, clockLabel } from '../kit/Hud';
import { glyph } from '../kit/glyphs';
import { setupSpatial, tickSpatial, applySpatial, geographyOf, opsFor, previewRoute, outputOfSpatial, summarizeSpatial } from './engine';
import { Defs, LandSheet, SheetFrame, Areas, RegionLabels, Roads, Night, Weather, Fog } from './MapLayers';
import { SiteMark, UnitMark, GhostContact, Links, Intents, Plans, DragPreview, Bursts, SIDE_C } from './Entities';
import { Scoreboard, Resource, LensRail, Objectives, Legend, Inspector, IntelLog, Reserve, TimeStrip, OpRadial } from './Panels';
import { sfx, haptic } from '../../sound';
import '../modules.css';

let UID = 0;

export function Theatre({ pack, mode = 'lab', onComplete, onFeed, onExperience, onLive, onReplay }) {
  const uid = useMemo(() => `th${++UID}`, []);
  const geo = useMemo(() => geographyOf(pack), [pack]);
  const [log, setLog] = useState([]);
  const [bursts, setBursts] = useState([]);
  const [stamp, setStamp] = useState(null);
  const logId = useRef(0);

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
    tick: (s, o) => tickSpatial(pack, s, o),
    apply: (s, a) => applySpatial(pack, s, a),
    onEvent,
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
  const fit = useCallback((full) => {
    // fit the land, not the canvas
    const b = { x0: 0, y0: 0, x1: geo.W, y1: geo.H };
    const bw = b.x1 - b.x0 + 24;
    const bh = b.y1 - b.y0 + 24;
    const A = size.w / Math.max(1, size.h);
    let w;
    let h;
    if (A > 1.05) {
      if (A >= bw / bh) {
        h = bh;
        w = h * A;
      } else {
        w = bw;
        h = w / A;
      }
    } else {
      // phones: keep most of the height, start centred on the player's home
      h = bh * 0.8;
      w = h * A;
    }
    const home = Object.values(s.sites).find((x) => x.owner === 'player' && x.entry)?.pos ?? { x: geo.W / 2, y: geo.H / 2 };
    const mx = (b.x0 + b.x1) / 2;
    const my = (b.y0 + b.y1) / 2;
    // open a little inside the area, leaning towards home — "fit" shows the whole sheet
    const z = full ? 1 : 0.8;
    const cx = A > 1.05 ? mx * 0.55 + home.x * 0.45 : home.x + 80;
    const cy = my * 0.6 + home.y * 0.4;
    setView({ x: cx - (w * z) / 2, y: cy - (h * z) / 2, w: w * z, h: h * z });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, geo]);
  useEffect(() => {
    fit();
  }, [fit]);
  const zoom = view ? 1400 / Math.max(view.w, (view.h * 1600) / 1000) : 1;
  const zoomK = Math.max(0.75, Math.min(1.25, 1 / Math.sqrt(Math.max(0.6, zoom))));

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

  // ── gestures ───────────────────────────────────────────────────────────
  const [drag, setDrag] = useState(null); // {kind:'unit'|'deploy', unit|pool, from, cursor, target, preview, append}
  const [radial, setRadial] = useState(null);
  const pan = useRef(null);
  const pointers = useRef(new Map());

  const snapTarget = useCallback(
    (w, unit) => {
      const k = (view?.w ?? 1600) / Math.max(1, size.w);
      const R = 34 * k;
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
    setView({ ...p.view, x: p.view.x - dx * kk, y: p.view.y - dy * kk });
  };

  const onUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (drag) {
      const d = drag;
      setDrag(null);
      if (!d.live) {
        // a click, not a drag → select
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
      const sc = toScreen(tgt.kind === 'site' ? s.sites[tgt.id].pos.x : s.units[tgt.id].pos.x, tgt.kind === 'site' ? s.sites[tgt.id].pos.y : s.units[tgt.id].pos.y);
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

  const startDeploy = (e, p) => {
    e.preventDefault();
    setDrag({ kind: 'deploy', pool: p, start: { x: e.clientX, y: e.clientY }, live: false });
    // the reserve card lives outside the svg; listen on window for this drag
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
  const summary = s.ended ? summarizeSpatial(pack, s) : null;
  const lensLegend = [...new Set([...shownLinks, ...previewLinks].map((l) => l.type))];
  if (intents.length && !lensLegend.includes('threat')) lensLegend.push('threat');

  const selectedPlanUnit = sel && s.units[sel]?.side === 'player' ? sel : null;
  // units standing at a site fan out around it so frames never stack
  const shown = useMemo(() => {
    const at = {};
    const out = [];
    for (const u of Object.values(s.units)) {
      if (!visibleUnit(u)) continue;
      if (u.at && !u.leg && !u.airTo && s.sites[u.at]) {
        const k = (at[u.at] = (at[u.at] ?? -1) + 1);
        // park around the foot of the site; its pennant and label own the top
        const a = ([115, 65, 155, 25][k % 4] * Math.PI) / 180;
        const site = s.sites[u.at];
        const d = (site.kind === 'slot' ? 16 : 18 + (site.size ?? 1) * 7) + 12;
        out.push({ ...u, pos: { x: site.pos.x + Math.cos(a) * d, y: site.pos.y + Math.sin(a) * d } });
      } else out.push(u);
    }
    return out;
  }, [s, visibleUnit]);

  return (
    <div className="mod-root th-warm h-full w-full flex flex-col min-h-0">
      {/* ── top bar ── */}
      <div className="flex-none flex items-center gap-3 sm:gap-5 px-3 sm:px-4 py-2.5 flex-wrap" style={{ borderBottom: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
        <div className="min-w-0 hidden md:block max-w-[260px]">
          <div className="mod-cap truncate">{pack.kicker}</div>
          <div className="text-[14px] font-semibold truncate">{pack.title}</div>
        </div>
        <Scoreboard pack={pack} s={s} />
        <div className="flex items-center gap-4 ml-auto">
          <Resource pack={pack} s={s} />
          <Clock cfg={pack.clock} t={s.t} duration={s.duration} paused={rt.paused} started={rt.started} speed={rt.speed} onToggle={rt.togglePause} onSpeed={rt.setSpeed} compact={size.w < 520} />
          <SoundToggle />
        </div>
      </div>

      {/* ── body ── */}
      <div className="flex-1 min-h-0 flex">
        <aside className="hidden xl:flex flex-col gap-5 w-[232px] flex-none p-3 overflow-y-auto mod-scroll" style={{ borderRight: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
          <LensRail pack={pack} s={s} lens={lens} setLens={setLens} counts={counts} />
          <Objectives s={s} />
        </aside>

        <div className="relative flex-1 min-w-0 min-h-0 flex flex-col">
          <div className="xl:hidden flex-none px-2 pt-2" style={{ background: 'var(--th-bg)' }}>
            <LensRail pack={pack} s={s} lens={lens} setLens={setLens} counts={counts} vertical={false} />
          </div>
          <div ref={wrap} className="relative flex-1 min-h-[320px] overflow-hidden">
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
                <LandSheet geo={geo} uid={uid} pack={pack} />
                <Areas geo={geo} control={s.control} uid={uid} lens={lens} hoverRegion={hover && s.sites[hover]?.region} />
                <Roads geo={geo} highlight={highlight} />
                <Night geo={geo} night={s.night} />
                <RegionLabels pack={pack} geo={geo} control={s.control} zoom={zoom} />
                <SheetFrame geo={geo} pack={pack} />
                {pack.fog !== false && <Fog geo={geo} views={views} uid={uid} night={s.night} />}
                <Weather w={s.weather} uid={uid} />
                <Links pack={pack} s={s} links={previewLinks} uid={uid} names={pack.linkNames ?? {}} preview />
                <Links pack={pack} s={s} links={shownLinks} uid={uid} names={pack.linkNames ?? {}} focus={!!sel} />
                <Intents pack={pack} s={s} items={intents} uid={uid} />
                <Plans pack={pack} s={s} selected={selectedPlanUnit} uid={uid} onChipDown={(e, id) => startUnitDrag(e, id, true)} />
                {drag?.kind === 'unit' && drag.live && <DragPreview preview={drag.preview} cursor={drag.cursor} from={drag.from ?? s.units[drag.unit]?.pos} ok={drag.ops?.length > 0} />}

                {/* sites */}
                {Object.values(s.sites).map((x) => {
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
                      selected={isSel}
                      hovered={hover === x.id}
                      target={dragTarget || deployOk}
                      dim={!!sel && !isSel && !isNear}
                      label={isSel || hover === x.id || isNear || (x.size ?? 0) >= 2 || zoom > 1.3 || dragTarget}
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
                {/* contacts that slipped out of sensor range */}
                {Object.entries(s.seen).map(([id, seen]) => {
                  const u = s.units[id];
                  if (!u || u.dead || visibleUnit(u) || s.t - seen.t > 30) return null;
                  return <GhostContact key={`g${id}`} id={id} seen={seen} t={s.t} name={u.name} zoomK={zoomK} />;
                })}
                {/* units */}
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
                <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={`url(#${uid}-vignette)`} pointerEvents="none" />
              </svg>
            )}

            {/* drag chip: ETA + forecast follows the finger */}
            {drag?.live && drag.screen && wrap.current && (
              <DragChip drag={drag} s={s} pack={pack} box={wrap.current.getBoundingClientRect()} />
            )}

            <div className="absolute left-2 bottom-2 z-10 hidden sm:block pointer-events-none">
              <Legend pack={pack} types={lensLegend} roads={!sel && !lens} />
            </div>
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
            </div>

            {radial && (
              <OpRadial
                at={radial.at}
                ops={radial.ops}
                eta={typeof radial.eta === 'number' ? `${radial.eta} langkah` : radial.eta}
                title={`${s.units[radial.unit]?.name} → ${s.sites[radial.target.id]?.name ?? s.units[radial.target.id]?.name}`}
                onPick={(o) => {
                  issue(radial.unit, [radial.target.kind === 'site' ? { to: radial.toSite, op: o.id, target: radial.target.id } : { to: radial.toSite, op: o.id, target: radial.target.id }], radial.append);
                  setRadial(null);
                }}
                onMoveOnly={() => {
                  if (radial.toSite) issue(radial.unit, [{ to: radial.toSite }], radial.append);
                  setRadial(null);
                }}
                onClose={() => setRadial(null)}
              />
            )}

            <Notice notice={rt.notice} paused={rt.paused} onResume={rt.togglePause} onClose={rt.clearNotice} />
            <StampToast stamp={stamp} />
            {!rt.started && (
              <Briefing
                kicker={pack.kicker}
                title={pack.title}
                brief={pack.brief}
                gestures={[
                  { verb: 'Seret unitmu', how: 'ke sebuah titik. Rute menempel ke jalan, lengkap dengan perkiraan tiba dan ruas berbahaya.' },
                  { verb: 'Lepaskan', how: 'untuk memilih operasi — pilihan teratas sudah disiapkan. Tarik dari angka di ujung rute untuk menambah langkah.' },
                  { verb: 'Pilih lensa atau klik apa pun', how: 'untuk melihat relasinya saja. Peta tetap bersih sampai kamu bertanya.' },
                ]}
                onStart={rt.start}
              />
            )}
            {summary && (
              <EndCard
                title={`${pack.vocab?.score ?? 'Kendali'} akhir`}
                verdict={summary.share >= summary.enemyShare ? `${pack.sides?.player?.label ?? 'Kita'} memegang papan.` : `${pack.sides?.enemy?.label ?? 'Lawan'} memegang papan.`}
                tone={summary.share >= summary.enemyShare ? 'good' : 'bad'}
                rows={[
                  { label: pack.vocab?.score ?? 'Kendali', value: `${Math.round(summary.share * 100)}%`, tone: summary.share >= summary.enemyShare ? 'good' : 'bad' },
                  { label: pack.sides?.enemy?.label ?? 'Lawan', value: `${Math.round(summary.enemyShare * 100)}%` },
                  { label: 'Titik dimiliki', value: summary.sites },
                  { label: pack.vocab?.resource ?? 'Sumber daya', value: Math.round(summary.resource) },
                ]}
                objectives={summary.objectives}
                onCommit={onComplete ? () => onComplete(outputOfSpatial(pack, s)) : undefined}
                commitLabel={mode === 'arena' ? 'Tahan untuk kembali ke meja' : 'Tahan untuk menyimpan hasil'}
                onReplay={onReplay}
              />
            )}
          </div>

          {/* mobile inspector sheet */}
          {sel && (s.sites[sel] || s.units[sel]) && (
            <div className="lg:hidden flex-none max-h-[46%] overflow-y-auto mod-scroll p-3" style={{ borderTop: '1px solid var(--th-edge-2)', background: 'var(--th-panel)' }}>
              <Inspector pack={pack} s={s} sel={sel} related={related} hoverType={hoverType} setHoverType={setHoverType} onClose={() => setSel(null)} onDoctrine={(id, rule) => rt.act({ type: 'doctrine', unit: id, rule })} onCancel={(id) => rt.act({ type: 'cancel', unit: id })} />
            </div>
          )}
        </div>

        <aside className="hidden lg:block w-[300px] flex-none p-3 overflow-y-auto mod-scroll" style={{ borderLeft: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
          {sel && (s.sites[sel] || s.units[sel]) ? (
            <Inspector pack={pack} s={s} sel={sel} related={related} hoverType={hoverType} setHoverType={setHoverType} onClose={() => setSel(null)} onDoctrine={(id, rule) => rt.act({ type: 'doctrine', unit: id, rule })} onCancel={(id) => rt.act({ type: 'cancel', unit: id })} />
          ) : (
            <>
              <div className="xl:hidden mb-4">
                <Objectives s={s} />
              </div>
              <IntelLog pack={pack} items={log.slice(0, 18)} />
            </>
          )}
        </aside>
      </div>

      {/* ── bottom: time + reserve ── */}
      <div className="flex-none flex items-center gap-4 px-3 sm:px-4 py-2" style={{ borderTop: '1px solid var(--th-edge)', background: 'var(--th-panel)' }}>
        <TimeStrip pack={pack} s={s} />
        <Reserve pack={pack} s={s} onDragStart={startDeploy} />
      </div>
    </div>
  );
}

function DragChip({ drag, s, pack, box }) {
  const x = drag.screen.x - box.left;
  const y = drag.screen.y - box.top;
  const def = drag.ops?.[0];
  const name = drag.target ? s.sites[drag.target.id]?.name ?? s.units[drag.target.id]?.name : null;
  if (drag.kind === 'deploy') {
    const I = glyph(drag.pool.glyph);
    return (
      <div className="absolute z-20 pointer-events-none -translate-x-1/2 -translate-y-[130%]" style={{ left: x, top: y }}>
        <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] shadow-xl" style={{ background: 'var(--th-panel)', border: `1px solid ${drag.target && s.sites[drag.target.id]?.owner === 'player' ? 'var(--target)' : 'var(--th-edge-2)'}` }}>
          <I className="h-4 w-4" style={{ color: 'var(--side-player)' }} />
          {drag.target && s.sites[drag.target.id]?.owner === 'player' ? `Turunkan di ${name}` : 'Seret ke titik milikmu (berbingkai emas)'}
        </div>
      </div>
    );
  }
  return (
    <div className="absolute z-20 pointer-events-none" style={{ left: x + 16, top: y + 16 }}>
      <div className="rounded-lg px-2.5 py-1.5 text-[12px] shadow-xl max-w-[220px]" style={{ background: 'var(--th-panel)', border: `1px solid ${drag.target ? 'var(--target)' : 'var(--th-edge-2)'}` }}>
        {drag.target ? (
          <>
            <div className="font-medium truncate">{name}</div>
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
