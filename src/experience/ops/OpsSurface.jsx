import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Power, Droplets, Truck, Zap, Scissors, Plug, Route, Lightbulb, LightbulbOff, Send, Play, X } from 'lucide-react';
import { useOpsSim } from './useOpsSim';
import { gridOpsSetup, GRID_TIMELINE, GRID_INTERRUPTS, clockOf, applyAction, previewOf } from './opsModel';
import { project } from './forecast';
import { nightOf, linkCurve, bezierAt } from './geometry';
import { MapBase, Link, Entity, Crew, Storm, Defs } from './World';
import { Balance, Clock, Missions, Horizon, Radial, Toolbox, Coach, Crisis, EndCard } from './Hud';
import { sfx } from '../sound';

const W = 1400;
const H = 700;
const fmt = (n, d = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const SCENARIOS = { grid: { setup: gridOpsSetup, timeline: GRID_TIMELINE, interrupts: GRID_INTERRUPTS } };

/**
 * Live operations — a city you keep lit through the evening.
 * Read the world (lights, needle, horizon), touch the thing you want to
 * change, see the forecast move before you commit, and watch it play out.
 */
export function OpsSurface({ module, prev, brief, title, onLive, onFeed, onExperience, onComplete }) {
  const p = module.payload?.data ?? module.payload ?? {};
  const def = SCENARIOS[p.scenario ?? 'grid'];
  const setup = useMemo(() => def.setup(prev), []); // eslint-disable-line react-hooks/exhaustive-deps
  const sim = useOpsSim({ setup, timeline: def.timeline, interrupts: def.interrupts, onLive, onFeed, onExperience });
  const s = sim.state;
  const night = nightOf(s.t);
  const frame = useRef(null);
  const svg = useRef(null);
  const [sel, setSel] = useState(null);
  const [hoverLink, setHoverLink] = useState(null);
  const [ghostAction, setGhostAction] = useState(null);
  const [drag, setDrag] = useState(null); // building a line
  const [carry, setCarry] = useState(null); // battery or crew in hand
  const [, setTick] = useState(0);

  const forecast = useMemo(() => project(s), [s]);
  const ghost = useMemo(() => {
    if (!ghostAction) return null;
    try {
      let st = s;
      for (const a of [].concat(ghostAction)) st = applyAction(st, a);
      return project(st);
    } catch {
      return null;
    }
  }, [ghostAction, s]);

  // Re-measure radial positions on resize.
  useEffect(() => {
    const ro = new ResizeObserver(() => setTick((x) => x + 1));
    if (frame.current) ro.observe(frame.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT)$/.test(e.target?.tagName) || sim.interrupt) return;
      if (e.key === ' ' && !e.repeat) {
        e.preventDefault();
        sim.togglePause();
      }
      if (['1', '2', '3'].includes(e.key)) sim.setSpeed([1, 2, 4][Number(e.key) - 1]);
      if (e.key === 'Escape') {
        setSel(null);
        setGhostAction(null);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  /* ---------- coordinates ---------- */
  const toMap = (cx, cy) => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const pt = el.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const r = pt.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  };
  const toFrame = (x, y) => {
    const el = svg.current;
    const m = el?.getScreenCTM();
    const f = frame.current?.getBoundingClientRect();
    if (!m || !f) return { x: 0, y: 0 };
    return { x: m.a * x + m.e - f.left, y: m.d * y + m.f - f.top };
  };
  const nodeAt = (x, y, pred = () => true) =>
    Object.values(s.nodes)
      .filter(pred)
      .map((n) => ({ n, d: Math.hypot(n.x - x, n.y - y) }))
      .filter(({ n, d }) => d < (n.kind === 'sink' ? (n.skin === 'housing' ? 120 : 80) : 56))
      .sort((a, b) => a.d - b.d)[0]?.n;

  const connectTargets = (fromId) => {
    const out = new Set();
    for (const b of s.buildable) if (b.from === fromId && !s.pipes[b.id]) out.add(b.to);
    for (const q of Object.values(s.pipes)) if (q.from === fromId && !q.active && !q.building && !q.tripped) out.add(q.to);
    return out;
  };

  const [ripples, setRipples] = useState([]);
  const act = (a) => {
    sim.act(a);
    setGhostAction(null);
    sfx.commit();
    // Every order lands somewhere on the map: show it there.
    let at = null;
    if (a.type === 'nav') at = s.nodes[a.target];
    else if (a.type === 'deploy') at = s.nodes[a.to]?.slot;
    else if (a.type === 'build_pipe') at = s.nodes[a.to];
    else if (s.pipes[a.id]) at = bezierAt(linkCurve(s.nodes[s.pipes[a.id].from], s.nodes[s.pipes[a.id].to]), 0.5);
    else if (s.nodes[a.id]) at = s.nodes[a.id];
    if (at) {
      const id = Math.random().toString(36).slice(2);
      setRipples((r) => [...r, { id, x: at.x, y: at.y }]);
      setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 1100);
    }
  };

  /* ---------- gestures ---------- */
  function pressNode(e, n) {
    e.stopPropagation();
    const start = toMap(e.clientX, e.clientY);
    const targets = n.kind === 'bus' ? connectTargets(n.id) : new Set();
    let moved = false;
    const move = (ev) => {
      const pt = toMap(ev.clientX, ev.clientY);
      if (!moved && targets.size && Math.hypot(pt.x - start.x, pt.y - start.y) > 14) {
        moved = true;
        setSel(null);
        sfx.lift();
      }
      if (moved) {
        const over = nodeAt(pt.x, pt.y, (x) => targets.has(x.id));
        setDrag({ from: n.id, x: over ? over.x : pt.x, y: over ? over.y : pt.y, over: over?.id ?? null });
      }
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (moved) {
        const pt = toMap(ev.clientX, ev.clientY);
        const over = nodeAt(pt.x, pt.y, (x) => targets.has(x.id));
        setDrag(null);
        if (over) {
          const existing = Object.values(s.pipes).find((q) => q.from === n.id && q.to === over.id);
          act(existing ? { type: 'connect', id: existing.id } : { type: 'build_pipe', from: n.id, to: over.id });
        }
        return;
      }
      setSel({ kind: 'node', id: n.id });
      sfx.lift();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function pressCarry(e, thing) {
    e.stopPropagation();
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const valid = (x) => x.kind === 'bus' && (thing.type === 'crew' || x.slot);
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
        moved = true;
        setSel(null);
        sfx.lift();
      }
      if (!moved) return;
      const pt = toMap(ev.clientX, ev.clientY);
      const over = nodeAt(pt.x, pt.y, valid);
      const f = frame.current.getBoundingClientRect();
      setCarry({ ...thing, x: ev.clientX - f.left, y: ev.clientY - f.top, over: over?.id ?? null });
      if (thing.type === 'battery') setGhostAction(over ? { type: 'deploy', item: 'battery', to: over.id } : null);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      const pt = toMap(ev.clientX, ev.clientY);
      const over = moved ? nodeAt(pt.x, pt.y, valid) : null;
      if (over && thing.type === 'battery') act({ type: 'deploy', item: 'battery', to: over.id });
      if (over && thing.type === 'crew') act({ type: 'nav', unit: thing.id, target: over.id, queue: ev.shiftKey });
      if (!moved && thing.type === 'crew') setSel({ kind: 'unit', id: thing.id });
      setCarry(null);
      if (!over) setGhostAction(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  /* ---------- radial contents ---------- */
  const radial = useMemo(() => {
    if (!sel) return null;
    if (sel.kind === 'unit') {
      const u = s.units[sel.id];
      if (!u) return null;
      return {
        pos: { x: u.x, y: u.y },
        title: u.name,
        lines: [['Status', u.task ? `memperbaiki · ${u.task.left} mnt` : u.queue.length ? `menuju ${s.nodes[u.queue[0]]?.short}` : 'siaga']],
        hint: 'Seret truk ke gardu. Kru yang berjaga akan merawat gardu itu sendiri.',
        petals: [],
      };
    }
    if (sel.kind === 'pipe') {
      const q = s.pipes[sel.id];
      if (!q) return null;
      const a = s.nodes[q.from];
      const b = s.nodes[q.to];
      const mid = bezierAt(linkCurve(a, b), 0.5);
      const petals = [];
      if (!q.tie && !q.building && q.active) petals.push({ label: q.overclock ? 'Normal' : 'Dorong', icon: Zap, on: q.overclock, danger: !q.overclock, action: { type: 'overclock', id: q.id } });
      if (q.bendable) petals.push({ label: q.bent ? 'Pakai penstabil' : 'Lewati penstabil', icon: Route, on: q.bent, action: { type: 'bend', id: q.id } });
      if (!q.building && !q.tripped) petals.push(q.active ? { label: 'Putus', icon: Scissors, danger: true, action: { type: 'disconnect', id: q.id } } : { label: 'Sambung', icon: Plug, action: { type: 'connect', id: q.id } });
      return {
        pos: mid,
        title: `Saluran ${a.short} → ${b.short}`,
        lines: [
          ['Aliran', `${fmt(Math.abs(q.flow))} / ${fmt(q.cap * (q.overclock ? 1.35 : 1))} MW`, Math.abs(q.flow) > q.cap ? 'bad' : null],
          ['Panas kabel', `${Math.round(q.heat)}°`, q.heat > 55 ? 'bad' : null],
          ...(q.building ? [['Konstruksi', `${q.building} mnt lagi`, 'warn']] : []),
          ...(q.tripped ? [['Terputus', `${q.tripped} mnt lagi`, 'bad']] : []),
        ],
        petals: petals.map((x) => ({ ...x, preview: previewOf(s, x.action) })),
      };
    }
    const n = s.nodes[sel.id];
    if (!n) return null;
    const petals = [];
    const lines = [];
    let hint = null;
    if (n.kind === 'source') {
      lines.push(['Output', `${fmt(n.out)} / ${fmt(n.cap)} MW`], ['Biaya relatif', n.cost >= 1 ? 'mahal' : n.cost >= 0.4 ? 'sedang' : 'murah']);
      if (n.reservoir != null) lines.push(['Waduk', `${Math.round((n.reservoir / n.reservoirMax) * 100)}%`, n.reservoir / n.reservoirMax < 0.3 ? 'bad' : null]);
      if (n.energy != null) lines.push(['Muatan', `${Math.round((n.energy / n.energyMax) * 100)}%`]);
      if (n.id === 'pltg') petals.push(n.status === 'offline' ? { label: 'Nyalakan', icon: Power, action: { type: 'start_source', id: n.id } } : { label: n.status === 'starting' ? 'Menyala…' : 'Matikan', icon: Power, danger: true, disabled: n.status === 'starting', action: { type: 'stop_source', id: n.id } });
      if (n.reservoir != null) petals.push({ label: n.conserve ? 'Output penuh' : 'Hemat air', icon: Droplets, on: n.conserve, action: { type: 'conserve', id: n.id } });
      if (n.solar) hint = 'Mengikuti matahari. Setelah senja, sumber ini habis dengan sendirinya.';
      if (n.skin === 'coal') hint = 'Tulang punggung jaringan: murah, tapi lambat menyesuaikan.';
    } else if (n.kind === 'bus') {
      lines.push(['Beban', `${Math.round((n.load / n.cap) * 100)}%`, n.load / n.cap > 0.9 ? 'warn' : null], ['Suhu', `${Math.round(n.heat)}°`, n.heat > 60 ? 'bad' : n.heat > 40 ? 'warn' : null]);
      petals.push({ label: 'Kirim kru', icon: Truck, action: { type: 'dispatch_crew', id: n.id }, preview: n.status === 'tripped' ? 'Kru terdekat berangkat untuk menyalakan kembali gardu ini.' : 'Kru terdekat berangkat dan berjaga: gardu didinginkan terus.' });
      hint = 'Tarik dari gardu ini ke titik lain untuk membangun saluran baru.';
    } else if (n.kind === 'proc') {
      const b = s.pipes.gi1_svc;
      petals.push({ label: b.bent ? 'Pakai penstabil' : 'Lewati penstabil', icon: Route, on: b.bent, action: { type: 'bend', id: 'gi1_svc' } });
      hint = 'Menjaga daya bersih untuk rumah sakit dan data center — tapi kapasitasnya terbatas.';
    } else if (n.kind === 'sink') {
      lines.push(['Sampai', `${fmt(n.served)} / ${fmt(n.demand)} MW`, n.served < n.demand * 0.98 ? 'bad' : null]);
      if (n.purityReq) lines.push(['Kualitas daya', `${Math.round(n.purity * 100)}%`, n.purity < n.purityReq ? 'warn' : null]);
      if (n.flexible) {
        lines.push(['Kesediaan', `${Math.round(n.willingness * 100)}%`]);
        petals.push({ label: n.dr === 'pending' ? 'Menimbang…' : n.dr === 'active' ? `Hemat ${n.drLeft}'` : 'Minta hemat', icon: Send, disabled: n.dr === 'pending' || n.dr === 'active', action: { type: 'request_dr', id: n.id } });
      }
      if (n.sheddable) petals.push({ label: n.shed ? 'Pulihkan' : 'Padam bergilir', icon: n.shed ? Lightbulb : LightbulbOff, on: n.shed, danger: !n.shed, action: { type: 'shed', id: n.id } });
      if (n.vital) hint = 'Selalu dilayani lebih dulu. Jika gelap, seluruh kota akan tahu.';
      if (n.purityReq) hint = hint ?? 'Butuh daya bersih dari penstabil. Kualitas < 95% membuat bank gelisah.';
    } else if (n.kind === 'depot') {
      for (const u of Object.values(s.units)) lines.push([u.name, u.task ? 'bekerja' : u.queue.length ? 'di jalan' : 'siaga']);
      hint = 'Seret truk kru ke gardu yang perlu dijaga.';
    }
    return { pos: n, title: n.label, lines, hint, petals: petals.map((x) => ({ ...x, preview: x.preview ?? previewOf(s, x.action) })) };
  }, [sel, s]);

  const radialAt = radial ? toFrame(radial.pos.x, radial.pos.y) : null;

  const vital = s.nodes.rs;
  const missions = [
    { label: 'Jarum di atas 49,7', ok: s.freq >= 49.7, value: `${fmt(s.freq, 2)} Hz` },
    { label: 'Rumah sakit terang', ok: vital.served >= vital.demand * 0.98, value: `${Math.round((vital.served / Math.max(1, vital.demand)) * 100)}%` },
    { label: `Bertahan sampai ${clockOf(s, s.duration)}`, ok: s.ended !== 'blackout', value: clockOf(s) },
  ];
  const focus = sim.interrupt?.focus && s.nodes[sim.interrupt.focus];
  const dragTargets = drag ? connectTargets(drag.from) : null;
  const svcBent = s.pipes.gi1_svc?.bent;
  const nodes = Object.values(s.nodes).map((n) => (n.id === 'svc' ? { ...n, bypassed: svcBent } : n));
  const buildPreview = drag?.over && s.buildable.find((b) => b.from === drag.from && b.to === drag.over);

  return (
    <div className="flex flex-col h-full min-h-[640px] gap-2">
      {/* Instruments row */}
      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] items-center gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="xp-chip h-[22px]" style={{ color: 'var(--xp-signal)', borderColor: 'rgba(255,91,31,0.5)' }}>
              <span className="h-1.5 w-1.5 rounded-full xp-breathe" style={{ background: 'var(--xp-signal)' }} /> Live
            </span>
            {title && (
              <span className="xp-serif text-[16px] leading-tight truncate max-w-[300px]" style={{ fontWeight: 500 }}>
                {title}
              </span>
            )}
          </div>
          <Clock clock={clockOf(s)} t={s.t} duration={s.duration} night={night} paused={sim.userPaused} started={sim.started} speed={sim.speed} onToggle={sim.togglePause} onSpeed={sim.setSpeed} />
        </div>
        <div className="flex justify-center">
          <Balance freq={s.freq} supply={s.supply ?? 0} load={s.load ?? 0} />
        </div>
        <div className="hidden md:block">
          <Missions items={missions} />
        </div>
      </div>

      {/* The world */}
      <div ref={frame} className={`relative flex-1 min-h-[420px] rounded-[18px] border overflow-hidden ${sim.paused ? 'xp-ops-paused' : ''}`} style={{ borderColor: sim.userPaused && sim.started ? 'rgba(255,194,75,0.45)' : 'var(--xp-line)', background: night > 0.5 ? '#0f1217' : '#231f1c', transition: 'background 2s' }}>
        <div className="absolute inset-0 overflow-auto xp-noscroll">
          <svg
            ref={svg}
            viewBox={`110 8 ${W - 120} ${H - 4}`}
            preserveAspectRatio="xMidYMid meet"
            className="block w-full h-full min-w-[880px] select-none"
            onPointerDown={() => {
              setSel(null);
              setGhostAction(null);
            }}
            role="application"
            aria-label="Peta jaringan listrik Jawa–Bali bagian barat"
          >
            <Defs />
            <MapBase night={night} reservoir={s.nodes.plta.reservoir / s.nodes.plta.reservoirMax} hydroFlow={s.nodes.plta.out / s.nodes.plta.cap} />
            {Object.values(s.pipes).map((q) =>
              s.nodes[q.from] && s.nodes[q.to] ? (
                <Link
                  key={q.id}
                  q={q}
                  a={s.nodes[q.from]}
                  b={s.nodes[q.to]}
                  night={night}
                  t={s.t}
                  selected={sel?.kind === 'pipe' && sel.id === q.id}
                  hovered={hoverLink === q.id}
                  onHover={setHoverLink}
                  onDown={(e) => {
                    e.stopPropagation();
                    setSel({ kind: 'pipe', id: q.id });
                    sfx.lift();
                  }}
                />
              ) : null
            )}
            {drag &&
              [...dragTargets].map((tid) => {
                const c = linkCurve(s.nodes[drag.from], s.nodes[tid]);
                return <path key={tid} d={c.d} fill="none" stroke="#62ffb6" strokeOpacity={drag.over === tid ? 0.9 : 0.3} strokeWidth="2" strokeDasharray="6 6" />;
              })}
            {drag && <path d={linkCurve(s.nodes[drag.from], { x: drag.x, y: drag.y }).d} fill="none" stroke="#ede8dd" strokeWidth="2.5" strokeDasharray="3 6" />}
            {nodes.map((n) => (
              <Entity
                key={n.id}
                n={n}
                t={s.t}
                night={night}
                selected={sel?.kind === 'node' && sel.id === n.id}
                target={!!(dragTargets?.has(n.id) || (carry && n.kind === 'bus' && (carry.type === 'crew' || n.slot)))}
                onDown={(e) => pressNode(e, n)}
              />
            ))}
            <Storm st={s.storm} />
            {ripples.map((r) => (
              <g key={r.id} transform={`translate(${r.x} ${r.y})`} pointerEvents="none">
                <motion.circle r={20} fill="none" stroke="#ede8dd" strokeWidth="2" initial={{ scale: 0.6, opacity: 0.9 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 1, ease: 'easeOut' }} />
                <motion.circle r={14} fill="#ede8dd" initial={{ opacity: 0.35 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />
              </g>
            ))}
            {Object.values(s.units).map((u) => (
              <Crew key={u.id} u={u} night={night} speedMs={650 / sim.speed} selected={sel?.kind === 'unit' && sel.id === u.id} onDown={(e) => pressCarry(e, { type: 'crew', id: u.id, label: u.name })} />
            ))}
            {/* spotlight during a crisis */}
            {focus && (
              <>
                <mask id="ops-spot">
                  <rect x="-1200" y="-600" width="3800" height="1900" fill="white" />
                  <circle cx={focus.x} cy={focus.y} r="120" fill="black" />
                </mask>
                <rect x="-1200" y="-600" width="3800" height="1900" fill="rgba(6,6,6,0.6)" mask="url(#ops-spot)" pointerEvents="none" />
                <circle cx={focus.x} cy={focus.y} r="120" fill="none" stroke="#ff5b1f" strokeWidth="2" className="xp-breathe" pointerEvents="none" />
              </>
            )}
          </svg>
        </div>

        {/* build preview label */}
        {drag && (
          <div className="absolute z-10 pointer-events-none rounded-full px-3 py-1.5 border text-[11.5px]" style={{ left: toFrame(drag.x, drag.y).x + 14, top: toFrame(drag.x, drag.y).y - 36, background: 'rgba(14,14,13,0.95)', borderColor: drag.over ? '#62ffb6' : 'var(--xp-line-2)' }}>
            {buildPreview ? `${buildPreview.label} · ${buildPreview.cap} MW · ${buildPreview.delay} mnt · Rp 0,4 M` : drag.over ? 'Sambungkan kembali' : 'Lepas di titik yang menyala hijau'}
          </div>
        )}

        {/* item in hand */}
        {carry && (
          <div className="absolute z-20 pointer-events-none xp-paper px-3 py-1.5 text-[12px] font-bold" style={{ left: carry.x + 14, top: carry.y + 10 }}>
            <span className="relative z-[1]">
              {carry.type === 'battery' ? 'Baterai' : carry.label} → {carry.over ? s.nodes[carry.over].label : 'pilih gardu'}
            </span>
          </div>
        )}

        <AnimatePresence>
          {radial && radialAt && !drag && !carry && (
            <Radial
              key={`${sel.kind}-${sel.id}`}
              at={radialAt}
              frameW={frame.current?.clientWidth}
              title={radial.title}
              lines={radial.lines}
              hint={radial.hint}
              petals={radial.petals}
              onHover={(a) => setGhostAction(a)}
              onPick={(a) => {
                act(a);
                setSel(null);
              }}
              onClose={() => setSel(null)}
            />
          )}
        </AnimatePresence>

        {/* assist notice */}
        <AnimatePresence>
          {sim.notice && !sim.interrupt && !s.ended && (
            <motion.div
              key={sim.notice.id}
              className="absolute left-1/2 top-3 z-20 flex items-center gap-3 rounded-full border pl-3 pr-1.5 py-1.5 max-w-[92%]"
              style={{ x: '-50%', background: 'rgba(14,14,13,0.95)', borderColor: sim.notice.kind === 'pause' ? 'var(--xp-signal)' : 'var(--xp-caution)' }}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              role="status"
            >
              <span className="xp-mono text-[9.5px] tracking-[0.12em] uppercase whitespace-nowrap" style={{ color: sim.notice.kind === 'pause' ? 'var(--xp-signal)' : 'var(--xp-caution)' }}>
                {sim.notice.kind === 'pause' ? 'Dijeda otomatis' : 'Diperlambat'}
              </span>
              <span className="text-[12px] truncate">{sim.notice.text}</span>
              {sim.notice.kind === 'pause' ? (
                <button className="xp-btn h-7 px-3 text-[11.5px]" onClick={sim.togglePause}>
                  <Play className="h-3 w-3" /> Lanjut
                </button>
              ) : (
                <button className="p-1 rounded hover:bg-white/5" onClick={sim.clearNotice} aria-label="Tutup">
                  <X className="h-3 w-3" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        {sim.started && sim.userPaused && !sim.notice && !sim.interrupt && !s.ended && (
          <div className="absolute left-1/2 -translate-x-1/2 top-3 z-10 xp-mono text-[10px] tracking-[0.14em] uppercase rounded-full px-3 py-1.5 border pointer-events-none" style={{ background: 'rgba(14,14,13,0.9)', borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' }}>
            Jeda · beri perintah, lalu lanjutkan
          </div>
        )}
        <span className="md:hidden absolute right-3 bottom-3 xp-mono text-[9.5px] tracking-[0.12em] uppercase rounded-full px-2.5 py-1 border pointer-events-none" style={{ background: 'rgba(13,13,12,0.85)', borderColor: 'var(--xp-line-2)', color: 'var(--xp-ink-3)' }}>
          ⟷ geser peta
        </span>

        <AnimatePresence>{!sim.started && <Coach key="coach" onStart={sim.start} dispatch={brief ?? p.prompt ?? 'Jaga kota tetap menyala sampai 21.00.'} />}</AnimatePresence>
        <AnimatePresence>
          {sim.interrupt && (
            <Crisis
              key={sim.interrupt.key}
              it={sim.interrupt}
              onHover={(actions) => setGhostAction(actions ?? null)}
              onChoose={(id) => {
                setGhostAction(null);
                sim.choose(id);
              }}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>{s.ended && sim.summary && <EndCard key="end" s={s} summary={{ ...sim.summary, clock: clockOf(s) }} onComplete={() => onComplete?.({ summary: sim.summary, log: s.log })} />}</AnimatePresence>
      </div>

      {/* Horizon + toolbox */}
      <div className="grid grid-cols-1 md:grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 items-end pb-5">
        <Toolbox
          s={s}
          onDragStart={(e, item) => pressCarry(e, { type: 'battery', id: item.id })}
          onRequest={(item) => act({ type: 'request_node', item: item.id })}
          onHover={(a) => setGhostAction(a && a.type === 'request_node' ? null : a)}
        />
        <div className="h-[78px] min-w-0">
          <Horizon s={s} forecast={forecast} ghost={ghost} ghostLabel={sim.interrupt ? 'Jika perintah ini' : 'Jika dilakukan'} />
        </div>
      </div>
    </div>
  );
}
