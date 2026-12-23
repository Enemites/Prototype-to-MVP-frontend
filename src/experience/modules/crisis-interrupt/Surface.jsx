// PLATFORM · Crisis Interrupt — "Sirene".
//
// mission in progress → interrupt injected → limited responses under a clock
// → lock one → immediate effect on the arena → reaction recorded as context:
//   calm      the rail marches, the token moves toward the next station
//   interrupt the token stops, a hazard drops on the rail, the room turns red,
//             the dock rises over the arena with a draining timer; hesitation
//             escalates the urgency and bleeds the vitals
//   look      hover / focus / tap a card (or 1–N) → the arena ghosts it: meters,
//             coins at stake, the hazard's fate, a deferred marker down the rail
//   commit    hold (or the window closes → the content's default response)
//   done      stamp, the arena applies it, the reaction ticket carries the
//             deferred effect forward to later modules
// Content never draws: it names the mission, the event, the responses and
// gives their cost, immediate and deferred effect.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { HoldToCommit } from '../../decisions/HoldToCommit';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import { prefs } from '../../sim/store';
import { normalize, payloadOf, pressureAt, valuesWith, actionData, levelLabel } from './model';
import { Scene } from './Scene';
import { Dock, Ticket, Choices } from './Dock';
import { useVoiceRun } from '../../voice/useVoiceRun';
import '../modules.css';
import './crisis-interrupt.css';

// vibrate only after the user has touched the page (browsers block it before)
const buzz = (p) => {
  if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  haptic(p);
};

const useMedia = (q) => {
  const get = () => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const f = () => setOn(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, [q]);
  return on;
};

export default function CrisisInterruptSurface({ pack, mode = 'lab', vitals: vitalsProp, onComplete, onChange, onPreview }) {
  const m = useMemo(() => normalize(pack, vitalsProp), [pack, vitalsProp]);
  const reduce = useReducedMotion();
  const lab = mode === 'lab';
  const canHover = useMedia('(pointer: fine)');
  const wide = useMedia('(min-width: 640px)');
  const compact = !wide;
  const compactRef = useRef(compact);
  compactRef.current = compact;

  const [phase, setPhase] = useState(lab && m.injectAfter > 0 ? 'calm' : 'interrupt');
  const [elapsed, setElapsed] = useState(0);
  const [pick, setPick] = useState(null);
  const [look, setLook] = useState(null);
  const [changes, setChanges] = useState(0);
  const [considered, setConsidered] = useState([]);
  const [result, setResult] = useState(null);
  const [shakeId, setShakeId] = useState(null);
  const [say, setSay] = useState('');
  const dockRef = useRef(null);
  const t0 = useRef(0);
  const live = useRef({});
  live.current = { pick, changes, considered, phase };
  const done = useRef(onComplete);
  done.current = onComplete;
  const talk = useVoiceRun();
  const heading = payloadOf(pack)?.interrupt_event?.title; // the voiced line: the pack's own text
  const landAt = useRef(0);
  const hold = useRef(null); // ms the clock waits for the spoken title (decided once)
  const talking = useRef(false); // the title is still being heard
  const titleId = useRef(null); // the interrupt title's line, withdrawn once answered

  const opt = useCallback((id) => m.options.find((o) => o.id === id) ?? null, [m]);
  const pressure = useMemo(() => pressureAt(m, phase === 'done' ? result?.elapsed ?? elapsed : elapsed), [m, elapsed, phase, result]);
  const preview = phase === 'interrupt' ? opt(look) && !opt(look).disabled ? opt(look) : opt(pick) : null;

  // voice: crisis lines must start at once — warm the title and the cues
  useEffect(() => {
    voice.prime([heading, ...m.escalations.map((e) => e.cue)].filter(Boolean));
  }, [m, heading]);

  /* ── 1 · mission in progress, then 2 · the interrupt lands ─────────── */
  const inject = useCallback(() => {
    if (live.current.phase !== 'calm') return;
    setPhase('interrupt');
    sfx.alarm?.();
    buzz([20, 40, 20]);
    setSay(`Interupsi: ${m.event.title}. ${m.seconds} detik untuk merespons.`);
    setTimeout(() => dockRef.current?.focus?.({ preventScroll: true }), reduce ? 50 : 420);
  }, [m, reduce]);
  useEffect(() => {
    if (phase !== 'calm') return undefined;
    const to = setTimeout(inject, m.injectAfter * 1000);
    return () => clearTimeout(to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── 4 · lock the response ─────────────────────────────────────────── */
  const commit = useCallback(
    (id, timedOut = false) => {
      if (live.current.phase !== 'interrupt') return;
      live.current.phase = 'done';
      const el = Math.min(m.seconds, Math.max(0, (performance.now() - t0.current) / 1000));
      const o = id ? opt(id) : null;
      const chosen = o && !o.disabled ? o : null;
      const pr = pressureAt(m, el);
      const { changes: ch, considered: cons } = live.current;
      setResult({ opt: chosen, elapsed: el, timedOut, bleed: pr.bleed, level: pr.level, escalations: pr.passed.length, changes: ch });
      setElapsed(el);
      setPhase('done');
      setLook(null);
      if (timedOut) sfx.down?.();
      setTimeout(() => sfx.stamp?.(), 140);
      buzz([14, 50, 24]);
      setSay(`${timedOut ? 'Waktu habis. ' : ''}Reaksi terkunci: ${chosen?.label ?? 'tidak ada respons'}. ${chosen?.outcome?.text ?? ''}`);
      // voice: the radio answers the commit (P1), then the deferred effect lands (P2)
      talk.say(
        [
          [chosen?.outcome?.text, { by: 'radio', pri: 1, delay: 280 }],
          [chosen?.deferred?.text, { by: 'radio', pri: 2, delay: 320 }],
        ],
        { replace: true },
      );
      // the interrupt's title has done its job once the player answers: it gives way
      voice.cancel(titleId.current);
      const out = {
        module_type: 'crisis_interrupt',
        feature_type: 'experimental_candidate',
        action_data: actionData(m, chosen, { elapsed: el, timedOut, changes: ch, considered: cons }),
        captured_at: new Date().toISOString(),
      };
      setTimeout(() => done.current?.(out), reduce ? 300 : lab ? 1300 : 1800);
    },
    [m, opt, reduce, talk, lab],
  );

  /* ── 3 · the clock: drains, escalates, closes ─────────────────────── */
  // voice: the interrupt is heard as it lands (announcer, P0); the clock only
  // starts once the title has been said (+300 ms) — on mute nothing waits
  useEffect(() => {
    if (phase !== 'interrupt' || hold.current != null) return;
    landAt.current = performance.now();
    hold.current = 0;
    if (!heading) return;
    const delay = 180;
    const id = voice.say(heading, {
      by: 'announcer',
      pri: 0,
      delay,
      // heard, or cut short (skipped, stopped, never played): the clock starts 300 ms later
      onEnd: () => {
        talking.current = false;
        if (hold.current > 0 && live.current.phase === 'interrupt') t0.current = Math.min(t0.current, performance.now() + 300);
      },
    });
    titleId.current = id;
    const d = voice.duration(heading);
    if (id != null && voice.level !== 'off' && d > 0) {
      hold.current = delay + (d / (voice.rate || 1)) * 1000 + 300;
      talking.current = true;
    }
  }, [phase, heading]);
  useEffect(() => {
    if (phase !== 'interrupt') return undefined;
    t0.current = Math.max(performance.now(), landAt.current + (hold.current ?? 0));
    if (prefs.noTimer) return undefined; // "tanpa batas waktu" holds in a crisis too
    const iv = setInterval(() => {
      const now = performance.now();
      // voice: the title started late (a line faded first, the clip loaded slowly):
      // the clock keeps waiting for its end, 2 s past the plan at most
      if (talking.current && now + 300 > t0.current) t0.current = Math.max(t0.current, Math.min(now + 300, landAt.current + hold.current + 2000));
      const e = Math.max(0, (now - t0.current) / 1000);
      setElapsed(Math.min(e, m.seconds));
      if (e >= m.seconds) {
        clearInterval(iv);
        commit(live.current.pick ?? m.defaultId, true);
      }
    }, 100);
    return () => clearInterval(iv);
  }, [phase, m, commit]);
  const passedN = pressure.passed.length;
  useEffect(() => {
    if (!passedN || phase !== 'interrupt') return;
    sfx.alarm?.();
    buzz([30, 60, 30]);
    setSay(`Urgensi naik: ${levelLabel(pressure.level)}. ${pressure.cue}`);
    // voice: the escalation cue (announcer, P0) — not when 3 s or less are left
    if (pressure.cue && m.seconds - elapsed > 3) voice.say(pressure.cue, { by: 'announcer', pri: 0, delay: 180 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passedN]);
  const left = Math.max(0, m.seconds - elapsed);
  const lowWarned = useRef(false);
  useEffect(() => {
    if (phase === 'interrupt' && left <= 5 && !lowWarned.current) {
      lowWarned.current = true;
      setSay('Lima detik lagi.');
      sfx.tick?.();
    }
  }, [left, phase]);

  /* ── choosing ─────────────────────────────────────────────────────── */
  const choose = useCallback(
    (id) => {
      if (live.current.phase !== 'interrupt') return;
      const o = opt(id);
      if (!o) return;
      if (o.disabled) {
        sfx.down?.();
        haptic([8, 30, 8]);
        setShakeId(null);
        requestAnimationFrame(() => setShakeId(id));
        setSay(`${o.label} terkunci: ${o.disabled}`);
        return;
      }
      const prev = live.current.pick;
      if (prev === id && lab) return;
      if (prev === id) {
        setPick(null);
        sfx.drop?.();
        setSay(`${o.label} dilepas.`);
        return;
      }
      if (prev) setChanges((c) => c + 1);
      setPick(id);
      setConsidered((c) => (c.includes(id) ? c : [...c, id]));
      sfx.lift?.();
      setSay(`${o.label} dipilih. ${o.hint ?? ''} Kunci.`);
    },
    [opt, lab],
  );
  useEffect(() => {
    const down = (e) => {
      if (live.current.phase !== 'interrupt' || /^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName)) return;
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= m.options.length) {
        e.preventDefault();
        choose(m.options[n - 1].id);
      } else if (e.key === 'Escape' && live.current.pick) {
        setPick(null);
        setLook(null);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [m, choose]);

  /* ── arena hooks: what is chosen / looked at, before any commit ───── */
  useEffect(() => {
    if (!onChange || phase !== 'interrupt') return;
    onChange(pick ? actionData(m, opt(pick), { elapsed, changes, considered }) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);
  useEffect(() => {
    if (!onPreview) return;
    onPreview(preview ? actionData(m, preview, { elapsed, changes, considered }) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview?.id]);

  /* ── the arena's numbers ───────────────────────────────────────────── */
  const bleed = phase === 'done' ? result?.bleed ?? {} : pressure.bleed;
  const valuesNow = useMemo(() => valuesWith(m, bleed, null), [m, bleed]);
  const valuesLook = useMemo(() => (preview ? valuesWith(m, bleed, preview) : null), [m, bleed, preview]);
  const valuesFinal = useMemo(() => (result ? valuesWith(m, result.bleed, result.opt) : null), [m, result]);

  const pickOpt = opt(pick);
  const dock = (inline) => (
    <Dock m={m} left={left} pressure={pressure} pick={pick} preview={preview} onPick={choose} onLook={setLook} shakeId={shakeId} canHover={canHover} compact={compact} reduce={reduce} dockRef={dockRef}>
      {inline && (
        <div className="mt-3">
          <HoldToCommit ready={!!pick} label={pickOpt ? `Pilih ${pickOpt.label}` : 'Pilih respons'} hint="Pilih satu respons" onCommit={() => commit(live.current.pick)} global={false} />
        </div>
      )}
    </Dock>
  );
  const sr = (
    <span className="sr-only" aria-live="assertive">
      {say}
    </span>
  );

  // arena / dock: the overlay alone, over whatever field the arena shows
  if (!lab) {
    return (
      <div className="relative w-full">
        <AnimatePresence mode="wait">{phase !== 'done' ? <div key="d">{dock(true)}</div> : <Ticket key="t" m={m} result={result} reduce={reduce} />}</AnimatePresence>
        {sr}
      </div>
    );
  }

  return (
    <ModuleStage
      title={phase === 'calm' ? m.mission.objective : m.title}
      prompt={phase === 'calm' ? null : m.event.body}
      footer={phase === 'interrupt' ? <CommitBar ready={!!pick} hint="Pilih satu" label={pickOpt?.label} onCommit={() => commit(live.current.pick)} /> : null}
    >
      <Scene
        m={m}
        phase={phase}
        look={preview}
        chosen={result?.opt}
        valuesNow={valuesNow}
        valuesLook={valuesLook}
        valuesFinal={valuesFinal}
        pressure={pressure}
        compact={compact}
        reduce={reduce}
        calmFor={m.injectAfter}
        plain
      />
      {phase === 'interrupt' && <Choices m={m} left={left} pressure={pressure} pick={pick} onPick={choose} onLook={setLook} canHover={canHover} reduce={reduce} dockRef={dockRef} />}
      {sr}
    </ModuleStage>
  );
}
