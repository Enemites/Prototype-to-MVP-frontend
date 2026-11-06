import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pause, Play, X, Zap, Wrench, Plug, Unplug, Flame, Route, Radio, ArrowRight, Battery, Send } from 'lucide-react';
import { useOpsSim } from './useOpsSim';
import { gridOpsSetup, GRID_TIMELINE, GRID_INTERRUPTS, clockOf, previewOf } from './opsModel';
import { HoldToCommit } from '../decisions/HoldToCommit';
import { sfx } from '../sound';

const W = 1000;
const H = 640;
const fmt = (n, d = 0) => Number(n).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

const SCENARIOS = { grid: { setup: gridOpsSetup, timeline: GRID_TIMELINE, interrupts: GRID_INTERRUPTS } };

/**
 * Live ops surface — Spatial Interaction + Technical Pipe Operation on one
 * living canvas. The world runs on its own clock; the player inspects,
 * previews and instructs while it runs (or during an active pause).
 */
export function OpsSurface({ module, prev, onLive, onFeed, onExperience, onComplete }) {
  const p = module.payload?.data ?? module.payload ?? {};
  const def = SCENARIOS[p.scenario ?? 'grid'];
  const setup = useMemo(() => def.setup(prev), []); // eslint-disable-line react-hooks/exhaustive-deps
  const sim = useOpsSim({ setup, timeline: def.timeline, interrupts: def.interrupts, onLive, onFeed, onExperience });
  const { state: s } = sim;
  const [sel, setSel] = useState(null);
  const [drag, setDrag] = useState(null); // {from, x, y}
  const [tray, setTray] = useState(null); // {item, x, y, cx, cy}
  const [hover, setHover] = useState(null);
  const svg = useRef(null);

  const toSvg = (cx, cy) => {
    const el = svg.current;
    if (!el) return { x: 0, y: 0 };
    const pt = el.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const m = el.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const r = pt.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  };
  const nodeAt = (x, y) => Object.values(s.nodes).find((n) => Math.hypot(n.x - x, n.y - y) < (n.kind === 'sink' ? 62 : 46));

  // Keyboard: space = pause, 1/2/3 = speed, esc = deselect.
  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT)$/.test(e.target?.tagName) || sim.interrupt) return;
      if (e.key === ' ' && !e.repeat) {
        e.preventDefault();
        sim.togglePause();
      }
      if (['1', '2', '3'].includes(e.key)) sim.setSpeed([1, 2, 4][Number(e.key) - 1]);
      if (e.key === 'Escape') setSel(null);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  // Valid connection targets while dragging from a node.
  const connectTargets = (fromId) => {
    const out = new Set();
    for (const b of s.buildable) if (b.from === fromId && !s.pipes[b.id]) out.add(b.to);
    for (const q of Object.values(s.pipes)) if (q.from === fromId && !q.active && !q.building && !q.tripped) out.add(q.to);
    return out;
  };
  const dragTargets = drag ? connectTargets(drag.from) : null;
  const trayItem = tray && s.pool.find((x) => x.id === tray.item);

  function onNodeDown(e, n) {
    e.stopPropagation();
    const start = toSvg(e.clientX, e.clientY);
    let moved = false;
    const move = (ev) => {
      const pt = toSvg(ev.clientX, ev.clientY);
      if (!moved && Math.hypot(pt.x - start.x, pt.y - start.y) > 12 && connectTargets(n.id).size) moved = true;
      if (moved) {
        setSel(null);
        setDrag({ from: n.id, x: pt.x, y: pt.y });
      }
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      if (moved) {
        const pt = toSvg(ev.clientX, ev.clientY);
        const t = nodeAt(pt.x, pt.y);
        if (t && connectTargets(n.id).has(t.id)) {
          const existing = Object.values(s.pipes).find((q) => q.from === n.id && q.to === t.id);
          sim.act(existing ? { type: 'connect', id: existing.id } : { type: 'build_pipe', from: n.id, to: t.id });
          sfx.commit();
        }
        setDrag(null);
        return;
      }
      // A click: crew order if a crew is selected, otherwise inspect.
      if (sel?.kind === 'unit' && n.kind !== 'depot') {
        sim.act({ type: 'nav', unit: sel.id, target: n.id, queue: ev.shiftKey });
        sfx.lift();
        if (!ev.shiftKey) setSel({ kind: 'node', id: n.id });
        return;
      }
      setSel({ kind: 'node', id: n.id });
      sfx.lift();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  function onTrayDown(e, item) {
    if (item.kind !== 'deploy' || s.used[item.id]) return;
    e.preventDefault();
    sfx.lift();
    const move = (ev) => {
      const pt = toSvg(ev.clientX, ev.clientY);
      setTray({ item: item.id, x: pt.x, y: pt.y, cx: ev.clientX, cy: ev.clientY });
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      const pt = toSvg(ev.clientX, ev.clientY);
      const t = nodeAt(pt.x, pt.y);
      if (t && item.targets.includes(t.id)) {
        sim.act({ type: 'deploy', item: item.id, to: t.id });
        sfx.commit();
      } else if (!t) setTray(null);
      setTray(null);
    };
    move(e);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  const selNode = sel?.kind === 'node' ? s.nodes[sel.id] : null;
  const selPipe = sel?.kind === 'pipe' ? s.pipes[sel.id] : null;
  const selUnit = sel?.kind === 'unit' ? s.units[sel.id] : null;
  const progress = s.t / s.duration;
  const vital = s.nodes.rs;
  const objectives = [
    { label: 'Frek ≥ 49,7', ok: s.freq >= 49.7, value: `${fmt(s.freq, 2)} Hz` },
    { label: 'RS terlayani', ok: vital.served >= vital.demand * 0.98, value: `${fmt(vital.served)}/${fmt(vital.demand)}` },
    { label: `Sampai ${clockOf(s, s.duration)}`, ok: !s.ended || s.ended === 'time', value: `${Math.round(progress * 100)}%` },
  ];

  return (
    <div className="flex flex-col h-full min-h-[600px] gap-2">
      {/* HUD bar: mission + time. Outside the map so it never hides the world. */}
      <div className="flex items-center gap-2 overflow-x-auto xp-noscroll">
        <div className="shrink-0 flex items-center gap-2 rounded-full border pl-3 pr-1 py-1" style={{ background: 'rgba(13,13,12,0.9)', borderColor: 'var(--xp-line-2)' }}>
          <span className="xp-mono text-[15px] font-medium tabular-nums">{clockOf(s)}</span>
          <div className="w-16 h-1 rounded-full overflow-hidden" style={{ background: 'var(--xp-line-2)' }} aria-hidden>
            <div className="h-full" style={{ width: `${progress * 100}%`, background: 'var(--xp-ink-2)' }} />
          </div>
          <button className="xp-btn xp-icon-btn h-8 w-8" onClick={sim.togglePause} aria-label={sim.userPaused ? 'Jalankan waktu (spasi)' : 'Jeda (spasi)'} title="Spasi" style={sim.userPaused && sim.started ? { borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' } : undefined}>
            {sim.userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <div className="flex rounded-full border overflow-hidden" style={{ borderColor: 'var(--xp-line-2)' }} role="radiogroup" aria-label="Kecepatan waktu">
            {[1, 2, 4].map((v, i) => (
              <button
                key={v}
                role="radio"
                aria-checked={sim.speed === v}
                onClick={() => sim.setSpeed(v)}
                className="xp-mono text-[10.5px] h-7 w-8"
                style={{ background: sim.speed === v ? 'var(--xp-ink)' : 'transparent', color: sim.speed === v ? 'var(--xp-bg)' : 'var(--xp-ink-2)' }}
                title={`Tombol ${i + 1}`}
              >
                {v}×
              </button>
            ))}
          </div>
        </div>
        <span className="xp-kicker ml-2 mr-1 shrink-0">Misi</span>
        {objectives.map((o) => (
          <span key={o.label} className="shrink-0 inline-flex items-center gap-1.5 rounded-full border px-2.5 h-7 text-[11.5px] whitespace-nowrap" style={{ borderColor: o.ok ? 'var(--xp-line)' : 'rgba(255,91,31,0.5)', background: o.ok ? 'transparent' : 'rgba(255,91,31,0.08)' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: o.ok ? 'var(--xp-stable)' : 'var(--xp-signal)' }} />
            <span style={{ color: o.ok ? 'var(--xp-ink-2)' : 'var(--xp-ink)' }}>{o.label}</span>
            <span className="xp-mono text-[10.5px]" style={{ color: o.ok ? 'var(--xp-ink-3)' : 'var(--xp-signal)' }}>
              {o.value}
            </span>
          </span>
        ))}
      </div>

      <div className={`relative flex-1 min-h-[440px] rounded-[16px] border overflow-hidden ${sim.paused ? 'xp-ops-paused' : ''}`} style={{ borderColor: sim.paused && sim.started ? 'var(--xp-line-3)' : 'var(--xp-line)', background: 'radial-gradient(120% 90% at 50% 30%, #171715, #0f0f0e)' }}>
        <div className="absolute inset-0 overflow-auto xp-noscroll">
          <svg
            ref={svg}
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="xMidYMid meet"
            className="block w-full h-full min-w-[760px] select-none"
            onPointerDown={() => setSel(null)}
            role="application"
            aria-label="Peta jaringan listrik. Ketuk node untuk inspeksi."
          >
            <defs>
              <pattern id="ops-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="rgba(237,232,221,0.035)" />
              </pattern>
              <pattern id="ops-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,194,75,0.45)" strokeWidth="2" />
              </pattern>
            </defs>
            <rect width={W} height={H} fill="url(#ops-grid)" />
            {/* Region labels */}
            {[
              ['PEMBANGKIT', 110],
              ['GARDU INDUK', 450],
              ['BEBAN', 890],
            ].map(([t, x]) => (
              <text key={t} x={x} y={H - 14} textAnchor="middle" fontSize="10" letterSpacing="2" fill="rgba(237,232,221,0.22)" fontFamily="var(--xp-mono)">
                {t}
              </text>
            ))}

            {/* Lines */}
            {Object.values(s.pipes).map((q) => (
              <Pipe key={q.id} q={q} a={s.nodes[q.from]} b={s.nodes[q.to]} selected={sel?.id === q.id} hovered={hover === q.id} onHover={setHover} onSelect={() => setSel({ kind: 'pipe', id: q.id })} />
            ))}
            {/* Buildable ghosts while dragging */}
            {drag &&
              [...dragTargets].map((tid) => {
                const a = s.nodes[drag.from];
                const b = s.nodes[tid];
                return <line key={tid} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--xp-stable)" strokeDasharray="4 6" strokeWidth="1.5" opacity="0.6" />;
              })}
            {drag && <line x1={s.nodes[drag.from].x} y1={s.nodes[drag.from].y} x2={drag.x} y2={drag.y} stroke="var(--xp-ink)" strokeWidth="2" strokeDasharray="2 5" />}

            {/* Crew routes */}
            {Object.values(s.units).map((u) =>
              u.queue.length ? (
                <polyline
                  key={`r-${u.id}`}
                  points={[[u.x, u.y], ...u.queue.map((id) => [s.nodes[id].x, s.nodes[id].y + 26])].map((pt) => pt.join(',')).join(' ')}
                  fill="none"
                  stroke="var(--xp-paper)"
                  strokeOpacity="0.55"
                  strokeDasharray="3 6"
                  strokeWidth="1.5"
                />
              ) : null
            )}

            {/* Nodes */}
            {Object.values(s.nodes).map((n) => (
              <OpsNode
                key={n.id}
                n={n}
                t={s.t}
                selected={sel?.kind === 'node' && sel.id === n.id}
                target={(dragTargets?.has(n.id) || (trayItem && trayItem.targets?.includes(n.id))) ?? false}
                hot={tray && Math.hypot(tray.x - n.x, tray.y - n.y) < 46 && trayItem?.targets?.includes(n.id)}
                crewMode={sel?.kind === 'unit'}
                onDown={(e) => onNodeDown(e, n)}
              />
            ))}

            {/* Pins: problems live where they happen */}
            {sim.pins.map((pin, i) => {
              const n = s.nodes[pin.node];
              if (!n) return null;
              const col = pin.tone === 'bad' ? 'var(--xp-signal)' : pin.tone === 'good' ? 'var(--xp-stable)' : 'var(--xp-caution)';
              return (
                <g key={pin.id} transform={`translate(${n.x + 44 + (i % 2) * 6},${n.y - 40})`} style={{ cursor: 'pointer' }} onPointerDown={(e) => (e.stopPropagation(), setSel({ kind: 'node', id: n.id }))}>
                  <title>{pin.text}</title>
                  <circle r="8" fill="none" stroke={col} className="xp-ping" />
                  <circle r="8" fill={col} />
                  <text y="3.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0d0d0c">
                    !
                  </text>
                </g>
              );
            })}

            {/* Crews */}
            {Object.values(s.units).map((u) => (
              <g
                key={u.id}
                style={{ transform: `translate(${u.x}px, ${u.y}px)`, transition: `transform ${650 / sim.speed}ms linear`, cursor: 'pointer', touchAction: 'none' }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSel({ kind: 'unit', id: u.id });
                  sfx.lift();
                }}
              >
                {sel?.id === u.id && <circle r="17" fill="none" stroke="var(--xp-ink)" strokeWidth="1.5" strokeDasharray="3 3" />}
                <circle r="12" fill="var(--xp-paper)" stroke="#0d0d0c" strokeWidth="2" />
                {u.task && <circle r="15" fill="none" stroke="var(--xp-stable)" strokeWidth="2.5" strokeDasharray={`${(1 - u.task.left / u.task.total) * 94} 94`} transform="rotate(-90)" />}
                <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1a1915" fontFamily="var(--xp-mono)">
                  {u.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <span className="md:hidden absolute right-3 bottom-3 xp-mono text-[9.5px] tracking-[0.12em] uppercase rounded-full px-2.5 py-1 border pointer-events-none" style={{ background: 'rgba(13,13,12,0.85)', borderColor: 'var(--xp-line-2)', color: 'var(--xp-ink-3)' }}>
          ⟷ geser peta
        </span>

        {/* Assist notice: danger slowed or paused the clock */}
        <AnimatePresence>
          {sim.notice && !sim.interrupt && !s.ended && (
            <motion.div
              key={sim.notice.id}
              className="absolute left-1/2 -translate-x-1/2 bottom-3 z-[15] flex items-center gap-3 rounded-full border pl-3 pr-1.5 py-1.5 max-w-[92%]"
              style={{ background: 'rgba(13,13,12,0.95)', borderColor: sim.notice.kind === 'pause' ? 'var(--xp-signal)' : 'var(--xp-caution)' }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              role="status"
            >
              <span className="xp-mono text-[9.5px] tracking-[0.12em] uppercase whitespace-nowrap" style={{ color: sim.notice.kind === 'pause' ? 'var(--xp-signal)' : 'var(--xp-caution)' }}>
                {sim.notice.kind === 'pause' ? 'Dijeda otomatis' : 'Diperlambat ke 1×'}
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
          <div className="absolute left-1/2 -translate-x-1/2 bottom-3 xp-mono text-[10px] tracking-[0.14em] uppercase rounded-full px-3 py-1.5 border pointer-events-none" style={{ background: 'rgba(13,13,12,0.9)', borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' }}>
            Jeda · beri perintah, lalu lanjutkan
          </div>
        )}

        {/* HUD: inspector */}
        <AnimatePresence>
          {(selNode || selPipe || selUnit) && (
            <Inspector key={sel.kind + sel.id} s={s} node={selNode} pipe={selPipe} unit={selUnit} act={sim.act} onClose={() => setSel(null)} side={(selNode?.x ?? (selPipe ? (s.nodes[selPipe.from].x + s.nodes[selPipe.to].x) / 2 : selUnit?.x) ?? 0) > 540 ? 'left' : 'right'} />
          )}
        </AnimatePresence>

        {/* Dragging a deploy item */}
        {tray && trayItem && (
          <div className="fixed z-[400] pointer-events-none xp-paper px-3 py-2 text-[12px] font-bold" style={{ left: tray.cx + 12, top: tray.cy + 12 }}>
            <span className="relative z-[1]">{trayItem.label} → GI</span>
          </div>
        )}

        {/* Start overlay: active pause from the first second */}
        <AnimatePresence>
          {!sim.started && (
            <motion.div key="start" className="absolute inset-0 grid place-items-center p-4" style={{ background: 'rgba(10,10,9,0.55)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div className="max-w-[460px] rounded-[16px] border p-6" style={{ background: 'rgba(16,16,15,0.97)', borderColor: 'var(--xp-line-2)' }} initial={{ y: 16 }} animate={{ y: 0 }}>
                <div className="xp-kicker">Operasi langsung · dunia dijeda</div>
                <h3 className="xp-serif text-[26px] leading-tight mt-2">Jaringan ini hidup. Mulai saat kamu siap.</h3>
                <ul className="mt-4 space-y-2 text-[13.5px]" style={{ color: 'var(--xp-ink-2)' }}>
                  <li className="flex gap-2">
                    <Radio className="h-4 w-4 shrink-0 mt-0.5" /> Ketuk node atau saluran untuk inspeksi dan perintah.
                  </li>
                  <li className="flex gap-2">
                    <Route className="h-4 w-4 shrink-0 mt-0.5" /> Tarik dari gardu ke node lain untuk membangun saluran.
                  </li>
                  <li className="flex gap-2">
                    <Wrench className="h-4 w-4 shrink-0 mt-0.5" /> Pilih kru (K1/K2), lalu ketuk gardu. Shift untuk antre rencana.
                  </li>
                  <li className="flex gap-2">
                    <Pause className="h-4 w-4 shrink-0 mt-0.5" /> Spasi menjeda dunia kapan pun. 1–3 mengubah kecepatan.
                  </li>
                </ul>
                <button className="xp-btn xp-btn-solid w-full h-12 mt-5 text-[14px]" onClick={sim.start} autoFocus>
                  <Play className="h-4 w-4" /> Jalankan waktu
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Crisis interrupt */}
        <AnimatePresence>{sim.interrupt && <Interrupt key={sim.interrupt.key} it={sim.interrupt} onChoose={sim.choose} />}</AnimatePresence>

        {/* End of the live phase */}
        <AnimatePresence>
          {s.ended && sim.summary && (
            <motion.div key="end" className="absolute inset-0 grid place-items-center p-4" style={{ background: 'rgba(10,10,9,0.7)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <motion.div className="max-w-[440px] w-full rounded-[16px] border p-6 text-center" style={{ background: 'rgba(16,16,15,0.97)', borderColor: s.ended === 'blackout' ? 'var(--xp-signal)' : 'var(--xp-line-2)' }} initial={{ scale: 0.94 }} animate={{ scale: 1 }}>
                <div className="xp-kicker">Pukul {clockOf(s)}</div>
                <h3 className="xp-serif text-[30px] leading-tight mt-2">{s.ended === 'blackout' ? 'Jaringan runtuh.' : 'Puncak terlewati.'}</h3>
                <dl className="mt-5 grid grid-cols-3 gap-3 text-left">
                  <Stat k="Frek. terendah" v={`${fmt(sim.summary.minFreq, 2)} Hz`} bad={sim.summary.minFreq < 49.7} />
                  <Stat k="Energi terlayani" v={`${fmt(sim.summary.servedPct, 1)}%`} bad={sim.summary.servedPct < 95} />
                  <Stat k="Perintah" v={sim.summary.actions} />
                </dl>
                <button className="xp-btn xp-btn-solid w-full h-12 mt-6 text-[14px]" onClick={() => onComplete?.({ summary: sim.summary, log: s.log })} autoFocus>
                  Lihat akibatnya <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tray: deploy / request + legend, below the map */}
      <div className="flex items-center gap-2 overflow-x-auto xp-noscroll">
          {s.pool.map((item) => {
            const used = s.used[item.id];
            const Icon = item.kind === 'deploy' ? Battery : Send;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!!used}
                onPointerDown={(e) => onTrayDown(e, item)}
                onClick={() => item.kind === 'request' && !used && sim.act({ type: 'request_node', item: item.id })}
                className="xp-paper relative shrink-0 text-left pl-2.5 pr-3 py-1.5 flex items-center gap-2.5 touch-none disabled:opacity-50"
                style={{ cursor: used ? 'default' : item.kind === 'deploy' ? 'grab' : 'pointer', maxWidth: 260 }}
                title={item.hint}
              >
                <span className="relative z-[1] grid place-items-center h-8 w-8 rounded-md" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="relative z-[1] leading-tight">
                  <span className="block text-[12px] font-bold">{item.label}</span>
                  <span className="block xp-mono text-[9.5px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                    {used === 'pending' ? 'menunggu persetujuan…' : used === 'rejected' ? 'ditolak' : used ? 'terpakai' : item.hint}
                  </span>
                </span>
              </button>
            );
          })}
          <div className="flex-1" />
          <div className="shrink-0 hidden md:flex items-center gap-3 rounded-[10px] border px-3 py-2 xp-mono text-[9.5px]" style={{ background: 'rgba(13,13,12,0.86)', borderColor: 'var(--xp-line)', color: 'var(--xp-ink-3)' }}>
            <span className="flex items-center gap-1.5">
              <svg width="26" height="6">
                <line x1="2" y1="3" x2="24" y2="3" stroke="var(--xp-ink-2)" strokeWidth="3" className="xp-flow" />
              </svg>
              aliran
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: 'var(--xp-caution)' }} />
              &gt;85%
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: 'var(--xp-signal)' }} />
              panas/kurang
            </span>
            <span>tarik dari gardu = bangun saluran</span>
          </div>
        </div>
    </div>
  );
}

const Stat = ({ k, v, bad }) => (
  <div>
    <dt className="xp-kicker">{k}</dt>
    <dd className="xp-mono text-[15px] mt-0.5" style={{ color: bad ? 'var(--xp-signal)' : 'var(--xp-ink)' }}>
      {v}
    </dd>
  </div>
);

/* ------------------------------------------------------------------ */
function curve(a, b) {
  const dx = b.x - a.x;
  if (Math.abs(dx) < 40) return `M${a.x},${a.y} L${b.x},${b.y}`;
  return `M${a.x},${a.y} C${a.x + dx * 0.5},${a.y} ${b.x - dx * 0.5},${b.y} ${b.x},${b.y}`;
}

function Pipe({ q, a, b, selected, hovered, onHover, onSelect }) {
  if (!a || !b) return null;
  const d = curve(a, b);
  const cap = q.cap * (q.overclock ? 1.35 : 1);
  const util = Math.abs(q.flow) / (q.cap || 1);
  const live = q.active && !q.building && Math.abs(q.flow) > 0.5;
  const col = q.heat > 60 || util > 1 ? 'var(--xp-signal)' : util > 0.85 ? 'var(--xp-caution)' : 'var(--xp-ink-2)';
  const width = 1.5 + Math.min(1, Math.abs(q.flow) / 500) * 4.5;
  const dur = Math.max(0.45, 2.4 - 1.9 * Math.min(1, util));
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return (
    <g onPointerEnter={() => onHover(q.id)} onPointerLeave={() => onHover(null)}>
      <path d={d} fill="none" stroke="transparent" strokeWidth="18" style={{ cursor: 'pointer' }} onPointerDown={(e) => (e.stopPropagation(), onSelect())} />
      <path
        d={d}
        fill="none"
        stroke={q.tripped ? 'var(--xp-signal)' : !q.active ? 'var(--xp-line-2)' : q.overclock ? 'rgba(255,194,75,0.35)' : 'rgba(237,232,221,0.13)'}
        strokeWidth={q.overclock ? width + 5 : Math.max(2, width * 0.8)}
        strokeDasharray={!q.active || q.building ? '5 6' : undefined}
        strokeLinecap="round"
        pointerEvents="none"
      />
      {live && <path d={d} fill="none" stroke={col} strokeWidth={width} className={`xp-flow ${q.flow < 0 ? 'xp-flow-rev' : ''}`} style={{ animationDuration: `${dur}s` }} pointerEvents="none" />}
      {q.bent && <path d={curve(a, { x: b.x + 120, y: b.y - 40 })} fill="none" stroke="var(--xp-caution)" strokeWidth="1.5" strokeDasharray="2 4" pointerEvents="none" />}
      {(selected || hovered || q.building > 0 || q.tripped > 0) && (
        <g transform={`translate(${mid.x},${mid.y - 12})`} pointerEvents="none">
          <rect x="-46" y="-10" width="92" height="18" rx="9" fill="rgba(13,13,12,0.92)" stroke={selected ? 'var(--xp-ink)' : 'var(--xp-line-2)'} />
          <text textAnchor="middle" y="3" fontSize="9.5" fill="var(--xp-ink)" fontFamily="var(--xp-mono)">
            {q.building > 0 ? `bangun ${q.building}'` : q.tripped > 0 ? `trip · ${q.tripped}'` : `${fmt(Math.abs(q.flow))}/${fmt(cap)} MW`}
          </text>
        </g>
      )}
    </g>
  );
}

function Ring({ r, frac, color, width = 3 }) {
  const c = 2 * Math.PI * r;
  return <circle r={r} fill="none" stroke={color} strokeWidth={width} strokeDasharray={`${Math.max(0, Math.min(1, frac)) * c} ${c}`} transform="rotate(-90)" strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.4s' }} />;
}

function OpsNode({ n, t, selected, target, hot, crewMode, onDown }) {
  const common = { onPointerDown: onDown, style: { cursor: crewMode ? 'crosshair' : 'pointer', touchAction: 'none' } };
  const sel = selected ? 'var(--xp-ink)' : target ? 'var(--xp-stable)' : null;
  if (n.kind === 'source') {
    const off = n.status === 'offline';
    const busy = n.status === 'starting' || n.status === 'calibrating';
    const store = n.reservoir != null ? n.reservoir / n.reservoirMax : n.energy != null ? n.energy / n.energyMax : null;
    return (
      <g transform={`translate(${n.x},${n.y})`} {...common} opacity={off ? 0.55 : 1}>
        {(sel || hot) && <rect x="-54" y="-35" width="108" height="70" rx="12" fill="none" stroke={hot ? 'var(--xp-stable)' : sel} strokeWidth="1.5" strokeDasharray={target && !selected ? '4 4' : undefined} />}
        <rect x="-48" y="-29" width="96" height="58" rx="9" fill="#1c1c1a" stroke={busy ? 'var(--xp-caution)' : 'rgba(237,232,221,0.18)'} strokeDasharray={off ? '4 4' : undefined} />
        <text x="-38" y="-12" fontSize="9.5" fill="rgba(237,232,221,0.5)" fontFamily="var(--xp-mono)" letterSpacing="1">
          {n.short} · {n.fuel.toUpperCase()}
        </text>
        <text x="-38" y="8" fontSize="16" fill="var(--xp-ink)" fontFamily="var(--xp-mono)">
          {busy ? `${n.status === 'starting' ? 'start' : 'kalibr.'} ${n.left}'` : off ? 'mati' : `${fmt(n.out)}`}
          {!busy && !off && (
            <tspan fontSize="9.5" fill="rgba(237,232,221,0.45)">
              {' '}
              /{fmt(n.cap)} MW
            </tspan>
          )}
        </text>
        <rect x="-38" y="15" width="76" height="3" rx="1.5" fill="rgba(237,232,221,0.1)" />
        <rect x="-38" y="15" width={76 * Math.min(1, n.out / n.cap)} height="3" rx="1.5" fill={n.out / n.cap > 0.95 ? 'var(--xp-caution)' : 'var(--xp-ink)'} style={{ transition: 'width 0.4s' }} />
        {store != null && (
          <>
            <rect x="-38" y="21" width="76" height="2" rx="1" fill="rgba(237,232,221,0.08)" />
            <rect x="-38" y="21" width={76 * store} height="2" rx="1" fill={store < 0.2 ? 'var(--xp-signal)' : 'var(--xp-info)'} />
          </>
        )}
      </g>
    );
  }
  if (n.kind === 'bus') {
    const tripped = n.status === 'tripped';
    const heatCol = n.heat > 70 ? 'var(--xp-signal)' : n.heat > 40 ? 'var(--xp-caution)' : 'rgba(237,232,221,0.25)';
    return (
      <g transform={`translate(${n.x},${n.y})`} {...common}>
        {(sel || hot) && <circle r="50" fill="none" stroke={hot ? 'var(--xp-stable)' : sel} strokeWidth="1.5" strokeDasharray={target && !selected ? '4 4' : undefined} />}
        {n.heat > 70 && !tripped && <circle r="44" fill="none" stroke="var(--xp-signal)" className="xp-ping" />}
        <circle r="36" fill={tripped ? 'rgba(255,91,31,0.15)' : '#1c1c1a'} stroke="rgba(237,232,221,0.18)" />
        <Ring r={42} frac={n.heat / 100} color={heatCol} width={2} />
        <Ring r={31} frac={n.load / n.cap} color={n.load / n.cap > 0.84 ? 'var(--xp-caution)' : 'var(--xp-ink)'} width={4} />
        <text y="-4" textAnchor="middle" fontSize="10" fill="rgba(237,232,221,0.55)" fontFamily="var(--xp-mono)" letterSpacing="1">
          {n.short}
        </text>
        <text y="12" textAnchor="middle" fontSize="13" fill={tripped ? 'var(--xp-signal)' : 'var(--xp-ink)'} fontFamily="var(--xp-mono)">
          {tripped ? 'TRIP' : `${Math.round((n.load / n.cap) * 100)}%`}
        </text>
        <text y="56" textAnchor="middle" fontSize="10.5" fill="rgba(237,232,221,0.6)">
          {n.label} · {Math.round(n.heat)}°
        </text>
      </g>
    );
  }
  if (n.kind === 'proc') {
    return (
      <g transform={`translate(${n.x},${n.y})`} {...common}>
        {sel && <rect x="-30" y="-30" width="60" height="60" transform="rotate(45)" fill="none" stroke={sel} strokeWidth="1.5" />}
        <rect x="-22" y="-22" width="44" height="44" transform="rotate(45)" fill="#1c1c1a" stroke="var(--xp-info)" strokeOpacity="0.6" />
        <text y="4" textAnchor="middle" fontSize="11" fill="var(--xp-info)" fontFamily="var(--xp-mono)">
          {n.short}
        </text>
        <text y="46" textAnchor="middle" fontSize="10.5" fill="rgba(237,232,221,0.55)">
          {n.label}
        </text>
      </g>
    );
  }
  if (n.kind === 'sink') {
    const frac = n.demand ? n.served / n.demand : 1;
    const short = frac < 0.98;
    const dirty = n.purityReq && n.purity < n.purityReq;
    return (
      <g transform={`translate(${n.x},${n.y})`} {...common}>
        {sel && <rect x="-72" y="-36" width="144" height="72" rx="13" fill="none" stroke={sel} strokeWidth="1.5" />}
        {short && <rect x="-66" y="-30" width="132" height="60" rx="10" fill="none" stroke="var(--xp-signal)" className="xp-breathe" strokeWidth="1.5" />}
        <rect x="-66" y="-30" width="132" height="60" rx="10" fill={n.shed ? 'url(#ops-hatch)' : '#1c1c1a'} stroke="rgba(237,232,221,0.18)" />
        <text x="-56" y="-13" fontSize="9.5" fill="rgba(237,232,221,0.55)" fontFamily="var(--xp-mono)" letterSpacing="1">
          {n.short}
          {n.vital ? ' · PRIORITAS' : ''}
        </text>
        <text x="-56" y="6" fontSize="14" fill={short ? 'var(--xp-signal)' : 'var(--xp-ink)'} fontFamily="var(--xp-mono)">
          {fmt(n.served)}
          <tspan fontSize="9.5" fill="rgba(237,232,221,0.45)">/{fmt(n.demand)} MW</tspan>
        </text>
        <rect x="-56" y="14" width="112" height="4" rx="2" fill="rgba(237,232,221,0.1)" />
        <rect x="-56" y="14" width={112 * Math.min(1, frac)} height="4" rx="2" fill={short ? 'var(--xp-signal)' : 'var(--xp-stable)'} style={{ transition: 'width 0.4s' }} />
        {(n.dr !== 'none' || n.shed || dirty) && (
          <text x="-56" y="44" fontSize="9.5" fontFamily="var(--xp-mono)" fill={dirty ? 'var(--xp-caution)' : 'var(--xp-ink-3)'}>
            {n.dr === 'pending' ? 'menimbang…' : n.dr === 'active' ? `DR −45% · ${n.drLeft}'` : n.dr === 'rejected' ? 'DR ditolak' : ''}
            {n.shed ? ' bergilir −35%' : ''}
            {dirty ? ` kualitas ${Math.round(n.purity * 100)}%` : ''}
          </text>
        )}
      </g>
    );
  }
  if (n.kind === 'depot') {
    return (
      <g transform={`translate(${n.x},${n.y})`} {...common}>
        <rect x="-44" y="-16" width="88" height="32" rx="8" fill="none" stroke="rgba(237,232,221,0.15)" strokeDasharray="3 4" />
        <text y="-22" textAnchor="middle" fontSize="9.5" fill="rgba(237,232,221,0.4)" fontFamily="var(--xp-mono)" letterSpacing="1">
          {n.short}
        </text>
      </g>
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
function Inspector({ s, node, pipe, unit, act, onClose, side = 'right' }) {
  const [hoverAct, setHoverAct] = useState(null);
  let title = '';
  let kicker = '';
  const rows = [];
  const actions = [];
  const A = (label, Icon, action, opts = {}) => actions.push({ label, Icon, action, ...opts });

  if (node) {
    title = node.label;
    if (node.kind === 'source') {
      kicker = `Pembangkit · ${node.fuel}`;
      rows.push(['Output', `${fmt(node.out)} / ${fmt(node.cap)} MW`], ['Status', { online: 'beroperasi', offline: 'mati', starting: `start ${node.left}'`, calibrating: `kalibrasi ${node.left}'` }[node.status]], ['Biaya', `${node.cost} · relatif`]);
      if (node.reservoir != null) rows.push(['Waduk', `${fmt((node.reservoir / node.reservoirMax) * 100)}%`]);
      if (node.energy != null) rows.push(['Energi', `${fmt((node.energy / node.energyMax) * 100)}%`]);
      if (node.solar) rows.push(['Catatan', 'Mengikuti matahari']);
      if (node.id === 'pltg') node.status === 'offline' ? A('Nyalakan', Zap, { type: 'start_source', id: node.id }) : A('Matikan', Zap, { type: 'stop_source', id: node.id }, { danger: true });
      if (node.reservoir != null) A(node.conserve ? 'Output penuh' : 'Hemat air', Radio, { type: 'conserve', id: node.id });
    } else if (node.kind === 'bus') {
      kicker = 'Gardu induk';
      rows.push(['Beban', `${fmt(node.load)} / ${fmt(node.cap)} MW`], ['Suhu', `${Math.round(node.heat)}°`], ['Status', node.status === 'tripped' ? 'TRIP' : 'beroperasi']);
      A(node.status === 'tripped' ? 'Kirim kru: pulihkan' : 'Kirim kru: dinginkan', Wrench, { type: 'dispatch_crew', id: node.id });
    } else if (node.kind === 'proc') {
      kicker = 'Intermediari · pemurni daya';
      const b = s.pipes.gi1_svc;
      rows.push(['Throughput', b.bent ? 'dilewati' : `maks ${fmt(node.cap)} MW`], ['Kualitas keluar', b.bent ? '86%' : '100%']);
      A(b.bent ? 'Lewat SVC lagi' : 'Bypass SVC', Route, { type: 'bend', id: 'gi1_svc' }, { previewId: 'gi1_svc' });
    } else if (node.kind === 'sink') {
      kicker = node.vital ? 'Beban · prioritas' : 'Beban';
      rows.push(['Terlayani', `${fmt(node.served)} / ${fmt(node.demand)} MW`]);
      if (node.purityReq) rows.push(['Kualitas daya', `${Math.round(node.purity * 100)}% (butuh ${node.purityReq * 100}%)`]);
      if (node.flexible) rows.push(['Kesediaan DR', `${Math.round(node.willingness * 100)}%`]);
      if (node.sheddable) A(node.shed ? 'Pulihkan pasokan' : 'Pemadaman bergilir', Unplug, { type: 'shed', id: node.id }, { danger: !node.shed });
      if (node.flexible) A('Minta turun beban', Send, { type: 'request_dr', id: node.id }, { disabled: node.dr === 'pending' || node.dr === 'active' });
      if (node.vital) rows.push(['Proteksi', 'dilayani lebih dulu']);
    } else if (node.kind === 'depot') {
      kicker = 'Kru lapangan';
      for (const u of Object.values(s.units)) rows.push([u.name, u.task ? 'memperbaiki' : u.queue.length ? 'bergerak' : 'siaga']);
    }
  }
  if (pipe) {
    const a = s.nodes[pipe.from];
    const b = s.nodes[pipe.to];
    kicker = 'Saluran';
    title = `${a?.short} → ${b?.short}`;
    rows.push(['Aliran', `${fmt(Math.abs(pipe.flow))} / ${fmt(pipe.cap * (pipe.overclock ? 1.35 : 1))} MW`], ['Panas', `${Math.round(pipe.heat)}°`], ['Status', pipe.building ? `dibangun ${pipe.building}'` : pipe.tripped ? `trip ${pipe.tripped}'` : pipe.active ? 'aktif' : 'terputus']);
    if (!pipe.tie && !pipe.building) A(pipe.overclock ? 'Overclock: matikan' : 'Overclock', Flame, { type: 'overclock', id: pipe.id }, { danger: !pipe.overclock });
    if (pipe.bendable) A(pipe.bent ? 'Lewat SVC lagi' : 'Bypass SVC', Route, { type: 'bend', id: pipe.id });
    if (!pipe.building && !pipe.tripped) pipe.active ? A('Putus', Unplug, { type: 'disconnect', id: pipe.id }, { danger: true }) : A('Sambung', Plug, { type: 'connect', id: pipe.id });
  }
  if (unit) {
    kicker = 'Kru lapangan';
    title = unit.name;
    rows.push(['Status', unit.task ? `memperbaiki · ${unit.task.left}'` : unit.queue.length ? `menuju ${s.nodes[unit.queue[0]]?.label}` : 'siaga']);
    if (unit.queue.length > 1) rows.push(['Rencana', unit.queue.map((id) => s.nodes[id]?.short).join(' → ')]);
  }

  return (
    <motion.aside
      className={`absolute z-10 ${side === 'left' ? 'left-3' : 'right-3'} top-3 w-[min(280px,calc(100%-24px))] rounded-[14px] border p-4`}
      style={{ background: 'rgba(16,16,15,0.97)', borderColor: 'var(--xp-line-2)', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}
      initial={{ opacity: 0, x: side === 'left' ? -16 : 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="xp-kicker">{kicker}</div>
          <div className="text-[16px] font-bold mt-0.5" style={{ fontVariationSettings: "'wdth' 85" }}>
            {title}
          </div>
        </div>
        <button className="p-1 -mr-1 rounded hover:bg-white/5" onClick={onClose} aria-label="Tutup inspektor">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <dl className="mt-3 space-y-1">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 text-[12px]">
            <dt style={{ color: 'var(--xp-ink-3)' }}>{k}</dt>
            <dd className="xp-mono text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {unit && (
        <p className="mt-3 text-[11.5px] xp-serif italic" style={{ color: 'var(--xp-ink-2)' }}>
          Ketuk gardu tujuan di peta. Shift + ketuk untuk menambah langkah rencana.
        </p>
      )}
      {actions.length > 0 && (
        <div className="mt-3 pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--xp-line)' }}>
          {actions.map((x, i) => (
            <div key={x.label}>
              <button
                className="xp-btn w-full h-9 justify-start text-[12.5px]"
                disabled={x.disabled}
                style={x.danger ? { borderColor: 'rgba(255,91,31,0.45)' } : undefined}
                onPointerEnter={() => setHoverAct(i)}
                onPointerLeave={() => setHoverAct(null)}
                onFocus={() => setHoverAct(i)}
                onClick={() => act(x.action)}
              >
                <x.Icon className="h-3.5 w-3.5" style={{ color: x.danger ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }} />
                {x.label}
              </button>
              <AnimatePresence>
                {hoverAct === i && (
                  <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="xp-mono text-[10px] px-1 pt-1 overflow-hidden" style={{ color: 'var(--xp-ink-3)' }}>
                    {previewOf(s, x.action.type === 'bend' && !x.action.id ? { ...x.action, id: 'gi1_svc' } : x.action)}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      )}
    </motion.aside>
  );
}

/* ------------------------------------------------------------------ */
function Interrupt({ it, onChoose }) {
  const [pick, setPick] = useState(null);
  const total = 25;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    const iv = setInterval(() => setLeft((l) => Math.max(0, l - 0.1)), 100);
    return () => clearInterval(iv);
  }, []);
  useEffect(() => {
    if (left <= 0) onChoose(pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);
  const opt = it.options.find((o) => o.id === pick);
  return (
    <motion.div className="absolute inset-0 z-20 grid place-items-center p-3 overflow-y-auto" style={{ background: 'rgba(10,10,9,0.78)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="alertdialog" aria-label={it.title}>
      <motion.div className="w-full max-w-[640px]" initial={{ y: 30, scale: 0.97 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
        <div className="flex items-center gap-2">
          <span className="xp-chip" style={{ color: 'var(--xp-signal)', borderColor: 'var(--xp-signal)' }}>
            {it.kicker}
          </span>
          <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--xp-line-2)' }}>
            <div className="h-full" style={{ width: `${(left / total) * 100}%`, background: left < 8 ? 'var(--xp-signal)' : 'var(--xp-ink-2)', transition: 'width 0.1s linear' }} />
          </div>
          <span className="xp-mono text-[11px]" style={{ color: 'var(--xp-ink-2)' }}>
            {Math.ceil(left)} dtk
          </span>
        </div>
        <h3 className="xp-serif text-[30px] sm:text-[36px] leading-tight mt-3">{it.title}</h3>
        <p className="xp-serif text-[16px] mt-1.5" style={{ color: 'var(--xp-ink-2)' }}>
          {it.body}
        </p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {it.options.map((o) => (
            <motion.button
              key={o.id}
              type="button"
              onClick={() => (sfx.lift(), setPick(pick === o.id ? null : o.id))}
              className="xp-paper relative text-left p-3.5"
              animate={{ y: pick === o.id ? -6 : 0, opacity: pick && pick !== o.id ? 0.6 : 1 }}
              style={{ outline: pick === o.id ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3 }}
            >
              <span className="relative z-[1] block xp-mono text-[9.5px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                {o.kicker}
              </span>
              <span className="relative z-[1] block text-[16px] font-extrabold leading-tight mt-1.5" style={{ fontVariationSettings: "'wdth' 80" }}>
                {o.label}
              </span>
              <span className="relative z-[1] block xp-serif text-[13px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
                {o.description}
              </span>
              {pick === o.id && o.hint && (
                <span className="relative z-[1] block xp-serif italic text-[12.5px] mt-2" style={{ color: 'var(--xp-paper-ink-2)' }}>
                  ◆ {o.hint}
                </span>
              )}
            </motion.button>
          ))}
        </div>
        <div className="mt-4 flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <HoldToCommit ready={!!opt} label="Tahan untuk memerintahkan" hint="Pilih satu perintah" onCommit={() => onChoose(pick)} />
          </div>
          <button className="xp-btn xp-btn-ghost h-11 text-[12.5px]" onClick={() => onChoose(null)}>
            Atur sendiri di peta
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
