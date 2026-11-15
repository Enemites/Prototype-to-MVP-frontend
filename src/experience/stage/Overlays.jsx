import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useIsPresent } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { DIRECTION, toneColor } from '../model';
import { sfx } from '../sound';
import { voice } from '../voice/engine';
import { PLATFORM_LINES } from '../voice/plan';
import { useReadAloud } from '../voice/useVoice';
import { VoiceButton, ReadButton } from '../voice/VoiceLayer';
import { Person as Figure } from '../people/Person';
import { useVoiceChain } from './Narrative';
import { SceneCard } from './SceneCard';
import { resolveScene } from '../people/cast';

/* ------------------------------------------------------------------ */
/* Beat transition — Arena Structure's direction, felt as a scene cut  */
/* ------------------------------------------------------------------ */
export function BeatTransition({ show, cycle, direction, headline, subline, scene }) {
  const [skip, setSkip] = useState(false);
  useEffect(() => {
    setSkip(false);
    if (show) sfx.whoosh();
    // the cut is the seam between two beats: the voice-over bridges it here
    // (anchor: beats.*.headline; the track says the line, narrator P2)
    if (show && headline) voice.say(headline, { by: 'narrator', pri: 2, delay: 380 });
    // a new cycle is the event; the headline is read as it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, cycle]);
  const word = DIRECTION[direction]?.label ?? direction ?? '';
  const hot = direction === 'ESCALATE' || direction === 'COMPLICATE';
  return (
    <AnimatePresence>
      {show && !skip && (
        <motion.div
          key={`t-${cycle}`}
          className="fixed inset-0 z-[150] grid place-items-center overflow-hidden cursor-pointer"
          style={{ background: 'rgba(10,10,9,0.94)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
          onClick={() => setSkip(true)}
          role="status"
          aria-live="assertive"
        >
          <motion.div
            className="absolute xp-display select-none pointer-events-none whitespace-nowrap"
            style={{ fontSize: 'min(34vw, 380px)', color: 'transparent', WebkitTextStroke: `1px ${hot ? 'rgba(255,91,31,0.35)' : 'rgba(237,232,221,0.12)'}` }}
            initial={{ x: '12%', opacity: 0 }}
            animate={{ x: '-6%', opacity: 1 }}
            transition={{ duration: 2.4, ease: 'easeOut' }}
            aria-hidden
          >
            {word}
          </motion.div>
          <motion.div
            className="absolute left-0 right-0 h-px"
            style={{ top: '50%', background: hot ? 'var(--xp-signal)' : 'var(--xp-ink-3)' }}
            initial={{ scaleX: 0, opacity: 0.8 }}
            animate={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 1.1, ease: [0.7, 0, 0.2, 1] }}
          />
          <div className="relative text-center px-6 max-w-[760px]">
            <motion.div className="xp-kicker" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              Siklus {String(cycle).padStart(2, '0')} · <span style={{ color: hot ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>{word}</span>
            </motion.div>
            <motion.h2
              className="xp-serif mt-4 leading-[0.98] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(44px, 9vw, 96px)', fontWeight: 500 }}
              initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: 0.2, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {headline}
            </motion.h2>
            {subline && (
              <motion.p
                className="xp-serif italic mt-5 text-[18px] sm:text-[21px] leading-snug"
                style={{ color: 'var(--xp-ink-2)' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.6 }}
              >
                {subline}
              </motion.p>
            )}
            {/* the cut lands on people: who this beat is about, in their place */}
            {scene && <SceneCard scene={scene} height="clamp(170px, 30vh, 300px)" className="mt-7 mx-auto w-[min(640px,88vw)]" delay={0.55} />}
          </div>
          <span className="absolute bottom-6 xp-mono text-[10px] tracking-[0.12em]" style={{ color: 'var(--xp-ink-4)' }}>
            ketuk untuk lewati
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Fuse — Control countdown burns around the whole table               */
/* ------------------------------------------------------------------ */
export function Fuse({ countdown, active }) {
  const [now, setNow] = useState(Date.now());
  const warned = useRef(new Set());
  useEffect(() => {
    if (!countdown || !active) return;
    warned.current = new Set();
    // warm the ten-second call so it lands on the beat
    voice.prime([PLATFORM_LINES.tenSeconds.text]);
    const iv = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(iv);
  }, [countdown, active]);
  const exp = countdown?.expiresAt ?? countdown?.expires_at;
  const expMs = typeof exp === 'number' ? exp : Date.parse(exp);
  const remainingMs = countdown ? Math.max(0, expMs - now) : NaN;
  const totalMs = (countdown?.total ?? 60) * 1000;
  const frac = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secs = Math.ceil(remainingMs / 1000);
  useEffect(() => {
    if (!active) return;
    for (const mark of [10, 5]) {
      if (secs === mark && !warned.current.has(mark)) {
        warned.current.add(mark);
        sfx.alarm();
        // ten seconds left is called out once, only if the fuse gets there
        // (platform line: tenSeconds, announcer P0); the fuse shows digits,
        // not these words, so the chip carries them
        if (mark === 10) {
          const { text, by, pri } = PLATFORM_LINES.tenSeconds;
          voice.say(text, { by, pri, delay: 180, caption: 'full' });
        }
      }
    }
  }, [secs, active]);
  const color = frac > 0.5 ? 'var(--xp-ink)' : frac > 0.25 ? 'var(--xp-caution)' : 'var(--xp-signal)';
  const show = active && countdown && Number.isFinite(remainingMs);
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="fuse" className="fixed inset-0 z-[300] pointer-events-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="timer" aria-label={`Sisa waktu keputusan ${secs} detik`}>
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" aria-hidden>
            <rect x="0" y="0" width="100%" height="100%" fill="none" stroke={color} strokeWidth="6" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - frac} style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.6s' }} />
          </svg>
          <motion.div
            data-vx-avoid // the speaker chip moves below the timer instead of covering it
            className="absolute left-1/2 top-[14px] flex items-center gap-2 rounded-full px-3 h-8 border"
            style={{ x: '-50%', background: 'rgba(13,13,12,0.92)', borderColor: color, color }}
            animate={frac <= 0.25 ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={{ duration: 1, repeat: frac <= 0.25 ? Infinity : 0 }}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 rounded-full animate-ping" style={{ background: color, opacity: 0.6 }} />
              <span className="relative h-2 w-2 rounded-full" style={{ background: color }} />
            </span>
            <span className="xp-mono text-[13px] font-semibold tabular-nums">
              {String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}
            </span>
            <span className="xp-mono text-[9.5px] tracking-[0.12em] uppercase opacity-70 hidden sm:inline">sebelum dunia memutuskan</span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Experience Layer — earned events, never toasts                      */
/* ------------------------------------------------------------------ */
const STAMP_SUB = {
  CRITICAL: 'Dunia bergeser drastis',
  COMEBACK: 'Kembali dari tepi',
  'FIRST BLOOD': 'Langkah pertama',
  RAMPAGE: 'Beruntun',
  SAVAGE: 'Jauh di atas rata-rata',
  FLAWLESS: 'Tanpa cela',
  GODLIKE: 'Di luar kurva',
};

/** The speaker of a support card: the scenario's advisor when it is them. */
const mentorOf = (event, advisor) => (advisor && advisor.name === event.who ? advisor : { name: event.who ?? 'Mentor' });

export function ExperienceLayer({ events = [], paused, advisor, onDone, onRendered, onShake }) {
  const event = paused ? null : events[0] ?? null;
  const rendered = useRef(new Set());
  const said = useRef({ ev: null, id: 0 });
  useEffect(() => {
    if (!event) return;
    if (!rendered.current.has(event.id ?? event.event_id)) {
      rendered.current.add(event.id ?? event.event_id);
      onRendered?.(event);
      if (event.kind === 'stamp') {
        sfx.stamp();
        onShake?.(event.tone === 'bad' ? 'hard' : 'soft');
      }
      if (event.kind === 'support' || event.kind === 'comparison') sfx.up();
    }
    // the mentor says the card once it has landed (voice plan: advisor good/bad
    // mentor P1 · idle P4, ambient only into silence). A reaction is asked for
    // a beat later, so the consequence it reacts to (the outcome headline,
    // whose card mounts after the screen's exit) is heard first; stamps and
    // the comparison stay text
    const evId = event.id ?? event.event_id;
    let sayT = 0;
    if (event.kind === 'support' && event.message && said.current.ev !== evId) {
      const pri = event.cue === 'idle' ? 4 : 1;
      sayT = setTimeout(() => {
        said.current = { ev: evId, id: voice.say(event.message, { by: 'mentor', who: mentorOf(event, advisor), pri, delay: 200 }) ?? 0 };
      }, pri === 1 ? 1000 : 0);
    }
    // a card whose line is being heard when it times out waits for the line to
    // end (it can start late, behind the outcome headline); a line still
    // waiting then is dropped with the card, never held for
    const ms = event.kind === 'stamp' ? 2300 : event.kind === 'support' ? Math.max(7500, voice.duration(event.message) * 1000 + 1900) : 5200;
    let t = setTimeout(function hold() {
      if (said.current.ev === evId && voice.snapshot().current?.id === said.current.id) t = setTimeout(hold, 400);
      else onDone?.(evId);
    }, ms);
    return () => {
      clearTimeout(t);
      clearTimeout(sayT);
      // the card leaves (closed, the next beat's cut, the debrief, the table
      // closing): its line goes with it, dropped if waiting, faded if heard
      if (said.current.ev === evId) voice.cancel(said.current.id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.id ?? event?.event_id]);

  return (
    <div className="fixed inset-0 z-[200] pointer-events-none" data-slot="experience-layer">
      <AnimatePresence>
        {event?.kind === 'stamp' && (
          <motion.div key={event.id} className="absolute inset-0 grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
            <motion.div
              className="absolute inset-0"
              style={{ background: `radial-gradient(60% 50% at 50% 50%, ${event.tone === 'bad' ? 'rgba(255,91,31,0.22)' : 'rgba(98,255,182,0.14)'}, transparent 70%)` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.6] }}
              transition={{ duration: 0.8 }}
            />
            <div className="relative text-center" style={{ transform: 'rotate(-4deg)' }}>
              <motion.div
                className="xp-display px-6 pt-3 pb-2 border-[5px] rounded-[10px]"
                style={{ fontSize: 'clamp(64px, 14vw, 168px)', color: toneColor[event.tone] ?? 'var(--xp-ink)', borderColor: 'currentColor', background: 'rgba(13,13,12,0.7)' }}
                initial={{ scale: 2.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 24, mass: 1.2 }}
              >
                {event.tier}
              </motion.div>
              <motion.div className="mt-4 xp-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
                {STAMP_SUB[event.tier] ?? 'Peristiwa'}
              </motion.div>
              {event.message && (
                <motion.p className="xp-serif mt-2 text-[19px]" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
                  {event.message}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}

        {event?.kind === 'support' && (
          <motion.aside
            key={event.id}
            className="absolute left-4 right-4 bottom-[96px] sm:left-6 sm:right-auto sm:max-w-[380px] pointer-events-auto"
            initial={{ opacity: 0, y: 20, rotate: -1 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 200, damping: 22 }}
            role="status"
          >
            <div className="xp-paper relative px-4 py-3.5">
              <div className="relative z-[1] flex gap-3">
                <MentorMark who={mentorOf(event, advisor)} cue={event.cue} />
                <div className="min-w-0">
                  <p className="xp-serif italic text-[16px] leading-snug">“{event.message}”</p>
                  <p className="mt-1.5 xp-mono text-[10px] tracking-[0.08em]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                    {event.who} · {event.role}
                  </p>
                </div>
                <button
                  type="button"
                  className="self-start -mr-1 -mt-1 p-1 rounded hover:bg-black/5"
                  onClick={() => {
                    // the player closes the card: their own skip, the line stops at once
                    if (said.current.ev === (event.id ?? event.event_id)) voice.cut(said.current.id);
                    onDone?.(event.id);
                  }}
                  aria-label="Tutup"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.aside>
        )}

        {event?.kind === 'comparison' && (
          <motion.aside
            key={event.id}
            className="absolute right-4 left-4 sm:left-auto bottom-[96px] lg:bottom-6 sm:max-w-[340px]"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            role="status"
          >
            <div className="rounded-[12px] border px-4 py-3" style={{ background: 'rgba(20,20,19,0.96)', borderColor: 'var(--xp-line-2)' }}>
              <div className="xp-kicker flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: 'var(--xp-info)' }} />
                Di antara operator lain
                {event.demo && <span style={{ color: 'var(--xp-ink-4)' }}>· demo</span>}
              </div>
              <p className="mt-1.5 text-[14px] leading-snug">{event.message}</p>
            </div>
          </motion.aside>
        )}

        {event && !['stamp', 'support', 'comparison'].includes(event.kind) && (
          <motion.aside key={event.id ?? event.event_id} className="absolute right-4 top-[148px] max-w-[340px] pointer-events-auto" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} role="status">
            <div className="rounded-[12px] border px-4 py-3" style={{ background: 'rgba(20,20,19,0.96)', borderColor: 'var(--xp-line-2)' }}>
              <div className="xp-kicker">{event.type ?? event.service ?? 'Peristiwa'}</div>
              <p className="mt-1 text-[14px]">{event.message}</p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The mentor in person: their face says how the call landed, their mouth moves with their line. */
function MentorMark({ who, cue }) {
  const mood = cue === 'good' ? 0.65 : cue === 'bad' ? -0.25 : 0.15;
  return (
    <span className="shrink-0 -ml-1 -mb-3.5 self-end" data-speaking-figure>
      <Figure who={who} mood={mood} size={70} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Briefing — the dossier before the cold open                         */
/* ------------------------------------------------------------------ */
export function Briefing({ scenario, onBegin, vitalsCount }) {
  const btn = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => btn.current?.focus(), 1200);
    return () => clearTimeout(t);
  }, []);
  // the voice-over opens the realm at the dossier (anchors: brief[], narrator
  // P2, chained; the track speaks a hook at the first); a tap or entering the
  // situation ends it. The read-aloud reads the dossier itself.
  const present = useIsPresent();
  useVoiceChain(
    (scenario.brief ?? []).map((text, i) => ({ text, by: 'narrator', pri: 2, delay: i ? 300 : 650 })),
    present
  );
  useReadAloud([`${scenario.title}.`, scenario.role && `Peranmu: ${scenario.role}.`, ...(scenario.brief ?? [])], present);
  return (
    <motion.div
      className="fixed inset-0 z-[160] overflow-y-auto"
      style={{ background: 'linear-gradient(180deg, rgba(13,13,12,0.86), rgba(13,13,12,0.97) 38%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      {/* auto margins, not align-items: a dossier taller than the screen scrolls from its top */}
      <div className="min-h-full flex flex-col items-center px-4 py-10">
        <motion.article
          className="w-full max-w-[640px] mt-auto sm:mb-auto"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 90, damping: 18, delay: 0.15 }}
        >
          <div className="flex items-center gap-2">
            <span className="xp-chip" style={{ color: 'var(--xp-ink)' }}>
              Dossier · {scenario.codename}
            </span>
            <span className="xp-kicker">{scenario.domainLabel}</span>
            {/* the dossier sits over the top bar: its voice controls come along */}
            <span className="ml-auto -my-1.5 inline-flex">
              <ReadButton className="xp-btn xp-btn-ghost xp-icon-btn" size="h-4 w-4" />
              <VoiceButton className="xp-btn xp-btn-ghost xp-icon-btn" size="h-4 w-4" />
            </span>
          </div>
          <h1 className="xp-display mt-5" style={{ fontSize: 'clamp(64px, 15vw, 132px)' }}>
            {scenario.title}
          </h1>
          <p className="xp-mono text-[11.5px] mt-3 tracking-[0.06em]" style={{ color: 'var(--xp-ink-3)' }}>
            Peranmu: {scenario.role}
          </p>
          {/* the situation as a picture before any sentence: you, in it, with them */}
          <SceneCard scene={resolveScene(scenario.scene, { role: scenario.role, advisor: scenario.advisor, stakeholders: scenario.stakeholders })} height="clamp(170px, 40vw, 240px)" className="mt-5" delay={0.3} />
          <div className="mt-6 space-y-3">
            {(scenario.brief ?? []).map((line, i) => (
              <motion.p key={i} className="xp-serif text-[19px] sm:text-[21px] leading-[1.45]" style={{ color: i === 0 ? 'var(--xp-ink)' : 'var(--xp-ink-2)' }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.35 }}>
                {line}
              </motion.p>
            ))}
          </div>
          {/* the people of this situation say hello: a face before any number */}
          {(scenario.stakeholders?.length > 0 || scenario.advisor) && (
            <motion.div className="mt-7" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
              <div className="xp-kicker">Orang-orang di situasi ini</div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
                {[...(scenario.stakeholders ?? []), ...(scenario.advisor ? [{ ...scenario.advisor, id: 'mentor', mentor: true }] : [])].map((p, i) => (
                  <motion.li
                    key={p.id ?? p.name}
                    className="w-[74px] flex flex-col items-center text-center"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.3 + i * 0.12, type: 'spring', stiffness: 260, damping: 18 }}
                  >
                    <Figure who={p} mood={p.mood ?? 0.2} size={64} wave={i % 2 === 0 || p.mentor} />
                    <span className="mt-1 text-[11.5px] font-semibold leading-tight">{p.name}</span>
                    <span className="xp-mono text-[9.5px] leading-tight mt-0.5" style={{ color: p.mentor ? 'var(--xp-stable)' : 'var(--xp-ink-3)' }}>
                      {p.mentor ? 'mentormu' : p.role}
                    </span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )}
          {scenario.tension && (
            <motion.div className="mt-7 flex items-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
              <span className="text-[13px] font-semibold">{scenario.tension[0]}</span>
              <span className="relative h-px flex-1 max-w-[160px]" style={{ background: 'var(--xp-line-3)' }}>
                <motion.span className="absolute -top-[3px] h-[7px] w-[7px] rounded-full" style={{ background: 'var(--xp-signal)' }} animate={{ left: ['10%', '85%', '10%'] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }} />
              </span>
              <span className="text-[13px] font-semibold">{scenario.tension[1]}</span>
            </motion.div>
          )}
          <motion.div className="mt-8 flex flex-wrap items-center gap-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9 }}>
            <button ref={btn} type="button" className="xp-btn xp-btn-solid h-[52px] px-7 text-[15px]" onClick={onBegin}>
              Masuk ke situasi <ArrowRight className="h-4 w-4" />
            </button>
            <span className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
              ±{scenario.minutes} menit · {vitalsCount} instrumen · tidak ada jawaban benar
            </span>
          </motion.div>
          {scenario.skills?.length > 0 && (
            <motion.div className="mt-8 pt-5 border-t" style={{ borderColor: 'var(--xp-line)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }}>
              <div className="xp-kicker">Yang diamati dari keputusanmu</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {scenario.skills.map((s) => (
                  <span key={s} className="xp-chip normal-case tracking-normal text-[11px]">
                    {s}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </motion.article>
      </div>
    </motion.div>
  );
}
