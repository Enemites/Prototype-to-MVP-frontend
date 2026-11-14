// PLATFORM · Alternate Timeline — "Dua Dunia".
//
// After a committed choice: pick a path not taken at the fork → the switch
// lever flips and the other world plays out beside yours, stopping at each
// moment the worlds split → scrub back and forth (drag the rail, ← → Home End)
// to compare segment by segment, deltas moving live → lesson markers unlock
// as the playhead passes them → pin one (or write your own) → hold to keep it.
// Content never draws: it fills choices, segments, metrics, splits, lessons
// and how certain the counterfactual is.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import { useVoiceChain } from '../crisis-interrupt/useVoiceChain';
import { normalize, actionData, deltasAt, isGood, fmtDelta } from './model';
import { Rails } from './Rails';
import { Bench, Readout, Board, Lessons } from './Parts';
import '../modules.css';
import './alternate-timeline.css';

const COPY = {
  replay: { chip: 'Tinjau ulang', mine: 'Pilihanmu', stamp: 'Dipilih', real: 'Kenyataan' },
  forecast: { chip: 'Ramalan', mine: 'Rencanamu', stamp: 'Rencana', real: 'Rencanamu' },
};

export default function AlternateTimelineSurface({ pack, onComplete, onReplay, onChange }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const copy = COPY[m.reveal];
  const reduce = useReducedMotion();
  const only = m.alternates.length === 1 ? m.alternates[0] : null;
  const [altId, setAltId] = useState(only?.id ?? null);
  const [viewed, setViewed] = useState(only ? [only.id] : []);
  const [t, setT] = useState(0);
  const [reachedMap, setReachedMap] = useState({});
  const [playing, setPlaying] = useState(false);
  const [pick, setPick] = useState(null);
  const [custom, setCustom] = useState('');
  const [landed, setLanded] = useState(false);
  const [say, setSay] = useState('');
  const tRef = useRef(0);
  const reachedRef = useRef({});
  const altRef = useRef(only);
  const anim = useRef(null);
  const timer = useRef(0);
  const run = useRef(0);
  const talk = useVoiceChain();
  const scrubbing = useRef(false);
  const opened = useRef([]); // lessons unlocked since the playhead last settled
  const heardAt = useRef(-1); // the tick whose lines were last said

  const alt = m.alternates.find((a) => a.id === altId) ?? null;
  const reached = alt ? reachedMap[alt.id] ?? 0 : 0;
  const full = !!alt && reached >= m.N - 1e-3;
  const k = Math.max(0, Math.min(m.N, Math.round(t)));

  /* ── time ─────────────────────────────────────────────────────── */
  const setTime = useCallback((v) => {
    const a = altRef.current;
    if (!a) return;
    const prev = tRef.current;
    tRef.current = v;
    setT(v);
    if (Math.floor(v + 1e-6) !== Math.floor(prev + 1e-6)) sfx.tick();
    const r0 = reachedRef.current[a.id] ?? 0;
    if (v > r0 + 1e-6) {
      reachedRef.current = { ...reachedRef.current, [a.id]: v };
      setReachedMap(reachedRef.current);
      const sp = a.splits.find((s) => s.at > r0 + 1e-6 && s.at <= v + 1e-6);
      if (sp) {
        sfx.spark();
        haptic(14);
        setSay(`Titik pisah ${sp.n}: ${sp.text}`);
      }
      const unlocked = a.lessons.filter((l) => l.at > r0 + 1e-6 && l.at <= v + 1e-6);
      if (unlocked.length) {
        setTimeout(() => sfx.up(), 140);
        opened.current.push(...unlocked);
      }
    }
  }, []);

  /**
   * voice: what is told when the playhead settles on tick i — the split
   * (narrator), the lesson markers just unlocked (coach), otherwise the other
   * world's segment (narrator), all P2. During autoplay a segment is told only
   * when its clip ends before the next tick (a line never trails behind the
   * playhead); nothing while the rail is dragged. Returns how long autoplay
   * may hold while a split / lesson is told (0: go on).
   */
  const settle = useCallback(
    (i, auto) => {
      const a = altRef.current;
      const fresh = opened.current;
      opened.current = [];
      if (!a || scrubbing.current || talk.down) return 0;
      if (i === heardAt.current && !fresh.length) return 0;
      heardAt.current = i;
      const ms = (text) => (voice.duration(text) / (voice.rate || 1)) * 1000;
      const split = a.splits.find((x) => x.at === i);
      // the markers nearest the playhead (a scrub may have opened several)
      const lessons = fresh.slice(split ? -1 : -2).map((l) => [l.text, { by: 'coach', pri: 2, delay: 240 }]);
      // the last segment may run on; manual steps always leave it time
      const seg = !split && !lessons.length && i > 0 ? a.segments[i - 1]?.text : '';
      const room = !auto || i >= m.N ? Infinity : reduce ? 650 : 140 + 800;
      const fits = !!seg && (room === Infinity || (ms(seg) > 0 && 160 + ms(seg) <= room));
      // nothing new: autoplay lets the last line finish, a manual step moves on
      if (!split && !lessons.length && !fits) {
        if (!auto) talk.stop();
        return 0;
      }
      talk.stop();
      const lines = split ? [[split.text, { by: 'narrator', pri: 2, delay: 220 }], ...lessons] : lessons.length ? lessons : [[seg, { by: 'narrator', pri: 2 }]];
      talk.say(lines, { replace: true });
      return auto && !seg && i < m.N && talk.busy ? lines.reduce((sum, [x, o]) => sum + o.delay + ms(x) + 400, 800) : 0;
    },
    [m.N, reduce, talk]
  );

  const stopAll = useCallback(() => {
    run.current += 1;
    anim.current?.stop();
    anim.current = null;
    clearTimeout(timer.current);
    setPlaying(false);
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  const tween = useCallback(
    (to, fast) => {
      anim.current?.stop();
      const land = () => settle(Math.round(to), false);
      if (reduce) {
        setTime(to);
        return land();
      }
      anim.current = animate(tRef.current, to, fast ? { type: 'spring', stiffness: 260, damping: 30, onUpdate: setTime, onComplete: land } : { duration: 0.35, ease: 'easeOut', onUpdate: setTime, onComplete: land });
    },
    [reduce, setTime, settle]
  );

  /** Autoplay: glide tick to tick, dwell at every moment the worlds split. */
  const playFrom = useCallback(
    (start) => {
      const a = altRef.current;
      if (!a) return;
      const me = ++run.current;
      setPlaying(true);
      const stepTo = (i) => {
        if (me !== run.current) return;
        if (i > m.N) return setPlaying(false);
        const isSplit = a.splits.some((s) => s.at === i);
        const next = () => {
          if (me !== run.current) return;
          const dwell = isSplit ? 950 : reduce ? 650 : 140;
          const go = () => stepTo(i + 1);
          const wait = settle(i, true);
          if (!wait) {
            timer.current = setTimeout(go, dwell);
            return;
          }
          // voice: the replay holds while the split / lesson is told (never on
          // mute, never past the lines' own length)
          const at = performance.now();
          talk.whenIdle(() => {
            if (me === run.current) timer.current = setTimeout(go, Math.max(260, dwell - (performance.now() - at)));
          }, wait);
        };
        if (reduce) {
          setTime(i);
          next();
        } else {
          anim.current = animate(tRef.current, i, { duration: 0.8 * Math.max(0.25, i - tRef.current), ease: 'easeInOut', onUpdate: setTime, onComplete: next });
        }
      };
      stepTo(Math.floor(start + 1e-6) + 1);
    },
    [m.N, reduce, setTime, settle, talk]
  );

  const togglePlay = () => {
    if (!alt || landed) return;
    if (playing) return stopAll();
    stopAll();
    if (tRef.current >= m.N - 1e-3) setTime(0);
    sfx.lift();
    playFrom(tRef.current);
  };

  const chooseAlt = (id) => {
    if (landed) return;
    const a = m.alternates.find((x) => x.id === id);
    if (!a) return;
    stopAll();
    const same = altRef.current?.id === id;
    altRef.current = a;
    // voice: a new replay — what was said of the last one is dropped
    talk.stop();
    heardAt.current = -1;
    opened.current = [];
    if (!same) {
      setAltId(id);
      setViewed((v) => (v.includes(id) ? v : [...v, id]));
      if (pick && pick !== 'custom') setPick(null);
      sfx.whoosh();
      haptic(10);
      setSay(`Dunia lain: ${a.label}. Kepastian ${a.certainty.label}. Memutar…`);
    }
    tRef.current = 0;
    setT(0);
    timer.current = setTimeout(() => playFrom(0), same ? 120 : reduce ? 250 : 700);
  };

  const step = (dir) => {
    stopAll();
    const cur = tRef.current;
    const to = dir === 'home' ? 0 : dir === 'end' ? m.N : Math.max(0, Math.min(m.N, dir > 0 ? Math.floor(cur + 1e-6) + 1 : Math.ceil(cur - 1e-6) - 1));
    tween(to, true);
  };

  /* ── takeaway & commit ────────────────────────────────────────── */
  const lesson = alt?.lessons.find((l) => l.id === pick) ?? null;
  const takeaway = pick === 'custom' ? custom.trim() : lesson?.text ?? '';
  const ready = !!alt && (!m.requireFull || full) && takeaway.length > 0 && !landed;
  const hint = !alt ? 'Pilih jalan yang tak diambil' : m.requireFull && !full ? 'Putar dunia lain sampai akhir' : pick === 'custom' && !takeaway ? 'Tulis pelajaranmu' : 'Pilih satu pelajaran';

  const pickLesson = (id) => {
    if (landed) return;
    setPick((p) => (p === id && id !== 'custom' ? null : id));
    sfx.lift();
    haptic(8);
    if (id !== 'custom') setSay(`Pelajaran dipilih: ${alt?.lessons.find((l) => l.id === id)?.text ?? ''}`);
  };

  const output = useCallback(
    () =>
      alt && {
        module_type: 'alternate_timeline',
        feature_type: 'experimental_candidate',
        action_data: actionData(m, { alt, reached: m.requireFull ? Math.min(m.N, reached) : Math.floor(reached + 1e-6), takeaway, lessonId: pick !== 'custom' ? pick : null, viewed }),
        captured_at: new Date().toISOString(),
      },
    [m, alt, reached, takeaway, pick, viewed]
  );

  const reachedTick = Math.floor(reached + 1e-6);
  useEffect(() => {
    if (!onChange || !alt || landed) return;
    onChange({ ...output(), partial: !ready });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [altId, pick, takeaway, reachedTick]);

  const commit = () => {
    if (!ready) return;
    stopAll();
    setLanded(true);
    setTimeout(() => sfx.stamp(), 140);
    haptic([14, 50, 24]);
    setSay(`Pelajaran disimpan: ${takeaway}`);
    const out = output();
    setTimeout(() => onComplete?.(out), reduce ? 300 : 1300);
  };

  /* ── render ───────────────────────────────────────────────────── */
  const tick = m.ticks[k];
  const valueText = alt
    ? `${tick?.label}. ${copy.real}: ${k === 0 ? m.committed.label : m.committed.segments[k - 1]?.title}. Dunia lain: ${k === 0 ? alt.label : alt.segments[k - 1]?.title}.`
    : 'Pilih jalan yang tak diambil dulu.';

  const footer = landed ? (
    <Landed m={m} alt={alt} takeaway={takeaway} onReplay={onReplay} />
  ) : (
    <div className="flex flex-col gap-2">
      {takeaway && (
        <div className="mx-auto max-w-[560px] text-center xp-serif text-[13.5px] leading-snug truncate w-full" style={{ color: 'var(--xp-ink-2)' }}>
          “{takeaway}”
        </div>
      )}
      <CommitBar ready={ready} hint={hint} label="Tahan untuk menyimpan pelajaran" onCommit={commit} note={alt && m.requireFull && !full ? `diputar ${reachedTick}/${m.N}` : null} />
    </div>
  );

  return (
    <ModuleStage
      chip={copy.chip}
      chipTone="info"
      kicker={pack?.kicker}
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      meta={<span className="xp-chip">{m.alternates.length} jalan lain</span>}
      wide
      footer={footer}
    >
      <div className={`at-table px-3 pt-4 pb-5 sm:px-7 sm:pt-6 sm:pb-7 ${landed ? 'at-landed' : ''}`} data-testid="at-table">
        <Bench m={m} alt={alt} viewed={viewed} onPick={chooseAlt} landed={landed} copy={copy} />

        <div className="mt-5">
          <div className="flex items-center gap-x-4 gap-y-1.5 flex-wrap">
            <button type="button" className="xp-btn h-9 px-3.5 text-[12.5px]" onClick={togglePlay} disabled={!alt || landed} aria-label={playing ? 'Jeda pemutaran' : 'Putar dunia lain'} data-testid="at-play">
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Jeda' : full && k >= m.N ? 'Putar ulang' : 'Putar'}
            </button>
            <span className="inline-flex items-center gap-2 text-[12px] min-w-0" style={{ color: 'var(--xp-ink-2)' }}>
              <svg width="22" height="6" aria-hidden>
                <line x1="0" y1="3" x2="22" y2="3" stroke="#ede8dd" strokeWidth="2.6" />
              </svg>
              <span className="truncate">
                {copy.real} · <b className="font-semibold">{m.committed.label}</b>
              </span>
            </span>
            <span className="inline-flex items-center gap-2 text-[12px] min-w-0" style={{ color: alt ? 'var(--xp-info)' : 'var(--xp-ink-4)' }}>
              <svg width="22" height="6" aria-hidden>
                <line x1="0" y1="3" x2="22" y2="3" stroke="#8fb3ff" strokeWidth="2.6" strokeDasharray="5 4" />
              </svg>
              <span className="truncate">
                Dunia lain · <b className="font-semibold">{alt?.label ?? '—'}</b>
              </span>
            </span>
            <span className="hidden sm:inline ml-auto xp-mono text-[10px]" style={{ color: 'var(--xp-ink-4)' }}>
              geser rel · <span className="xp-kbd">←</span> <span className="xp-kbd">→</span>
            </span>
          </div>
          <div className="mt-3 -mx-1">
            <Rails
              m={m}
              alt={alt}
              t={t}
              reached={reached}
              landed={landed}
              reduce={reduce}
              valueText={valueText}
              onScrubStart={() => {
                stopAll();
                sfx.lift();
                scrubbing.current = true;
              }}
              onScrub={(v) => {
                anim.current?.stop();
                setTime(v);
              }}
              onScrubEnd={() => {
                scrubbing.current = false;
                tween(Math.round(tRef.current), true);
              }}
              onStep={step}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <Board m={m} alt={alt} t={t} landed={landed} className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:pl-6 lg:border-l at-board" />
          <Readout m={m} alt={alt} k={k} copy={copy} className="lg:col-start-1 lg:row-start-1 min-w-0" />
          <Lessons m={m} alt={alt} reached={reached} pick={pick} onPick={pickLesson} custom={custom} setCustom={setCustom} landed={landed} reduce={reduce} className="lg:col-start-1 lg:row-start-2 min-w-0" />
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/* ── after the lesson is kept ──────────────────────────────────────── */
function Landed({ m, alt, takeaway, onReplay }) {
  const ds = alt ? deltasAt(m, alt, m.N) : [];
  return (
    <motion.div className="mx-auto w-full max-w-[820px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">Pelajaran disimpan · {alt?.label}</div>
        <div className="xp-serif text-[14px] leading-snug mt-0.5 truncate" style={{ color: 'var(--xp-ink)' }}>
          “{takeaway}”
        </div>
        <div className="mt-1.5 flex flex-wrap justify-center sm:justify-start gap-1.5">
          {ds.map((d) => {
            const k = m.metrics.find((x) => x.id === d.metric);
            if (!k || Math.abs(d.value) < 1e-9) return null;
            const good = isGood(k, d.value);
            return (
              <span key={d.metric} className="xp-chip wm-pop" style={{ color: good ? 'var(--xp-stable)' : 'var(--xp-signal)', borderColor: good ? 'rgba(98,255,182,0.35)' : 'rgba(255,91,31,0.4)' }}>
                {k.label} {fmtDelta(k, d.value)}
              </span>
            );
          })}
        </div>
      </div>
      {onReplay && (
        <button type="button" className="xp-btn h-10 text-[12.5px] flex-none" onClick={onReplay}>
          <RotateCcw className="h-3.5 w-3.5" /> Ulangi
        </button>
      )}
    </motion.div>
  );
}
