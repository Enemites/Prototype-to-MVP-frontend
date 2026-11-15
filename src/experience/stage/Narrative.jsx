import { useEffect, useMemo, useRef } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, CornerDownLeft } from 'lucide-react';
import { DIRECTION, formatDelta, deltaTone, toneColor, payloadOf } from '../model';
import { voice } from '../voice/engine';
import { roleOf } from '../voice/cast';
import { useReadAloud } from '../voice/useVoice';
import { Person as Figure } from '../people/Person';
import { reactionScene } from '../people/cast';
import { SceneCard } from './SceneCard';

// framing talk (P2 / P4: not a response, not on demand): a tap stops it from going on
const framing = (o) => {
  const pri = o.pri ?? roleOf(o.by).pri;
  return pri >= 2 && pri !== 3;
};

/**
 * Lines heard one after another ([{ text, by, pri, delay, who }]): each is
 * asked for in the previous one's onEnd, never queued all at once. Waits
 * until `on`; once begun, a tap means "I'm moving on": the chain asks for no
 * further line, and a framing line of ours still waiting is dropped (one being
 * heard finishes its sentence). `on` turning false (the card leaving) or the
 * component unmounting ends the chain; a line of ours still heard then ends
 * with its sentence (voice.cancel never cuts mid-sentence).
 * Runs once per distinct set of lines; a line that is not heard (no clip,
 * stale) passes to the next, voice.stop() (scene change, hidden tab) ends it.
 */
export function useVoiceChain(lines, on = true) {
  const list = lines.filter((l) => l?.text);
  const key = list.map((l) => l.text).join('\n');
  const st = useRef({ key: null, begun: false, done: false, on: false, id: 0, framing: false, t: 0, gone: 0 });
  useEffect(() => {
    const c = st.current;
    clearTimeout(c.gone); // still mounted (StrictMode re-run, or `on` changed)
    if (c.key !== key) Object.assign(c, { key, begun: false, done: false, id: 0, framing: false });
    const halt = () => {
      c.done = true;
      clearTimeout(c.t);
    };
    // a tap: still waiting, our framing line is dropped unheard (heard, the
    // engine has faded it already, so this is a no-op); a response is kept.
    // A tap on a voice control (the chip's skip) is not a touch on the world
    const tap = (e) => {
      if (e?.target?.closest?.('[data-vx-control]')) return;
      halt();
      if (c.framing && !voice.heard(c.id)) voice.cancel(c.id);
    };
    if (!on) {
      if (c.begun) {
        halt();
        voice.cancel(c.id); // still waiting: dropped; heard: ends with its sentence
      }
      return undefined;
    }
    c.on = true;
    const sayAt = (i) => {
      if (!c.on || c.done || c.key !== key || i >= list.length) return;
      const { text, ...opts } = list[i];
      const id = voice.say(text, {
        ...opts,
        onEnd: (info) => {
          // everything was stopped (scene change, hidden tab): so is the chain
          if (info?.reason === 'stop') return halt();
          // next tick: a tap that faded this line has ended the chain by then
          clearTimeout(c.t);
          c.t = setTimeout(() => sayAt(i + 1), 0);
          return undefined;
        },
      });
      // not taken (said < 20 s ago, level, voice off): no onEnd will come, so
      // the next line is asked for now (voice off declines them all the same)
      if (id) Object.assign(c, { id, framing: framing(opts) });
      else sayAt(i + 1);
    };
    if (!c.begun && !c.done) {
      c.begun = true;
      sayAt(0);
    }
    window.addEventListener('pointerdown', tap, true);
    return () => {
      window.removeEventListener('pointerdown', tap, true);
      c.on = false;
      clearTimeout(c.t);
      // unmounted for real (no re-run within the tick): our line goes with it
      c.gone = setTimeout(() => {
        if (!c.on) voice.cancel(c.id);
      }, 0);
    };
    // the lines are read when they are said; `key` names them
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, on]);
}

/** Words arrive like a dispatch on a wire: fast, never blocking. */
function Wire({ text = '', delay = 0, className = '', style }) {
  const words = String(text).split(/(\s+)/);
  const per = Math.min(0.018, 1.1 / Math.max(1, words.length));
  return (
    <p className={className} style={style}>
      {words.map((w, i) =>
        /\s+/.test(w) ? (
          w
        ) : (
          <motion.span key={i} initial={{ opacity: 0, filter: 'blur(3px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ delay: delay + i * per, duration: 0.35 }}>
            {w}
          </motion.span>
        )
      )}
    </p>
  );
}

export function Dispatch({ screen, beat, direction, clock, narrative = [], whispers = [], voiced = false }) {
  // the beat's question is an anchor once its screen is in front of the player
  // (beats.*.title, P2): silent unless the track gives it a line (a character
  // asking it). The read-aloud reads the question and the situation.
  useVoiceChain([{ text: screen?.title, by: 'narrator', pri: 2, delay: 420 }], voiced);
  useReadAloud(
    [
      screen?.title,
      screen?.dispatch,
      ...narrative.flatMap((m) => {
        const p = payloadOf(m);
        return (m.module_type ?? m.type) === 'implication' ? [p.title, p.explanation] : [p.content ?? p.text];
      }),
    ],
    voiced
  );
  if (!screen) return null;
  return (
    <header className="max-w-[720px]" aria-live="polite">
      <div className="flex items-center gap-2 flex-wrap">
        {direction && (
          <span className="xp-chip" style={{ color: 'var(--xp-ink)', borderColor: 'var(--xp-line-3)' }}>
            {DIRECTION[direction]?.label ?? direction}
          </span>
        )}
        {clock && <span className="xp-kicker">{clock}</span>}
        {beat?.headline && !clock?.toLowerCase().includes(beat.headline.replace(/\.$/, '').toLowerCase()) && (
          <span className="xp-kicker hidden sm:inline" style={{ color: 'var(--xp-ink-4)' }}>
            · {beat.headline}
          </span>
        )}
      </div>
      {screen.title && (
        <motion.h1
          key={screen.screen_id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="xp-serif mt-3 text-[28px] sm:text-[34px] leading-[1.08] tracking-[-0.01em]"
          style={{ fontWeight: 500 }}
        >
          {screen.title}
        </motion.h1>
      )}
      {screen.dispatch && (
        <Wire key={`d-${screen.screen_id}`} text={screen.dispatch} delay={0.15} className="xp-serif mt-3 text-[17px] leading-[1.6]" style={{ color: 'var(--xp-ink-2)' }} />
      )}
      {narrative.map((m, i) => {
        const p = payloadOf(m);
        if ((m.module_type ?? m.type) === 'implication')
          return (
            <div key={i} className="mt-4 pl-4 border-l" style={{ borderColor: 'var(--xp-line-3)' }}>
              <div className="xp-serif text-[18px]">{p.title}</div>
              <p className="xp-serif text-[15.5px] mt-1" style={{ color: 'var(--xp-ink-2)' }}>
                {p.explanation}
              </p>
            </div>
          );
        return <Wire key={i} text={p.content ?? p.text} delay={0.3} className="xp-serif mt-3 text-[17px] leading-[1.6] whitespace-pre-wrap" style={{ color: 'var(--xp-ink-2)' }} />;
      })}
      {whispers.map((m, i) => (
        <Whisper key={i} text={payloadOf(m).hint} />
      ))}
    </header>
  );
}

export function Whisper({ text, onPaper = false }) {
  if (!text) return null;
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
      role="note"
    >
      <div className="flex gap-2 pt-3">
        <span className="xp-mono text-[10px] mt-[3px] shrink-0" style={{ color: onPaper ? 'var(--xp-signal)' : 'var(--xp-caution)' }}>
          ◆
        </span>
        <p className="xp-serif italic text-[14.5px] leading-snug" style={{ color: onPaper ? 'var(--xp-paper-ink-2)' : 'var(--xp-ink-2)' }}>
          {text}
        </p>
      </div>
    </motion.div>
  );
}

/* Implication: the ripple of a decision, told as cause → effect. */
export function Outcome({ outcome, vitals, people = [], onContinue, busy, ending, setting, role }) {
  const btn = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => btn.current?.focus({ preventScroll: true }), 900);
    return () => clearTimeout(t);
  }, []);
  // the consequence lands: the voice-over answers the commit at its headline
  // (anchor, narrator P1; the track's line), the why is a second anchor (P2,
  // silent unless the track speaks there). On a timeout the why on screen
  // starts with a runtime sentence, so the pack's own why is the anchor.
  // The read-aloud reads the headline and the why (minus what was said).
  const present = useIsPresent();
  useReadAloud([outcome?.headline, outcome?.why], present);
  useVoiceChain(
    [
      { text: outcome?.headline, by: 'narrator', pri: 1, delay: 260 },
      { text: outcome?.timedOut ? outcome.whyBase : outcome?.why, by: 'narrator', pri: 2, delay: 300 },
    ],
    present
  );
  // the one it landed on hardest, big, in this beat's place (people as they
  // were at the commit: the scene is built once, the reaction plays once)
  const scene = useMemo(
    () => (outcome ? reactionScene({ setting, people, deltas: outcome.moodDeltas ?? {}, role }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [outcome]
  );
  if (!outcome) return null;
  const chain = outcome.chain ?? [];
  const changes = vitals.filter((v) => outcome.deltas?.[v.id] != null);
  const moods = people.filter((p) => outcome.moodDeltas?.[p.id] != null);
  const base = 0.25;
  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
      className="relative"
      aria-live="assertive"
    >
      <div className="xp-kicker flex items-center gap-2">
        <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: toneColor[outcome.tone] ?? 'var(--xp-ink-2)' }} />
        Akibat {outcome.choice ? `· ${outcome.choice}` : ''}
      </div>
      <h2 className="xp-serif mt-2 text-[26px] sm:text-[30px] leading-[1.12]" style={{ fontWeight: 500 }}>
        {outcome.headline ?? 'Keputusan diterapkan.'}
      </h2>
      {scene && (
        <SceneCard
          scene={scene}
          height="clamp(180px, 40vw, 250px)"
          className="mt-4"
          delay={0.12}
          caption={`${scene.focus.name} ${scene.delta > 0 ? '▲' : '▼'}`}
        />
      )}

      {chain.length > 0 && (
        <ol className="mt-5 flex flex-wrap items-center gap-y-2" aria-label="Rantai sebab-akibat">
          {chain.map((c, i) => (
            <motion.li
              key={i}
              className="flex items-center"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: base + i * 0.28 }}
            >
              {i > 0 && (
                <motion.span
                  className="mx-2 block h-px w-6 origin-left"
                  style={{ background: 'var(--xp-line-3)' }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: base + i * 0.28 - 0.12, duration: 0.2 }}
                />
              )}
              <span
                className="rounded-full px-3 py-1 text-[12.5px] border"
                style={{
                  borderColor: i === 0 ? 'var(--xp-ink)' : 'var(--xp-line-2)',
                  background: i === 0 ? 'var(--xp-ink)' : 'transparent',
                  color: i === 0 ? 'var(--xp-bg)' : 'var(--xp-ink-2)',
                  fontWeight: i === 0 ? 600 : 400,
                }}
              >
                {c}
              </span>
            </motion.li>
          ))}
        </ol>
      )}

      {(changes.length > 0 || moods.length > 0) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {changes.map((v, i) => {
            const d = outcome.deltas[v.id];
            const tone = deltaTone(v, d);
            return (
              <motion.span
                key={v.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: base + chain.length * 0.28 + i * 0.07 }}
                className="xp-mono text-[11.5px] rounded-md px-2 py-1 border"
                style={{ borderColor: 'var(--xp-line-2)' }}
              >
                <span style={{ color: 'var(--xp-ink-3)' }}>{v.label}</span>{' '}
                <span style={{ color: toneColor[tone] }}>
                  {d > 0 ? '▲' : '▼'} {formatDelta(v, d)}
                </span>
              </motion.span>
            );
          })}
          {/* the people it landed on react: a nod or a shake of the head, in person */}
          {moods.map((p, i) => {
            const d = outcome.moodDeltas[p.id];
            return (
              <motion.span
                key={p.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: base + chain.length * 0.28 + (changes.length + i) * 0.07 }}
                className="inline-flex items-center gap-2 rounded-full pl-1 pr-3 py-1 border"
                style={{ borderColor: 'var(--xp-line)' }}
              >
                <Figure who={p} mood={p.mood ?? d} react={d > 0 ? 'nod' : 'shake'} size={34} round />
                <span className="xp-mono text-[11.5px] leading-tight">
                  <span style={{ color: 'var(--xp-ink-2)' }}>{p.name}</span>{' '}
                  <span style={{ color: d > 0 ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>{d > 0 ? '▲ lebih puas' : '▼ kurang puas'}</span>
                </span>
              </motion.span>
            );
          })}
        </div>
      )}

      {outcome.why && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: base + chain.length * 0.28 + 0.4 }}
          className="xp-serif italic mt-5 text-[16px] leading-relaxed max-w-[640px]"
          style={{ color: 'var(--xp-ink-2)' }}
        >
          {outcome.why}
        </motion.p>
      )}

      {onContinue && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-7 flex items-center gap-4">
          <button ref={btn} className="xp-btn xp-btn-solid h-12 px-6 text-[14px]" onClick={onContinue} disabled={busy}>
            {ending ? 'Lihat akhir realm' : 'Lanjut'} <ArrowRight className="h-4 w-4" />
          </button>
          <span className="hidden sm:flex items-center gap-1.5 xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
            <span className="xp-kbd">
              <CornerDownLeft className="h-2.5 w-2.5" />
            </span>
            atau spasi
          </span>
        </motion.div>
      )}
    </motion.section>
  );
}
