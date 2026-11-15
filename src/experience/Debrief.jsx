import { useEffect, useMemo, useState } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, RotateCcw, LogOut } from 'lucide-react';
import { ENDING, DIRECTION, formatValue, formatDelta, deltaTone, toneColor } from './model';
import { useCountUp } from './stage/Instruments';
import { useVoiceChain } from './stage/Narrative';
import { useReadAloud } from './voice/useVoice';
import { sfx } from './sound';
import { Person as Figure } from './people/Person';
import { groupScene } from './people/cast';
import { SceneCard } from './stage/SceneCard';

const MEDAL_NAME = { COMEBACK: 'Comeback', 'FIRST BLOOD': 'First Blood', RAMPAGE: 'Rampage', FLAWLESS: 'Flawless', SAVAGE: 'Savage', GODLIKE: 'Godlike' };

const fade = (d = 0) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } });

/**
 * Debrief: the ending is a story you just wrote, not a score sheet.
 * Order matters — consequence first, the arc second, reward last, and
 * the next hook while curiosity is highest.
 */
export function Debrief({ world, onReplay, onNext, onExit, resultsSlot }) {
  const e = world.ending ?? {};
  const meta = ENDING[e.type] ?? { label: e.type ?? 'Selesai', tone: 'neutral' };
  const [focus, setFocus] = useState(null);
  useEffect(() => {
    sfx.stamp();
  }, []);
  // the voice-over closes the realm at the ending (anchors: title → reason,
  // narrator P2, chained; the track speaks at the title); the read-aloud reads
  // the title and the reason; the numbers below stay text
  const present = useIsPresent();
  useReadAloud([e.title, e.reason], present);
  useVoiceChain(
    [
      { text: e.title, by: 'narrator', pri: 2, delay: 450 },
      { text: e.reason, by: 'narrator', pri: 2, delay: 300 },
    ],
    present
  );
  const group = useMemo(
    () =>
      groupScene({
        setting: world.scenario?.scene?.setting,
        people: world.stakeholders ?? [],
        start: Object.fromEntries((world.scenario?.stakeholders ?? []).map((p) => [p.id, p.mood ?? 0])),
      }),
    [world.scenario, world.stakeholders]
  );
  const log = world.log ?? [];
  const decisiveCycles = new Set((e.decisive ?? []).map((d) => d.cycle));

  return (
    <motion.div className="fixed inset-0 z-[180] overflow-y-auto xp-scroll" style={{ background: 'var(--xp-bg)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mx-auto max-w-[1040px] px-5 sm:px-8 pt-10 pb-24">
        <motion.div {...fade(0)} className="flex items-center gap-2 flex-wrap">
          <span className="xp-chip">Akhir realm · {world.scenario?.codename}</span>
          {e.demo && <span className="xp-chip" style={{ color: 'var(--xp-ink-3)' }}>Simulasi demo</span>}
        </motion.div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_auto] items-start">
          <div>
            <motion.h1 {...fade(0.15)} className="xp-serif leading-[1.02] tracking-[-0.02em]" style={{ fontSize: 'clamp(40px, 7vw, 76px)', fontWeight: 500 }}>
              {e.title ?? 'Realm selesai.'}
            </motion.h1>
            {e.reason && (
              <motion.p {...fade(0.35)} className="xp-serif italic mt-4 text-[19px] leading-relaxed max-w-[620px]" style={{ color: 'var(--xp-ink-2)' }}>
                {e.reason}
              </motion.p>
            )}
          </div>
          <motion.div
            className="xp-display justify-self-start lg:justify-self-end px-5 pt-3 pb-2 border-[4px] rounded-[10px]"
            style={{ fontSize: 'clamp(30px, 5vw, 46px)', color: toneColor[meta.tone], borderColor: 'currentColor', rotate: -5 }}
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.6, type: 'spring', stiffness: 380, damping: 20 }}
          >
            {meta.label}
          </motion.div>
        </div>

        {/* The people, at the end: how each of them looks at you now */}
        {world.stakeholders?.length > 0 && (
          <motion.section {...fade(0.5)} className="mt-12">
            <h2 className="xp-kicker">Bagaimana mereka melihatmu sekarang</h2>
            {/* all of them, big, in the realm's place: cheering, arms crossed, hands on heads */}
            <SceneCard scene={group} height="clamp(190px, 40vw, 280px)" className="mt-4" delay={0.6} />
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-4">
              {world.stakeholders.map((p) => {
                const start = world.scenario?.stakeholders?.find((s0) => s0.id === p.id)?.mood ?? 0;
                const d = (p.mood ?? 0) - start;
                return (
                  <li key={p.id} className="w-[92px] flex flex-col items-center text-center">
                    <Figure who={p} mood={p.mood ?? 0} react={d > 0.05 ? 'nod' : d < -0.05 ? 'shake' : null} size={80} />
                    <span className="mt-1 text-[12px] font-semibold leading-tight">{p.name}</span>
                    <span className="xp-mono text-[10px] mt-0.5" style={{ color: d > 0.05 ? 'var(--xp-stable)' : d < -0.05 ? 'var(--xp-signal)' : 'var(--xp-ink-3)' }}>
                      {d > 0.05 ? '▲ lebih percaya' : d < -0.05 ? '▼ kecewa' : 'sama saja'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </motion.section>
        )}

        {/* The arc */}
        {log.length > 0 && (
          <motion.section {...fade(0.7)} className="mt-14">
            <div className="flex items-baseline justify-between">
              <h2 className="xp-kicker">Busur arenamu</h2>
              <span className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                ● momen penentu
              </span>
            </div>
            <ArcChart arc={world.arc} focus={focus} onFocus={setFocus} />
            <ol className={`mt-4 grid gap-2 grid-cols-1 sm:grid-cols-3 ${log.length >= 5 ? 'lg:grid-cols-5' : log.length === 4 ? 'lg:grid-cols-4' : ''}`}>
              {log.map((l) => {
                const decisive = decisiveCycles.has(l.cycle);
                return (
                  <li
                    key={l.cycle}
                    onPointerEnter={() => setFocus(l.cycle)}
                    onPointerLeave={() => setFocus(null)}
                    className="rounded-[12px] border p-3 transition-colors"
                    style={{ borderColor: focus === l.cycle ? 'var(--xp-ink-2)' : decisive ? 'var(--xp-line-3)' : 'var(--xp-line)', background: decisive ? 'rgba(237,232,221,0.04)' : 'transparent' }}
                  >
                    <div className="xp-mono text-[9.5px] tracking-[0.12em] uppercase" style={{ color: 'var(--xp-ink-3)' }}>
                      {String(l.cycle).padStart(2, '0')} · {DIRECTION[l.direction]?.label}
                      {decisive && <span style={{ color: 'var(--xp-ink)' }}> · penentu</span>}
                    </div>
                    <div className="mt-1.5 text-[13px] font-semibold leading-snug">{l.choice}</div>
                    <div className="mt-1 xp-serif italic text-[13px] leading-snug hidden sm:block" style={{ color: 'var(--xp-ink-2)' }}>
                      {l.outcome}
                    </div>
                    <div className="mt-2 xp-mono text-[10.5px]" style={{ color: l.net >= 0 ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
                      {l.net >= 0 ? '▲' : '▼'} dampak {Math.abs(l.net).toFixed(1)}
                      <span style={{ color: 'var(--xp-ink-4)' }}> · {Math.round(l.latency)} dtk</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </motion.section>
        )}

        {/* World: before → after */}
        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <motion.section {...fade(0.9)}>
            <h2 className="xp-kicker">Dunia, sebelum → sesudah</h2>
            <ul className="mt-3 divide-y" style={{ borderColor: 'var(--xp-line)' }}>
              {world.vitals.map((v) => {
                const init = e.initial?.find((x) => x.id === v.id)?.value ?? v.history?.[0] ?? v.value;
                const d = v.value - init;
                const tone = deltaTone(v, d);
                return (
                  <li key={v.id} className="flex items-center justify-between py-2.5" style={{ borderColor: 'var(--xp-line)' }}>
                    <span className="text-[14px]">{v.label}</span>
                    <span className="xp-mono text-[13px] flex items-center gap-3">
                      <span style={{ color: 'var(--xp-ink-3)' }}>{formatValue(v, init)}</span>
                      <span style={{ color: 'var(--xp-ink-4)' }}>→</span>
                      <span>{formatValue(v)}</span>
                      <span className="w-16 text-right" style={{ color: toneColor[tone] }}>
                        {Math.abs(d) > 1e-6 ? `${d > 0 ? '▲' : '▼'} ${formatDelta(v, d)}` : '—'}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </motion.section>

          <motion.section {...fade(1.0)}>
            <h2 className="xp-kicker">Benang</h2>
            <ul className="mt-3 space-y-2">
              {(e.resolved ?? []).map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-[14px]" style={{ color: 'var(--xp-ink-3)' }}>
                  <span className="xp-mono text-[10px] w-16" style={{ color: 'var(--xp-stable)' }}>
                    DITUTUP
                  </span>
                  <span className="line-through">{t.title}</span>
                </li>
              ))}
              {(e.unresolved ?? []).map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-[14px]">
                  <span className="xp-mono text-[10px] w-16" style={{ color: 'var(--xp-signal)' }}>
                    TERBUKA
                  </span>
                  <span>{t.title}</span>
                </li>
              ))}
            </ul>
            {e.unresolved?.length > 0 && (
              <p className="mt-3 xp-serif italic text-[14px]" style={{ color: 'var(--xp-ink-3)' }}>
                Benang yang masih terbuka akan menunggumu di realm berikutnya.
              </p>
            )}
          </motion.section>
        </div>

        {/* Reward */}
        <motion.section {...fade(1.2)} className="mt-14 grid gap-4 md:grid-cols-[1.1fr_1fr]">
          <div className="xp-panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="xp-kicker">Yang kamu bawa pulang</h2>
              {e.demo && <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-4)' }}>tidak resmi · demo</span>}
            </div>
            {e.exp != null ? <ExpCounter value={e.exp} /> : <p className="mt-3 text-[14px]" style={{ color: 'var(--xp-ink-2)' }}>Exp belum tersedia.</p>}
            {world.medals?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {world.medals.map((m, i) => (
                  <motion.span
                    key={m.id}
                    className="xp-display text-[16px] px-2.5 pt-1.5 pb-1 border-2 rounded-md"
                    style={{ color: 'var(--xp-stable)', borderColor: 'currentColor', rotate: i % 2 ? 3 : -4 }}
                    initial={{ scale: 2, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 1.8 + i * 0.15, type: 'spring', stiffness: 400, damping: 18 }}
                  >
                    {MEDAL_NAME[m.tier] ?? m.tier}
                  </motion.span>
                ))}
              </div>
            )}
            {e.durationSec != null && (
              <dl className="mt-5 grid grid-cols-3 gap-3">
                <Stat k="Durasi" v={e.durationSec >= 60 ? `${Math.floor(e.durationSec / 60)} mnt ${e.durationSec % 60} dtk` : `${e.durationSec} dtk`} />
                <Stat k="Keputusan" v={log.length} />
                <Stat k="Rata-rata pikir" v={`${Math.round(e.avgLatency ?? 0)} dtk`} />
              </dl>
            )}
          </div>
          <div className="xp-panel p-5">
            <h2 className="xp-kicker">Bukti kompetensi</h2>
            {resultsSlot ?? (
              <ul className="mt-3 space-y-2.5">
                {(world.scenario?.skills ?? []).map((s) => (
                  <li key={s} className="flex items-center justify-between gap-3">
                    <span className="text-[14px]">{s}</span>
                    <span className="xp-mono text-[10px] whitespace-nowrap" style={{ color: 'var(--xp-caution)' }}>
                      menunggu evaluator
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[12px] leading-relaxed" style={{ color: 'var(--xp-ink-3)' }}>
              Kompetensi dinilai dari pola keputusanmu, bukan dari hasil akhirnya. Penilaian muncul di profil setelah evaluator selesai.
            </p>
          </div>
        </motion.section>

        {/* Next hook */}
        <motion.section {...fade(1.5)} className="mt-14 rounded-[18px] border p-6 sm:p-8 relative overflow-hidden" style={{ borderColor: 'var(--xp-line-2)' }}>
          <div className="absolute right-6 -bottom-6 xp-display pointer-events-none select-none hidden sm:block" style={{ fontSize: 150, color: 'transparent', WebkitTextStroke: '1px rgba(237,232,221,0.07)' }} aria-hidden>
            Lagi
          </div>
          <div className="relative">
            <div className="xp-kicker">Bagaimana kalau…</div>
            <p className="xp-serif mt-2 text-[24px] sm:text-[28px] leading-snug max-w-[640px]">
              {log[0]?.choice ? (
                <>
                  …di siklus pertama kamu tidak memilih <em>“{log[0].choice}”</em>? Dunia akan bercabang ke arah yang sama sekali berbeda.
                </>
              ) : (
                'Setiap realm bisa dimainkan ulang — dan tidak pernah berjalan sama dua kali.'
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {onReplay && (
                <button className="xp-btn xp-btn-solid h-12 px-6 text-[14px]" onClick={onReplay}>
                  <RotateCcw className="h-4 w-4" /> Main lagi, jalur lain
                </button>
              )}
              {onNext && (
                <button className="xp-btn h-12 px-6 text-[14px]" onClick={onNext}>
                  Situasi berikutnya <ArrowRight className="h-4 w-4" />
                </button>
              )}
              {onExit && (
                <button className="xp-btn xp-btn-ghost h-12 px-4 text-[14px]" onClick={onExit}>
                  <LogOut className="h-4 w-4" /> Kembali ke lobi
                </button>
              )}
            </div>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}

function ExpCounter({ value }) {
  const [go, setGo] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setGo(value), 1500);
    return () => clearTimeout(t);
  }, [value]);
  const shown = useCountUp(go, 1400);
  return (
    <div className="mt-3 flex items-baseline gap-2">
      <span className="xp-mono font-medium leading-none" style={{ fontSize: 56, letterSpacing: '-0.03em' }}>
        +{Math.round(shown)}
      </span>
      <span className="xp-kicker">exp</span>
    </div>
  );
}

const Stat = ({ k, v }) => (
  <div>
    <dt className="xp-kicker">{k}</dt>
    <dd className="xp-mono text-[15px] mt-0.5">{v}</dd>
  </div>
);

function ArcChart({ arc = [], focus, onFocus }) {
  if (!arc.length) return null;
  const W = 1000;
  const H = 120;
  const pad = 24;
  const pts = arc.map((a, i) => {
    const x = pad + (i / Math.max(1, arc.length - 1)) * (W - pad * 2);
    const y = 12 + (1 - (a.after ?? a.pressure)) * (H - 36);
    return { x, y, a };
  });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full h-auto" role="img" aria-label="Kurva tekanan sepanjang realm">
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={pad} x2={W - pad} y1={12 + (1 - g) * (H - 36)} y2={12 + (1 - g) * (H - 36)} stroke="var(--xp-line)" strokeDasharray="2 6" />
      ))}
      <text x={pad} y={10} fontSize="10" fill="var(--xp-ink-4)" fontFamily="var(--xp-mono)">
        tekanan tinggi
      </text>
      <motion.path d={d} fill="none" stroke="var(--xp-ink-2)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.9, duration: 1.4, ease: 'easeInOut' }} />
      {pts.map((p) => (
        <g key={p.a.cycle} onPointerEnter={() => onFocus(p.a.cycle)} onPointerLeave={() => onFocus(null)} style={{ cursor: 'default' }}>
          <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
          <circle cx={p.x} cy={p.y} r={p.a.decisive ? 6 : 4} fill={p.a.decisive ? 'var(--xp-ink)' : 'var(--xp-bg)'} stroke="var(--xp-ink)" strokeWidth="2" />
          {(focus === p.a.cycle || p.a.decisive) && (
            <text x={p.x} y={H - 6} fontSize="11" textAnchor={p.x < pad + 40 ? 'start' : p.x > W - pad - 40 ? 'end' : 'middle'} fill={focus === p.a.cycle ? 'var(--xp-ink)' : 'var(--xp-ink-3)'} fontFamily="var(--xp-mono)">
              {p.a.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
