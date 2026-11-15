import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useAnimationControls, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Volume2, VolumeX, Layers, X } from 'lucide-react';
import './xp.css';
import { composeScreen, moduleId, computePressure, pressureTier } from './model';
import { sfx } from './sound';
import { VitalsStrip, TensionLine } from './stage/Instruments';
import { Threads, Stakeholders, Feed, PeopleStrip } from './stage/Rails';
import { Readout } from './stage/Readout';
import { Dispatch, Outcome } from './stage/Narrative';
import { BeatTransition, Fuse, ExperienceLayer, Briefing } from './stage/Overlays';
import { Dock } from './decisions/Dock';
import { FlowSketch } from './decisions/FlowSketch';
import { Debrief } from './Debrief';
import { LiveModule } from './modules/LiveModule';
import { voice } from './voice/engine';
import { VoiceButton, ReadButton } from './voice/VoiceLayer';
import { resolveScene } from './people/cast';

const MEDAL_SHORT = { COMEBACK: 'CB', 'FIRST BLOOD': 'FB', RAMPAGE: 'RP', SAVAGE: 'SV', FLAWLESS: 'FL', GODLIKE: 'GL' };

/**
 * The Situation Table. Source-agnostic: renders any `world` (demo simulation
 * or live arena adapter). Interaction grammar, identical for every module:
 *   READ → LIFT → FEEL (forecast ghosts) → COMMIT (hold) → RIPPLE
 */
export function ArenaStage({ world, onExit, onReplay, onNext, resultsSlot }) {
  const { phase, actions } = world;
  const [forecast, setForecast] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [sound, setSound] = useState(sfx.enabled);
  const controls = useAnimationControls();
  const reduce = useReducedMotion();
  const scroller = useRef(null);
  const mainRef = useRef(null);
  const roles = useMemo(() => composeScreen(world.screen?.modules), [world.screen]);
  const screenId = world.screen?.screen_id;
  const isOps = roles.ops.length > 0;

  // Live phases stream world values every tick; the instruments follow them.
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (phase === 'outcome' || phase === 'transition') setLive(null);
  }, [phase, screenId]);
  const vitals = useMemo(
    () => (live ? world.vitals.map((v) => (live[v.id] != null ? { ...v, value: Math.min(v.max, Math.max(v.min, live[v.id])) } : v)) : world.vitals),
    [live, world.vitals]
  );
  const pressure = live ? computePressure(vitals, world.direction) : world.pressure;
  const shown = live ? { ...world, vitals, pressure, tier: pressureTier(pressure), clock: live.clock ? (/^\d/.test(live.clock) ? `Pukul ${live.clock}` : live.clock) : world.clock } : world;
  const opsPrev = useMemo(
    () => ({ choiceId: world.log?.at(-1)?.choiceId, ...Object.fromEntries(world.vitals.map((v) => [v.id, v.value])) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [screenId]
  );

  useEffect(() => {
    if (phase !== 'deciding') setForecast(null);
  }, [phase, screenId]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    mainRef.current?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, [phase, screenId, reduce]);

  const preview = useCallback(
    (id, output) => {
      setForecast(output ? actions.preview?.(output, id) ?? null : null);
    },
    [actions]
  );

  const shake = useCallback(
    (kind) => {
      if (reduce) return;
      controls.start({
        x: kind === 'hard' ? [0, -12, 10, -7, 4, 0] : [0, -4, 3, 0],
        transition: { duration: kind === 'hard' ? 0.45 : 0.3 },
      });
    },
    [controls, reduce]
  );

  // Space / Enter continues after a ripple.
  useEffect(() => {
    if (phase !== 'outcome') return;
    const key = (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && e.target?.tagName !== 'BUTTON' && !e.repeat) {
        e.preventDefault();
        actions.advance();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [phase, actions]);

  // the realm's voice-over clips are fetched ahead (only this realm's)
  const realmId = world.scenario?.id;
  useEffect(() => {
    voice.scope(realmId);
    return () => voice.scope(null);
  }, [realmId]);

  const openThreads = world.threads.filter((t) => t.status !== 'resolved');
  const hasNewThread = world.threads.some((t) => t.isNew);
  const deciding = phase === 'deciding';
  const showScreen = ['transition', 'deciding', 'committing'].includes(phase);

  // the beat's big picture (content names the place and who is in it) plays
  // at the cut between beats, and the outcome reuses its place. The decision
  // screen keeps the small faces: there the table needs the room.
  const beatScene = useMemo(
    () => resolveScene(world.beat?.scene, { role: world.scenario?.role, advisor: world.scenario?.advisor, stakeholders: world.stakeholders }),
    [world.beat?.scene, world.scenario, world.stakeholders]
  );
  const sceneSetting = world.beat?.scene?.setting ?? world.scenario?.scene?.setting;

  return (
    <motion.div className="xp-root" style={{ '--p': pressure }} animate={controls}>
      <div className="xp-layer xp-stage-grid">
        <TopBar world={shown} onExit={onExit} sound={sound} onSound={() => (sfx.setEnabled(!sound), setSound(!sound))} onSheet={() => setSheet(true)} openCount={openThreads.length} hot={hasNewThread} />

        <div className="pt-1 pb-3">
          <VitalsStrip vitals={vitals} forecast={deciding ? forecast : null} compact={isOps && showScreen} />
        </div>

        <div className={`xp-body min-h-0 ${isOps && showScreen ? 'xp-body-live' : ''}`}>
          {!(isOps && showScreen) && (
            <aside className="xp-side xp-rail-dim pt-1 overflow-y-auto xp-scroll" data-hot={hasNewThread}>
              <Threads threads={world.threads} />
            </aside>
          )}

          <main ref={mainRef} className="min-h-0 flex flex-col overflow-y-auto xp-noscroll lg:overflow-visible">
            {isOps && showScreen && world.screen && (
              <motion.div key={`ops-${screenId}`} className="flex-1 min-h-0 flex flex-col pb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {phase === 'deciding' ? (
                  <div className="flex-1 h-[max(660px,calc(100dvh-170px))] max-h-[980px]">
                    <LiveModule
                      module={roles.ops[0]}
                      prev={opsPrev}
                      onLive={(v) => setLive((prevLive) => ({ ...(prevLive ?? {}), ...v }))}
                      onFeed={actions.pushFeed}
                      onExperience={actions.pushExperience}
                      onComplete={(output) => actions.commit([{ module: roles.ops[0], output }])}
                    />
                  </div>
                ) : (
                  <div className="flex-1 min-h-[400px] rounded-[16px] border grid place-items-center" style={{ borderColor: 'var(--xp-line)' }}>
                    <span className="xp-mono text-[11px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-ink-3)' }}>
                      {phase === 'committing' ? 'Dunia merespons' : 'Menyiapkan jaringan…'}
                    </span>
                  </div>
                )}
              </motion.div>
            )}
            <div ref={scroller} className={`${isOps && showScreen ? 'hidden' : ''} flex-none lg:flex-1 lg:min-h-0 lg:overflow-y-auto xp-scroll`}>
              <div className="mx-auto max-w-[880px] px-1 pt-2 pb-6">
                <AnimatePresence mode="wait">
                  {showScreen && world.screen && (
                    <motion.div key={`s-${screenId}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
                      <div className={roles.instruments.length ? 'grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start' : ''}>
                      <Dispatch screen={world.screen} beat={world.beat} direction={world.direction} clock={world.clock} narrative={roles.narrative} whispers={roles.whispers} voiced={deciding && !isOps} />
                      {/* the side rail is hidden below lg: the people come into the main column */}
                      <div className="lg:hidden mt-4">
                        <PeopleStrip people={world.stakeholders} forecast={deciding ? forecast : null} />
                      </div>
                      {roles.instruments.length > 0 && (
                        <div className="mt-5 xl:mt-0 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 xl:pt-10">
                          {roles.instruments.map((m) =>
                            (m.module_type ?? m.type) === 'data' ? <Readout key={moduleId(m)} module={m} /> : <div key={moduleId(m)} className="xp-panel py-3"><FlowSketch module={m} readOnly /></div>
                          )}
                        </div>
                      )}
                      </div>
                      {roles.unknown.length > 0 && (
                        <p role="status" className="mt-4 xp-mono text-[11px]" style={{ color: 'var(--xp-ink-3)' }}>
                          {roles.unknown.length} modul belum tersedia di meja ini.
                        </p>
                      )}
                    </motion.div>
                  )}
                  {phase === 'outcome' && world.outcome && (
                    <motion.div key={`o-${screenId}`} className="min-h-[50vh] flex items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                      <Outcome outcome={world.outcome} vitals={world.vitals} people={world.stakeholders} setting={sceneSetting} role={world.scenario?.role} onContinue={actions.advance} busy={world.busy} ending={!world.outcome.next && world.mode === 'sim'} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex-none pb-4 pt-1">
              <AnimatePresence mode="wait">
                {deciding && roles.decisions.length > 0 && (
                  <Dock key={`d-${screenId}`} modules={roles.decisions} vitals={world.vitals} people={world.stakeholders} onPreview={preview} onDraft={actions.setDraft} onTouch={actions.touch} onCommit={(list) => actions.commit(list)} />
                )}
                {deciding && roles.decisions.length === 0 && !isOps && actions.complete && (
                  <motion.div key="cont" className="flex justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <button className="xp-btn xp-btn-solid h-12 px-6" onClick={actions.complete} disabled={world.busy}>
                      Lanjut
                    </button>
                  </motion.div>
                )}
                {phase === 'committing' && !isOps && <Committing key="c" />}
              </AnimatePresence>
            </div>
          </main>

          {/* people and news stay beside the live world too: they react to what you do in it */}
          <aside className="xp-side xp-rail-dim pt-1 min-h-0" data-hot={deciding && !!forecast}>
            <Stakeholders people={world.stakeholders} forecast={deciding ? forecast : null} />
            <Feed feed={world.feed} />
          </aside>
        </div>
      </div>

      <AnimatePresence>{phase === 'briefing' && <Briefing key="brief" scenario={world.scenario} vitalsCount={world.vitals.length} onBegin={actions.begin} />}</AnimatePresence>
      <BeatTransition show={phase === 'transition'} cycle={world.cycle} direction={world.direction} headline={world.beat?.headline} subline={world.beat?.subline} scene={beatScene} />
      <Fuse countdown={world.countdown} active={deciding} />
      <ExperienceLayer events={world.experience} paused={phase === 'transition' || phase === 'briefing' || phase === 'ended'} advisor={world.scenario?.advisor} onDone={actions.dismissExperience} onRendered={actions.ackExperience} onShake={shake} />
      <MobileSheet open={sheet} onClose={() => setSheet(false)} world={world} forecast={deciding ? forecast : null} />
      <AnimatePresence>{phase === 'ended' && <Debrief key="debrief" world={world} onReplay={onReplay} onNext={onNext} onExit={onExit} resultsSlot={resultsSlot} />}</AnimatePresence>
      {world.error && (
        <div role="alert" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[400] max-w-[92vw] rounded-full px-4 py-2 text-[13px] border" style={{ background: 'var(--xp-bg-2)', borderColor: 'var(--xp-signal)', color: 'var(--xp-ink)' }}>
          {world.error}
          {actions.retry && (
            <button className="ml-3 underline" onClick={actions.retry}>
              Coba lagi
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}

function TopBar({ world, onExit, sound, onSound, onSheet, openCount, hot }) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const t = setTimeout(() => setConfirm(false), 3200);
    return () => clearTimeout(t);
  }, [confirm]);
  const midGame = !['briefing', 'ended'].includes(world.phase);
  // leaving the table silences it: no line trails into the lobby
  const leave = () => {
    voice.stop();
    onExit?.();
  };
  return (
    <header className="flex items-center gap-3 px-4 lg:px-6 h-[60px]">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {confirm ? (
          <button className="xp-btn h-9 px-3 text-[12px]" style={{ borderColor: 'var(--xp-signal)', color: 'var(--xp-signal)' }} onClick={leave}>
            Tinggalkan arena?
          </button>
        ) : (
          <button className="xp-btn xp-btn-ghost xp-icon-btn" onClick={() => (midGame ? setConfirm(true) : leave())} aria-label="Keluar dari arena">
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        <div className="min-w-0 leading-tight">
          <div className="xp-kicker truncate">{world.scenario?.codename ?? 'Arena'}</div>
          <div className="text-[15px] font-bold truncate" style={{ fontVariationSettings: "'wdth' 85" }}>
            {world.scenario?.title}
          </div>
        </div>
      </div>
      <div className="hidden sm:flex justify-center flex-1">
        <TensionLine pressure={world.pressure} tier={world.tier} direction={world.direction} />
      </div>
      <div className="flex items-center justify-end gap-1.5 flex-1">
        {world.clock && world.cycle > 0 && (
          <span className="hidden md:inline xp-mono text-[11px] mr-2" style={{ color: 'var(--xp-ink-2)' }}>
            {world.clock}
          </span>
        )}
        <div className="hidden md:flex items-center gap-1 mr-1" aria-label={`${world.medals.length} medali`}>
          <AnimatePresence>
            {world.medals.map((m) => (
              <motion.span
                key={m.id}
                title={m.tier}
                className="grid place-items-center h-7 w-7 rounded-[6px] border xp-display text-[12px]"
                style={{ borderColor: 'var(--xp-stable)', color: 'var(--xp-stable)', transform: 'rotate(-6deg)' }}
                initial={{ scale: 3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 2.1, type: 'spring', stiffness: 400, damping: 18 }}
              >
                {MEDAL_SHORT[m.tier] ?? m.tier.slice(0, 2)}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
        <button className="xp-btn xp-btn-ghost xp-icon-btn" onClick={onSound} aria-label={sound ? 'Matikan suara' : 'Nyalakan suara'} aria-pressed={sound}>
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        {/* read-aloud + voice level; under 384 px the fuse's timer pill needs this room, the situation sheet carries them there */}
        <span className="inline-flex max-[383px]:hidden">
          <ReadButton className="xp-btn xp-btn-ghost xp-icon-btn" size="h-4 w-4" />
          <VoiceButton className="xp-btn xp-btn-ghost xp-icon-btn" size="h-4 w-4" />
        </span>
        <button className="xp-btn xp-only-narrow h-9 px-3 text-[12px] relative" onClick={onSheet} aria-label="Buka situasi">
          <Layers className="h-3.5 w-3.5" /> {openCount}
          {hot && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full" style={{ background: 'var(--xp-signal)' }} />}
        </button>
      </div>
    </header>
  );
}

function Committing() {
  return (
    <motion.div className="flex flex-col items-center gap-3 py-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="status" aria-live="polite">
      <div className="relative h-px w-[220px] overflow-hidden" style={{ background: 'var(--xp-line-2)' }}>
        <motion.span className="absolute inset-y-0 w-1/3" style={{ background: 'var(--xp-ink)' }} animate={{ x: ['-100%', '300%'] }} transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }} />
      </div>
      <span className="xp-mono text-[11px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-ink-2)' }}>
        Dunia merespons
      </span>
    </motion.div>
  );
}

function MobileSheet({ open, onClose, world, forecast }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="sheet" className="fixed inset-0 z-[250] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose} />
          <motion.div
            className="absolute left-0 right-0 bottom-0 max-h-[82vh] overflow-y-auto xp-scroll rounded-t-[20px] border-t px-5 pt-3 pb-8 space-y-6"
            style={{ background: 'var(--xp-bg-2)', borderColor: 'var(--xp-line-2)' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(e, i) => i.offset.y > 120 && onClose()}
            role="dialog"
            aria-label="Situasi"
          >
            <div className="flex items-center justify-between">
              <span className="mx-auto block h-1 w-10 rounded-full" style={{ background: 'var(--xp-line-3)' }} />
              {/* read-aloud + voice level on the narrowest phones (the top bar has no room beside the fuse) */}
              <span className="absolute left-4 top-3 min-[384px]:hidden inline-flex gap-1">
                <VoiceButton className="p-1" size="h-4 w-4" align="left" />
                <ReadButton className="p-1" size="h-4 w-4" />
              </span>
              <button className="absolute right-4 top-3 p-1" onClick={onClose} aria-label="Tutup">
                <X className="h-4 w-4" />
              </button>
            </div>
            <Threads threads={world.threads} />
            <Stakeholders people={world.stakeholders} forecast={forecast} />
            <div className="max-h-[320px] flex flex-col">
              <Feed feed={world.feed} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
