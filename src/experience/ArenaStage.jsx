import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import './xp.css';
import './stage/stage.css';
import { composeScreen, moduleId, payloadOf, computePressure } from './model';
import { VitalsStrip } from './stage/Instruments';
import { Notes } from './stage/Rails';
import { Readout } from './stage/Readout';
import { Lead, Situation } from './stage/Situation';
import { Outcome } from './stage/Outcome';
import { useVoiceChain, Whisper } from './stage/Narrative';
import { Timer, ExperienceLayer, Sheet } from './stage/Overlays';
import { Dock } from './decisions/Dock';
import { FlowSketch } from './decisions/FlowSketch';
import { Debrief } from './Debrief';
import { SoundMenu } from './SoundMenu';
import { LiveModule } from './modules/LiveModule';
import { useReadAloud } from './voice/useVoice';
import { voice } from './voice/engine';

/**
 * The table. One thing on it at a time:
 *   Putuskan (what is happening, what you do, and what you think it will cost)
 *   → Akibat (what it did, and why) → … → Debrief. A live beat opens with a
 *   page of its own, because the controls take the whole screen after it.
 * Source-agnostic: `world` comes from the demo engine or a live backend. A
 * live world has no `situation` phase and sends plain screens; it gets the
 * same decide and outcome pages.
 */
export function ArenaStage({ world, onExit, onReplay, onReplayFrom, onNext, nextTitle, resultsSlot }) {
  const { phase, actions } = world;
  const [notes, setNotes] = useState(false);
  const [draft, setDraft] = useState(null);
  const roles = useMemo(() => composeScreen(world.screen?.modules), [world.screen]);
  const screenId = world.screen?.screen_id;
  const isOps = roles.ops.length > 0;
  const sim = world.mode === 'sim';
  const deciding = phase === 'deciding';
  const closeNotes = useCallback(() => setNotes(false), []);

  // a live module streams world values while it runs; the instruments follow
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (!deciding) {
      setLive(null);
      setDraft(null);
    }
  }, [deciding, screenId]);
  const vitals = useMemo(
    () => (live ? world.vitals.map((v) => (live[v.id] != null ? { ...v, value: Math.min(v.max, Math.max(v.min, live[v.id])) } : v)) : world.vitals),
    [live, world.vitals]
  );
  const opsPrev = useMemo(
    () => ({ choiceId: world.log?.at(-1)?.choiceId, ...Object.fromEntries(world.vitals.map((v) => [v.id, v.value])) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [screenId]
  );

  // what the chosen card promises lights up on the instruments
  const promise = useMemo(() => {
    const sel = roles.decisions.find((m) => (m.module_type ?? m.type) === 'selection');
    const id = draft?.selected_option_ids?.[0];
    const o = id && payloadOf(sel).options?.find((x) => (x.action_id ?? x.id) === id);
    return o?.buys ? Object.fromEntries(o.buys.map((b) => [b.vital, b.level])) : null;
  }, [draft, roles]);
  const forecast = useMemo(() => (!sim && draft ? (actions.preview?.(draft) ?? null) : null), [sim, draft, actions]);

  const realmId = world.scenario?.id;
  useEffect(() => {
    voice.scope(realmId);
    return () => voice.scope(null);
  }, [realmId]);

  const showDecide = ['transition', 'deciding', 'committing'].includes(phase);
  return (
    <div className="xp-root" data-live={(isOps && deciding) || undefined} style={{ '--p': live ? computePressure(vitals, null) : world.pressure }}>
      <div className="xp-layer xp-table">
        <TopBar world={world} clock={live?.clock} onExit={onExit} onNotes={() => setNotes(true)} deciding={deciding} />
        {/* on the outcome page the meters are the page */}
        {phase !== 'ended' && phase !== 'outcome' && <VitalsStrip vitals={vitals} promise={deciding ? promise : null} forecast={deciding ? forecast : null} threads={world.threads} explain />}
        <main className="xp-main">
          <AnimatePresence mode="wait" initial={false}>
            {phase === 'situation' && <Situation key={`s-${screenId}`} world={world} onBegin={actions.begin} />}
            {showDecide && world.screen && (
              <motion.div key={`d-${screenId}`} className="xp-fill" initial={{ opacity: 0 }} animate={{ opacity: phase === 'committing' && !isOps ? 0.35 : 1 }} exit={{ opacity: 0, transition: { duration: 0.09 } }} transition={{ duration: 0.2 }} aria-busy={phase === 'committing'}>
                {isOps ? (
                  <div className="xp-ops xp-scroll">
                    {deciding && (
                      <LiveModule
                        module={roles.ops[0]}
                        prev={opsPrev}
                        onLive={(v) => setLive((x) => ({ ...(x ?? {}), ...v }))}
                        onFeed={actions.pushFeed}
                        onComplete={(output) => actions.commit([{ module: roles.ops[0], output }])}
                      />
                    )}
                  </div>
                ) : roles.decisions.length > 0 ? (
                  <Dock
                    key={screenId}
                    modules={roles.decisions}
                    vitals={world.vitals}
                    people={world.stakeholders}
                    guessFor={actions.guess}
                    fallback={world.countdown?.fallback}
                    first={world.first}
                    onPreview={(id, out) => setDraft(out)}
                    onDraft={actions.setDraft}
                    onTouch={actions.touch}
                    onCommit={actions.commit}
                  >
                    <Question world={world} roles={roles} active={deciding} />
                  </Dock>
                ) : (
                  <div className="xp-decide">
                    <div className="xp-decide-scroll xp-scroll">
                      <div className="xp-page">
                        <Question world={world} roles={roles} active={deciding} />
                      </div>
                    </div>
                    {deciding && actions.complete && (
                      <div className="xp-bar" data-ready>
                        <button className="xp-btn xp-btn-solid xp-cta" onClick={actions.complete} disabled={world.busy}>
                          Lanjut
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
            {phase === 'outcome' && world.outcome && <Outcome key={`o-${world.step ?? screenId}`} outcome={world.outcome} world={world} onContinue={actions.advance} busy={world.busy} />}
          </AnimatePresence>
        </main>
      </div>

      <ExperienceLayer events={world.experience} paused={phase === 'ended'} advisor={world.scenario?.advisor} onDone={actions.dismissExperience} onRendered={actions.ackExperience} />
      <Sheet open={notes} onClose={closeNotes} title="Catatan">
        <Notes world={world} />
      </Sheet>
      <AnimatePresence>{phase === 'ended' && <Debrief key="debrief" world={world} onReplay={onReplay} onReplayFrom={onReplayFrom} onNext={onNext} nextTitle={nextTitle} onExit={onExit} resultsSlot={resultsSlot} />}</AnimatePresence>
      {world.error && (
        <div role="alert" className="xp-error">
          {world.error}
          {actions.retry && (
            <button type="button" onClick={actions.retry}>
              Coba lagi
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** What is happening and what is asked, right above the choices. */
function Question({ world, roles, active }) {
  if (world.mode === 'sim') return <Lead world={world} active={active} />;
  return <LiveQuestion world={world} roles={roles} active={active} />;
}

function LiveQuestion({ world, roles, active }) {
  const { beat, screen } = world;
  useVoiceChain([{ text: screen.title, by: 'narrator', pri: 2, delay: 420 }], active);
  const narrative = roles.narrative.map((m) => {
    const p = payloadOf(m);
    return (m.module_type ?? m.type) === 'implication' ? { title: p.title, text: p.explanation } : { text: p.content ?? p.text };
  });
  // a live screen has no page of its own for the news: it stands above the question
  const news = beat.headline && beat.headline !== screen.title ? beat.headline : null;
  useReadAloud([news, screen.title, screen.dispatch, ...narrative.flatMap((n) => [n.title, n.text])], active);
  return (
    <header className="xp-ask">
      {news && <p className="xp-news">{news}</p>}
      <h1 className="xp-serif xp-question">{screen.title}</h1>
      {screen.dispatch && <p className="xp-gist whitespace-pre-wrap">{screen.dispatch}</p>}
      {narrative.map((n, i) => (
        <p key={i} className="xp-gist whitespace-pre-wrap">
          {n.title && <b>{n.title} </b>}
          {n.text}
        </p>
      ))}
      {roles.whispers.map((m, i) => (
        <Whisper key={i} text={payloadOf(m).hint} />
      ))}
      {roles.instruments.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {roles.instruments.map((m) =>
            (m.module_type ?? m.type) === 'data' ? (
              <Readout key={moduleId(m)} module={m} />
            ) : (
              <div key={moduleId(m)} className="xp-panel py-3">
                <FlowSketch module={m} readOnly />
              </div>
            )
          )}
        </div>
      )}
    </header>
  );
}

function TopBar({ world, clock, onExit, onNotes, deciding }) {
  const [asking, setAsking] = useState(false);
  const { scenario, phase } = world;
  const sim = world.mode === 'sim';
  const close = useCallback(() => setAsking(false), []);
  // leaving the table silences it: no line trails into the lobby
  const leave = () => {
    voice.stop();
    onExit?.();
  };
  const started = sim ? world.log.length > 0 : true;
  const now = clock ? (/^\d/.test(clock) ? `Pukul ${clock}` : clock) : world.clock;
  const openCount = world.threads.filter((t) => t.status !== 'resolved').length;
  return (
    <header className="xp-top">
      <button type="button" className="xp-btn xp-btn-ghost xp-icon-btn" onClick={() => (started && phase !== 'ended' ? setAsking(true) : leave())} aria-label="Keluar dari realm">
        <ArrowLeft className="h-5 w-5" />
      </button>
      <div className="xp-top-title" data-voice-slot>
        <b>{scenario?.title}</b>
        {sim ? <Trail log={world.log} live={phase !== 'ended'} /> : now && <span className="xp-steps">{now}</span>}
      </div>
      {sim && now && <span className="xp-top-clock">{now}</span>}
      <Timer countdown={world.countdown} active={deciding} />
      <SoundMenu timer={sim ? { on: !world.timerOff, set: world.actions.setTimer } : null} />
      <button type="button" className="xp-btn xp-btn-ghost xp-top-notes" onClick={onNotes} aria-label={`Catatan, ${openCount} masalah belum selesai`}>
        <ClipboardList className="h-5 w-5" /> <span>Catatan</span>
        {openCount > 0 && <i aria-hidden>{openCount}</i>}
      </button>
      <Sheet open={asking} onClose={close} title="Keluar dari realm?">
        <p className="xp-leave">{sim ? 'Kemajuanmu tersimpan di perangkat ini. Kamu bisa melanjutkannya kapan saja, tepat dari sini.' : 'Realm ini tetap berjalan di server. Kamu bisa membukanya lagi dari tautan yang sama.'}</p>
        <div className="xp-leave-act">
          <button type="button" className="xp-btn xp-btn-solid" onClick={leave}>
            {sim ? 'Simpan dan keluar' : 'Keluar'}
          </button>
          <button type="button" className="xp-btn" onClick={close}>
            Tetap bermain
          </button>
        </div>
      </Sheet>
    </header>
  );
}

/**
 * The road so far: one stroke per decision, up for what it won, down for what
 * it cost. It grows with every decision and promises no end, because a realm
 * does not know its own length.
 */
function Trail({ log = [], live }) {
  const w = (e, sign) => (e.outcome?.changes ?? []).reduce((n, c) => n + Math.max(0, sign * c.w), 0);
  const h = (x) => Math.min(10, 2 + x * 26);
  const list = log.slice(-14);
  return (
    <span className="xp-trail" role="img" aria-label={log.length ? `${log.length} keputusan sudah diambil` : 'Keputusan pertama'}>
      {list.map((e) => (
        <i key={e.step}>
          <b style={{ height: h(w(e, 1)) }} />
          <u style={{ height: h(w(e, -1)) }} />
        </i>
      ))}
      {live && <em />}
    </span>
  );
}
