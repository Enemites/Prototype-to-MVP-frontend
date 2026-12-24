// PLATFORM · Pulse Lock — "Konsol Denyut".
//
// lanes → observe → lock (one or all) → sync score → hold to keep the result:
//   observe  every lane is a brass groove; a glowing bead swings at the lane's own tempo,
//            a lit window marks where it should be caught (it lights up when the bead is in)
//   lock     press the lane's pad (or 1–9) → the bead is clamped where it was, judged
//            against the window centre: Tepat / Bersih / Nyaris / Meleset, early or late
//   all      "Kunci semua" (L) freezes every open lane at once — watch the sync meter
//   rules    couplings (locking A changes B's tempo / window) and conflicts (A and B may
//            not be locked within N beats) come from content and are shown before they bite
//   fuse     the mission window starts at the first lock; lanes still open when it runs out
//            are missed
//   end      the last lock is the decision: every lane shows how it landed, then it is sent
// Time only moves while the player holds it forward, so no quick fingers are needed.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AlertTriangle, ChevronsRight, Lock } from 'lucide-react';
import { ModuleStage } from '../kit/Frame';
import { glyph } from '../kit/glyphs';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import {
  ASSIST,
  STEP_BEATS,
  QUALITY,
  TIMING,
  FAILURE_TEXT,
  normalize,
  freshSim,
  widthOf,
  posAt,
  dirAt,
  centreAt,
  judgeLane,
  projected,
  summarize,
  actionData,
} from './model';
import './pulse-lock.css';

const TONE = { good: 'var(--xp-stable)', warn: 'var(--xp-caution)', bad: 'var(--xp-signal)', off: 'var(--xp-ink-4)' };
const RANK = { perfect: 0, clean: 1, near: 2, miss: 3 };

function computeLiveConflicts(m, s) {
  const activeRules = [];
  const lanePartners = new Map();
  let maxPenalty = 0;
  for (const c of m.conflicts) {
    const [ida, idb] = c.lanes;
    const ia = m.lanes.findIndex((l) => l.id === ida);
    const ib = m.lanes.findIndex((l) => l.id === idb);
    const La = s.lanes[ia];
    const Lb = s.lanes[ib];
    if (!La || !Lb) continue;
    const bothOpen = !La.locked && !Lb.locked;
    const aCool = La.locked && !La.missed && !Lb.locked && c.gap - (s.t - La.beat) > 0;
    const bCool = Lb.locked && !Lb.missed && !La.locked && c.gap - (s.t - Lb.beat) > 0;
    if (bothOpen || aCool || bCool) {
      activeRules.push({ ...c, reason: bothOpen ? 'both' : 'cool' });
      maxPenalty = Math.max(maxPenalty, c.penalty ?? 0);
      const labelA = m.lanes[ia]?.label ?? ida;
      const labelB = m.lanes[ib]?.label ?? idb;
      if (!La.locked) lanePartners.set(ida, [...(lanePartners.get(ida) ?? []), labelB]);
      if (!Lb.locked) lanePartners.set(idb, [...(lanePartners.get(idb) ?? []), labelA]);
    }
  }
  return { activeRules, lanePartners, maxPenalty };
}

export default function PulseLockSurface({ pack, onComplete, onReplay, onChange }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const reduce = useReducedMotion();
  const [assist, setAssist] = useState('step');
  const [attempt, setAttempt] = useState(1);
  const [results, setResults] = useState({});
  const [fuseOn, setFuseOn] = useState(false);
  const [summary, setSummary] = useState(null);
  const [fx, setFx] = useState({});
  const [lockAllUsed, setLockAllUsed] = useState(false);
  const [coolKey, setCoolKey] = useState('');
  const [lockAllShake, setLockAllShake] = useState(0);
  const [landed, setLanded] = useState(false);
  const [say, setSay] = useState('');

  const sim = useRef(null);
  if (!sim.current) sim.current = freshSim(m);
  const assistRef = useRef(assist);
  assistRef.current = assist;
  const landedRef = useRef(landed);
  landedRef.current = landed;
  const coolKeyRef = useRef('');
  const dom = useRef({ track: [], bead: [], win: [], pad: [] });
  const meterRef = useRef(null);
  const meterNumRef = useRef(null);
  const fuseRef = useRef(null);
  const fuseNumRef = useRef(null);
  const lampRef = useRef(null);
  const frame = useRef(0);
  const told = useRef(0); // id of the verdict line this run asked for (0: none)

  const consoleRef = useRef(null);
  const narrow = () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 639px)').matches;
  // on phones keep the top instrument strip pinned at the start of the viewport when play begins
  const showConsole = () => narrow() && consoleRef.current?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });

  const bpsNow = () => m.bps * (ASSIST[assistRef.current]?.tempo || 1);
  const ref = (kind, i) => (el) => (dom.current[kind][i] = el);
  const laneIndex = (id) => m.lanes.findIndex((l) => l.id === id);

  /* ── the clock ─────────────────────────────────────────────────── */
  const advance = (s, db) => {
    s.t += db;
    for (const L of s.lanes) if (!L.locked) L.phase += db * L.rate;
  };

  const paint = (s) => {
    const a = assistRef.current;
    const D = dom.current;
    m.lanes.forEach((lane, i) => {
      const L = s.lanes[i];
      const w = L.locked ? L.w : widthOf(m, s, i, a);
      const x = L.locked ? L.x : posAt(L.phase);
      const c = L.locked ? L.c : centreAt(lane, s.t, w);
      const bead = D.bead[i];
      const win = D.win[i];
      const track = D.track[i];
      if (bead) {
        bead.style.left = `${x * 100}%`;
        if (!L.locked) bead.dataset.dir = String(dirAt(L.phase));
      }
      if (win) {
        win.style.left = `${(c - w / 2) * 100}%`;
        win.style.width = `${w * 100}%`;
      }
      const inside = Math.abs(x - c) <= w / 2;
      if (!L.locked) {
        const v = inside ? 'true' : 'false';
        if (track && track.dataset.in !== v) track.dataset.in = v;
        const pad = D.pad[i];
        if (pad && pad.dataset.in !== v) pad.dataset.in = v;
      }
      if (!L.locked && a === 'step' && inside !== L.prevIn) setSay(`${lane.label} ${inside ? 'masuk' : 'keluar dari'} jendela.`);
      L.prevIn = inside;
    });
    // conflict partners cool down after one side is locked
    if (m.conflicts.length) {
      const cool = {};
      const liveBits = [];
      m.conflicts.forEach((c, ci) => {
        const [ia, ib] = c.lanes.map(laneIndex);
        let cooling = false;
        [
          [ia, ib],
          [ib, ia],
        ].forEach(([lk, open]) => {
          const A = s.lanes[lk];
          const left = A.locked && !A.missed && !s.lanes[open].locked ? c.gap - (s.t - A.beat) : 0;
          if (left > 0) {
            cool[open] = Math.max(cool[open] ?? 0, Math.min(1, left / c.gap));
            cooling = true;
          }
        });
        if (cooling) liveBits.push(ci);
      });
      const nextKey = liveBits.join(',');
      if (nextKey !== coolKeyRef.current) {
        coolKeyRef.current = nextKey;
        setCoolKey(nextKey);
      }
      D.pad.forEach((pad, i) => {
        if (!pad) return;
        const on = cool[i] ? 'true' : 'false';
        if (pad.dataset.cool !== on) pad.dataset.cool = on;
        if (cool[i]) pad.style.setProperty('--cool', String(cool[i]));
      });
    }
    // live sync meter: the score if every open lane were locked right now
    frame.current += 1;
    if (meterRef.current && (frame.current % 3 === 0 || a === 'step')) {
      const p = projected(m, s, a);
      meterRef.current.style.width = `${p}%`;
      meterRef.current.dataset.tone = p >= m.clean ? 'good' : p >= 55 ? 'warn' : 'bad';
      if (meterNumRef.current) meterNumRef.current.textContent = String(p);
    }
    // the mission fuse
    const rem = s.t0 == null ? m.missionBeats : Math.max(0, m.missionBeats - (s.t - s.t0));
    if (fuseRef.current) fuseRef.current.style.width = `${(rem / m.missionBeats) * 100}%`;
    if (fuseNumRef.current) fuseNumRef.current.textContent = String(Math.ceil(rem));
    // the metronome lamp
    const b = Math.floor(s.t);
    if (b !== s.beat) {
      s.beat = b;
      lampRef.current?.animate?.(
        [
          { background: '#ffc24b', boxShadow: '0 0 14px 2px rgba(255,194,75,0.8)' },
          { background: '#3a2f27', boxShadow: '0 0 0 0 rgba(255,194,75,0)' },
        ],
        { duration: 280, easing: 'ease-out' }
      );
      if (s.t0 != null && !s.done) sfx.tick();
    }
  };

  /* ── the verdict ───────────────────────────────────────────────── */
  const resolve = () => {
    const s = sim.current;
    s.done = true;
    const sum = summarize(m, s);
    setSummary(sum);
    setTimeout(() => (sum.tone === 'good' ? sfx.spark() : sum.tone === 'warn' ? sfx.drop() : sfx.down()), 200);
    setSay(`${sum.label}. Skor sinkron ${sum.score}.${sum.failure ? ` ${FAILURE_TEXT[sum.failure]}` : ''}`);
    // the verdict card lands with the one consequence line it shows (voice plan:
    // outcomes.*.text, narrator, P1); score, label and failure reason stay text.
    // A new attempt takes the card away, and its line with it (reset below)
    if (typeof sum.outcome?.text === 'string') {
      told.current = voice.say(sum.outcome.text, { by: 'narrator', pri: 1, delay: 320 }) ?? 0;
    }
    onChange?.(actionData(m, s, sum, { attempts: attempt, assist: assistRef.current, lockAllUsed: lockAllUsed || s.lockAll }));
  };

  const expire = () => {
    const s = sim.current;
    if (s.done) return;
    const a = assistRef.current;
    m.lanes.forEach((lane, i) => {
      const L = s.lanes[i];
      if (L.locked) return;
      const w = widthOf(m, s, i, a);
      Object.assign(L, { locked: true, missed: true, x: posAt(L.phase), c: centreAt(lane, s.t, w), w });
      s.results[lane.id] = { missed: true, quality: 'missed', score: 0 };
    });
    setResults({ ...s.results });
    sfx.alarm();
    haptic([20, 40, 20]);
    resolve();
  };

  /* ── locking ───────────────────────────────────────────────────── */
  const lockLanes = (idxs, how) => {
    const s = sim.current;
    if (s.done || landedRef.current) return;
    const a = assistRef.current;
    const extra = a === 'step' ? 0 : Math.max(0, (performance.now() - s.last) / 1000) * bpsNow();
    const fresh = [];
    for (const i of idxs) {
      const L = s.lanes[i];
      if (!L || L.locked) continue;
      const r = judgeLane(m, s, i, a, extra);
      Object.assign(L, { locked: true, x: r.x, c: r.c, w: r.w, beat: r.beat });
      s.results[m.lanes[i].id] = r;
      s.order.push(m.lanes[i].id);
      fresh.push(i);
    }
    if (!fresh.length) return;
    if (how === 'all') s.lockAll = true;
    if (s.t0 == null) {
      s.t0 = s.t;
      setFuseOn(true);
      showConsole();
    }
    // couplings: locking one stream changes another one's tempo or window
    const notes = {};
    for (const i of fresh)
      for (const c of m.couplings) {
        if (c.when !== m.lanes[i].id) continue;
        const L2 = s.lanes[laneIndex(c.lane)];
        if (L2.locked) continue;
        if (c.tempo) L2.rate *= c.tempo;
        if (c.window) L2.wf *= c.window;
        notes[c.lane] = { from: m.lanes[i].label, tempo: c.tempo, window: c.window, note: c.note };
      }
    // conflicts: two streams that may not be locked within `gap` beats of each other
    let clash = false;
    for (const c of m.conflicts) {
      const [ida, idb] = c.lanes;
      const ra = s.results[ida];
      const rb = s.results[idb];
      if (!ra || !rb || ra.missed || rb.missed || s.conflictHits.some((h) => h.key === `${ida}|${idb}`)) continue;
      if (Math.abs(ra.beat - rb.beat) < c.gap) {
        ra.score = Math.max(0, ra.score - c.penalty);
        rb.score = Math.max(0, rb.score - c.penalty);
        ra.conflict = idb;
        rb.conflict = ida;
        ra.penalty = rb.penalty = c.penalty;
        s.conflictHits.push({ key: `${ida}|${idb}`, lanes: c.lanes, note: c.note });
        clash = true;
      }
    }
    setResults({ ...s.results });
    if (Object.keys(notes).length) setFx((f) => ({ ...f, ...notes }));
    if (how === 'all') setLockAllUsed(true);

    const rs = fresh.map((i) => s.results[m.lanes[i].id]);
    const worst = rs.reduce((w, r) => (RANK[r.quality] > RANK[w.quality] ? r : w), rs[0]);
    if (clash) {
      sfx.alarm();
      haptic([20, 40, 20]);
    } else if (worst.quality === 'miss') {
      sfx.down();
      haptic([10, 30, 10]);
    } else if (worst.quality === 'near') {
      sfx.drop();
      haptic(10);
    } else {
      sfx.up();
      if (worst.quality === 'perfect') setTimeout(() => sfx.spark(), 60);
      haptic(14);
    }
    setSay(
      fresh
        .map((i) => {
          const r = s.results[m.lanes[i].id];
          return `${m.lanes[i].label}: ${QUALITY[r.quality].label} ${r.score}${r.timing !== 'centre' ? `, ${TIMING[r.timing]}` : ''}${r.conflict ? ', bentrok' : ''}`;
        })
        .join('. ') + '.'
    );
    if (s.lanes.every((L) => L.locked)) resolve();
  };

  const lockAll = () => {
    if (!m.lockAll) return;
    const s = sim.current;
    if (s.done || landedRef.current) return;
    const live = computeLiveConflicts(m, s);
    if (live.activeRules.length > 0) {
      sfx.down();
      haptic([14, 24, 14]);
      setLockAllShake(Date.now());
      const names = live.activeRules
        .map((c) => c.lanes.map((id) => m.lanes[laneIndex(id)]?.label ?? id).join(' × '))
        .join(', ');
      setSay(`Kunci semua ditahan: konflik aktif pada ${names} (−${live.maxPenalty}).`);
      return;
    }
    lockLanes(
      m.lanes.map((_, i) => i),
      'all'
    );
  };

  // Time runs while held; a short tap lets it run on until something new is
  // worth catching, so every touch ends with a light going green.
  const run = useRef({ held: false, glide: false, since: 0, was: [], left: 0 });
  const inReach = () => {
    const s = sim.current;
    return m.lanes.map((_, i) => !s.lanes[i].locked && judgeLane(m, s, i, 'step').d <= 0.62);
  };
  const press = () => {
    if (sim.current.done || landedRef.current) return;
    Object.assign(run.current, { held: true, glide: false, since: performance.now(), was: inReach() });
    sfx.lift();
  };
  const release = () => {
    const r = run.current;
    if (!r.held) return;
    r.held = false;
    if (performance.now() - r.since < 260) Object.assign(r, { glide: true, left: 6 });
  };
  const flow = (s, dt) => {
    const r = run.current;
    if (!r.held && !r.glide) return;
    const db = Math.min(0.05, dt * m.bps * 1.7);
    advance(s, db);
    r.left -= db;
    const now = inReach();
    const hit = now.findIndex((x, i) => x && !r.was[i]);
    r.was = now;
    if (hit >= 0) {
      sfx.gain(hit + 1);
      haptic(12);
    }
    if (r.glide && (hit >= 0 || r.left <= 0)) r.glide = false;
  };

  const stepOnce = () => {
    const s = sim.current;
    if (assistRef.current !== 'step' || s.done || landedRef.current) return;
    advance(s, STEP_BEATS);
    if (s.t0 != null && s.t - s.t0 >= m.missionBeats) expire();
  };

  const reset = () => {
    // the verdict card goes: its line stops if heard, and one still waiting is never begun
    voice.cancel(told.current);
    told.current = 0;
    sim.current = freshSim(m);
    frame.current = 0;
    coolKeyRef.current = '';
    setCoolKey('');
    setLockAllShake(0);
    setResults({});
    setFuseOn(false);
    setSummary(null);
    setFx({});
    setLockAllUsed(false);
    for (const pad of dom.current.pad) if (pad) pad.dataset.cool = pad.dataset.in = 'false';
  };

  const commit = () => {
    if (landedRef.current || !summary) return;
    setLanded(true);
    const s = sim.current;
    const out = {
      module_type: 'pulse_lock',
      feature_type: 'experimental_candidate',
      action_data: actionData(m, s, summary, { attempts: attempt, assist, lockAllUsed }),
      captured_at: new Date().toISOString(),
    };
    setSay(`Hasil dikunci: ${summary.label}, skor sinkron ${summary.score}.`);
    onComplete?.(out);
  };

  // the rAF loop and the keyboard read the latest closures through this ref
  const api = useRef({});
  api.current = { advance, flow, press, release, paint, expire, lockLanes, lockAll, stepOnce, commit, bpsNow };

  const firstPack = useRef(true);
  useEffect(() => {
    if (firstPack.current) {
      firstPack.current = false;
      return;
    }
    reset();
    setAttempt(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m]);

  useEffect(() => {
    let raf;
    const loop = (now) => {
      const s = sim.current;
      const dt = Math.min(0.05, Math.max(0, (now - s.last) / 1000));
      s.last = now;
      const A = api.current;
      if (!s.done && !landedRef.current) assistRef.current === 'step' ? A.flow(s, dt) : A.advance(s, dt * A.bpsNow());
      A.paint(s);
      if (s.t0 != null && !s.done && s.t - s.t0 >= m.missionBeats) A.expire();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [m]);

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= Math.min(9, m.lanes.length)) {
        e.preventDefault();
        if (!e.repeat) api.current.lockLanes([n - 1], 'key');
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'l' && !e.repeat) api.current.lockAll();
      else if ((e.key === 'ArrowRight' || e.key === '.') && assistRef.current === 'step') {
        e.preventDefault();
        api.current.stepOnce();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [m]);


  // the last lock is the answer: let each lane show how it landed, then send it
  useEffect(() => {
    if (!summary) return undefined;
    const id = setTimeout(() => api.current.commit(), 520);
    return () => clearTimeout(id);
  }, [summary, reduce]);

  /* ── render ────────────────────────────────────────────────────── */
  const liveConflicts = computeLiveConflicts(m, sim.current);
  const hasConflictRisk = liveConflicts.activeRules.length > 0 && !summary;
  // coolKey triggers re-renders exactly when a conflict cooldown starts/ends
  void coolKey;
  const console_ = (
    <div ref={consoleRef} className="plk-console px-2.5 pt-2.5 pb-3 sm:px-7 sm:pt-5 sm:pb-6" data-assist={assist} data-reduce={reduce ? 'true' : 'false'}>
      <span className="plk-screw hidden sm:block" style={{ left: 12, top: 12 }} />
      <span className="plk-screw hidden sm:block" style={{ right: 12, top: 12 }} />
      <span className="plk-screw hidden sm:block" style={{ left: 12, bottom: 12 }} />
      <span className="plk-screw hidden sm:block" style={{ right: 12, bottom: 12 }} />

      {/* sticky instrument strip: metronome · mission fuse · live sync meter */}
      <div className="plk-hud" data-testid="pulse-hud">
        <div className="flex items-center gap-3 px-1 sm:px-2">
          <span className="plk-lamp" ref={lampRef} aria-hidden />
          <span className="flex-none text-[13px]" style={{ color: 'var(--xp-ink-2)' }}>
            Sisa waktu
          </span>
          <span className="plk-fuse flex-1" data-on={fuseOn && !summary ? 'true' : 'false'}>
            <span className="plk-fuse-fill block" ref={fuseRef} />
          </span>
          <span className="flex-none text-[14px] font-semibold tabular-nums" data-testid="pulse-fuse-readout" ref={fuseNumRef} style={{ color: fuseOn && !summary ? 'var(--xp-caution)' : 'var(--xp-ink-2)' }}>
            {m.missionBeats}
          </span>
        </div>
      </div>

      {/* the lanes */}
      <div className="mt-2.5 sm:mt-5 grid gap-2 sm:gap-4" role="list" aria-label="Lajur denyut">
        {m.lanes.map((lane, i) => (
          <Lane
            key={lane.id}
            m={m}
            lane={lane}
            i={i}
            r={results[lane.id]}
            fx={fx[lane.id]}
            conflictPartners={liveConflicts.lanePartners.get(lane.id) ?? []}
            reff={ref}
          />
        ))}
      </div>

      {/* rules from content, visible before they bite */}
      {m.conflicts.length > 0 && (
        <div className="mt-3 sm:mt-5 flex flex-wrap gap-1.5 sm:gap-2 px-1">
          {m.conflicts.map((c, k) => {
            const [a, b] = c.lanes.map((id) => m.lanes[laneIndex(id)]);
            const hit = Object.values(results).some((r) => r.conflict === a.id || r.conflict === b.id);
            const active = liveConflicts.activeRules.some((r) => r.lanes[0] === a.id && r.lanes[1] === b.id);
            return (
              <div
                key={`x${k}-${hit ? 'hit' : lockAllShake && active ? lockAllShake : 'ok'}`}
                className={`plk-rule ${lockAllShake && active ? 'plk-shake' : ''}`}
                data-kind="conflict"
                data-on={hit || active ? 'true' : 'false'}
                title={c.note}
                data-testid={`pulse-conflict-rule-${k}`}
                style={{ opacity: !hit && !active ? 0.55 : 1 }}
              >
                <AlertTriangle className="h-3.5 w-3.5 flex-none mt-[1px]" aria-hidden />
                <div className="min-w-0 text-[13px] leading-snug">{c.note ?? `Beri jeda antara ${a.label.toLowerCase()} dan ${b.label.toLowerCase()}`}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const pads = (
    <div className="mx-auto w-full max-w-[880px]">
      {assist === 'step' && (
        <button
          type="button"
          className="plk-stepbar mb-2"
          data-testid="pulse-step"
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            api.current.press();
          }}
          onPointerUp={() => api.current.release()}
          onPointerLeave={() => api.current.release()}
          onPointerCancel={() => api.current.release()}
          onClick={(e) => e.detail === 0 && (api.current.press(), api.current.release())}
          aria-label="Majukan waktu sampai ada yang masuk daerah hijau. Tahan untuk terus maju, atau tekan panah kanan sedikit demi sedikit."
        >
          <ChevronsRight className="h-5 w-5" aria-hidden /> Majukan waktu
        </button>
      )}
      <div className="grid gap-1.5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${m.lanes.length}, minmax(0,1fr))${m.lockAll ? ' minmax(0,1.25fr)' : ''}` }}>
        {m.lanes.map((lane, i) => {
          const r = results[lane.id];
          const G = glyph(lane.glyph);
          const q = r ? QUALITY[r.quality] : null;
          // only while the partner's hold is still running: before that both are free to go
          const waiting = !r && liveConflicts.activeRules.some((c) => c.reason === 'cool' && c.lanes.includes(lane.id));
          return (
            <button
              key={lane.id}
              type="button"
              ref={ref('pad', i)}
              className="plk-pad"
              data-state={r ? (r.missed ? 'missed' : 'locked') : 'live'}
              data-tone={q?.tone}
              data-cool="false"
              data-in="false"
              data-conflict={waiting ? 'true' : undefined}
              data-testid={`pulse-pad-${i}`}
              disabled={!!r}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                api.current.lockLanes([i], 'pad');
              }}
              onClick={() => api.current.lockLanes([i], 'pad')}
              aria-label={r ? `${lane.label}: ${q.label}${r.missed ? '' : `, skor ${r.score}`}` : `Kunci ${lane.label} (tombol ${i + 1})${waiting ? '. Berkonflik dengan pasangan lajurnya.' : ''}`}
            >
              <span className="flex items-center gap-1 sm:gap-1.5 min-w-0 max-w-full">
                {i < 9 && <span className="xp-kbd hidden sm:inline-grid">{i + 1}</span>}
                <G className="h-4 w-4 flex-none hidden sm:block" aria-hidden />
                <span className="truncate text-[12px] sm:text-[13px] font-semibold leading-tight">{lane.label}</span>
              </span>
              {!r && <span className="plk-pad-led" aria-hidden />}
              <span className="flex items-center gap-1 text-[12px] mt-0.5 leading-none" style={{ color: r ? TONE[q.tone] : waiting ? '#9a5b00' : 'var(--xp-paper-ink-3)' }}>
                {r ? `${q.label}${r.missed ? '' : ` · ${r.score}`}` : waiting ? 'tunggu sebentar' : 'Kunci'}
              </span>
            </button>
          );
        })}
        {m.lockAll && (
          <button
            key={`all-${hasConflictRisk ? lockAllShake : 'ok'}`}
            type="button"
            className={`plk-pad plk-pad-all ${hasConflictRisk && lockAllShake ? 'plk-shake' : ''}`}
            data-testid="pulse-lockall"
            data-risk={hasConflictRisk ? 'conflict' : undefined}
            aria-disabled={hasConflictRisk || undefined}
            onPointerDown={(e) => {
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              api.current.lockAll();
            }}
            onClick={() => api.current.lockAll()}
            aria-label={
              hasConflictRisk
                ? `Kunci semua ditahan karena bentrok −${liveConflicts.maxPenalty}. Beri jeda antar lajur berkonflik.`
                : 'Kunci semua lajur yang masih terbuka sekaligus (tombol L)'
            }
          >
            <span className="flex items-center gap-1 sm:gap-1.5 min-w-0 max-w-full">
              <span className="xp-kbd hidden sm:inline-grid">L</span>
              {hasConflictRisk ? (
                <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4 flex-none" style={{ color: '#ffc24b' }} aria-hidden />
              ) : (
                <Lock className="h-4 w-4 flex-none hidden sm:block" aria-hidden />
              )}
              <span className="truncate text-[12px] sm:text-[13px] font-semibold leading-tight">
                <span className="sm:hidden">Semua</span>
                <span className="hidden sm:inline">Kunci semua</span>
              </span>
            </span>
            <span className="text-[12px] mt-0.5 leading-none" style={{ color: hasConflictRisk ? '#ffc24b' : undefined, opacity: hasConflictRisk ? 1 : 0.72 }}>
              {hasConflictRisk ? `bentrok −${liveConflicts.maxPenalty}` : 'sekaligus'}
            </span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <ModuleStage
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      wide
      footer={pads}
    >
      {console_}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/* ── one lane: tag · groove with window and bead · result stamp ─────── */
function Lane({ m, lane, i, r, fx, conflictPartners = [], reff }) {
  const G = glyph(lane.glyph);
  const q = r ? QUALITY[r.quality] : null;
  const pct = (v) => `${Math.round(v * 100)}%`;
  const winText = `jendela sekitar ${pct(lane.at - lane.width / 2)}–${pct(lane.at + lane.width / 2)}`;
  const hasConflict = !r && conflictPartners.length > 0;
  return (
    <div className="plk-lane" role="listitem" aria-label={`${lane.kicker}: ${lane.label}, ${winText}${hasConflict ? `. Berkonflik dengan ${conflictPartners.join(', ')}.` : ''}${lane.hint ? `. ${lane.hint}` : ''}`}>
      <div className="plk-tagwrap min-w-0">
        <div className="xp-paper plk-tag" data-conflict={hasConflict ? 'true' : undefined}>
          <span className="plk-medal" aria-hidden>
            <G className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </span>
          <span className="min-w-0 leading-tight flex-1">
            <span className="hidden sm:flex min-w-0 text-[12px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
              <span className="truncate">{lane.kicker}</span>
            </span>
            <span className="flex items-center gap-1 min-w-0">
              <span className="block xp-serif text-[13.5px] sm:text-[15px] truncate">{lane.label}</span>
            </span>
          </span>
        </div>
      </div>

      <div className="plk-body min-w-0">
        <div className="plk-track" ref={reff('track', i)} data-in="false" data-locked={r ? 'true' : 'false'} data-q={r?.quality ?? ''} data-testid={`pulse-track-${i}`} aria-hidden>
          <div className="plk-ticks" />
          <div className="plk-rail">
            <div className="plk-window" ref={reff('win', i)}>
              <span className="plk-core" />
            </div>
            {r && !r.missed && (
              <span
                className="plk-offset"
                data-tone={q.tone}
                style={{ left: `${Math.min(r.x, r.c) * 100}%`, width: `${Math.abs(r.x - r.c) * 100}%` }}
              />
            )}
            {r && !r.missed && <span className="plk-centre" style={{ left: `${r.c * 100}%` }} />}
            <div className="plk-bead" ref={reff('bead', i)} data-dir="1">
              <span className="plk-jaw plk-jaw-l" />
              <span className="plk-jaw plk-jaw-r" />
            </div>
          </div>
        </div>
        <div className="plk-under xp-mono">
          <span className="truncate">{lane.ends?.[0] ?? ''}</span>
          <span className="plk-under-mid">
            {r?.conflict ? (
              <span style={{ color: 'var(--xp-signal)' }}>
                Bentrok dengan {m.lanes.find((l) => l.id === r.conflict)?.label} · −{r.penalty}
              </span>
            ) : fx ? (
              <span className="wm-pop inline-block" style={{ color: 'var(--xp-info)' }}>
                {[fx.tempo && (fx.tempo < 1 ? 'lebih lambat' : 'lebih cepat'), fx.window && (fx.window < 1 ? 'daerah aman menyempit' : 'daerah aman melebar')].filter(Boolean).join(', ')} karena {fx.from.toLowerCase()} dikunci
              </span>
            ) : (
              <span className="hidden sm:inline">{lane.hint}</span>
            )}
          </span>
          <span className="truncate text-right">{lane.ends?.[1] ?? ''}</span>
        </div>
      </div>

      <div className="plk-result">
        {r ? (
          <span className="plk-stamp wm-pop" data-tone={q.tone}>
            <span>{q.label}</span>
            {!r.missed && <span className="text-[15px] leading-none">{r.score}</span>}
            {!r.missed && r.timing !== 'centre' && <span className="plk-stamp-sub">{TIMING[r.timing]}</span>}
          </span>
        ) : null}
      </div>
    </div>
  );
}
