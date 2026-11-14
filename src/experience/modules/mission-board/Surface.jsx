// PLATFORM · Visual Mission Board — "Meja Situasi".
//
// The mission's situation table: zones are raised lots on a warm diorama,
// actors stand on them, signals hang over them as bubbles, links run between
// the things that depend on each other, tokens wait in a tray. One cream
// order is pinned to the table — what is asked NOW — and a lamp lights the
// object it is about.
//
//   read      the board breathes: heat on lots, ETAs on pending bubbles,
//             fog over what is not read yet, the end-of-turn tick on gauges
//   select    tap an object → only its actions, as cream cards (side panel
//             on desktop, a sheet in the thumb zone on phones)
//   preview   hover / focus / first tap on a card, or drag a token over a
//             target → ghost needle, ghost bubbles, ghost path, what lands
//   act       play the card, or drop the token on a lit target; every move
//             is one beat of time (undo is free until the turn is committed)
//   commit    hold → the rest of the turn elapses beat by beat on the board
//             (pending signals land), then the output is captured.
//
// Content never ships coordinates, artwork or colours — only the schema
// (see engine.js). The same surface runs a product launch or a flood relief.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { RotateCcw, MousePointerClick, Hand, X } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { Missions } from '../kit/Shell';
import { glyph } from '../kit/glyphs';
import { sfx, haptic } from '../../sound';
import { voice } from '../../voice/engine';
import { useVoiceChain } from '../crisis-interrupt/useVoiceChain';
import { normalize, replay, apply, endTurn, tick, legal, actionsForToken, typeOf, defOf, zoneOf, actorState, zoneHeat, objectivesOf, readiness, outputOf, deltaChips, archOf } from './engine';
import { layoutBoard } from './layout';
import { Table, Lot, Link, BoardDefs, TONE } from './Diorama';
import { ActorSkin, Bubble, Beacon, Chip, ShieldDome, VerbBadge, Plate, KIND, signalTone } from './Figures';
import { AskNote, BoardGauge, Meter, TurnTrack, Tray, Inspector } from './Panels';
import './mission-board.css';
import { layoutWidth } from '../kit/fit';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function useMedia(q, init = false) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : init);
  const [m, setM] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [q]);
  return m;
}

/* ── where things sit (on top of layout.js) ───────────────────────────── */
function geo(pack, L) {
  const c = pack.content;
  const bubbleAt = (id) => {
    const p = L.pos[id];
    if (!p) return null;
    if (p.onActor) return { x: p.x, y: p.y, s: p.s };
    return { x: p.x, y: p.y - 40 * p.s, s: p.s };
  };
  const targetAt = (id) => {
    const t = typeOf(pack, id);
    if (t === 'zone') {
      const z = L.zones[id];
      return z ? { x: z.cx, y: z.cy, r: 0 } : null;
    }
    if (t === 'signal') {
      const b = bubbleAt(id);
      return b ? { x: b.x, y: b.y - 15 * b.s, r: 25 * b.s } : null;
    }
    const p = L.pos[id];
    return p ? { x: p.x, y: p.y - 26 * p.s, r: 34 * p.s } : null;
  };
  const chipAt = (id) => {
    const t = typeOf(pack, id);
    if (t === 'zone') {
      const z = L.zones[id];
      return { x: z.x + 30, y: z.y + z.h - 30 };
    }
    if (t === 'signal') {
      const g = c.signals.find((x) => x.id === id);
      const p = L.pos[g.actor_id ?? id];
      if (!p) return null;
      return g.actor_id ? { x: p.x + 30 * p.s, y: p.y + 4 } : { x: p.x + 20 * p.s, y: p.y + 3 };
    }
    const p = L.pos[id];
    return p ? { x: p.x - 30 * p.s, y: p.y + 4 } : null;
  };
  return { bubbleAt, targetAt, chipAt };
}

const short = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s);

/* ================================================================== */
export default function MissionBoardSurface({ pack: raw, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const pack = useMemo(() => normalize(raw), [raw]);
  const c = pack.content;
  const focusId = c.ask?.focus_id ?? null;
  const reduce = useReducedMotion();
  const dock = mode === 'dock';
  const canHover = useMedia('(hover: hover) and (pointer: fine)', true);
  const wide = useMedia('(min-width: 1024px)', true);
  const mobile = !canHover;

  const [moves, setMoves] = useState([]);
  const s = useMemo(() => replay(pack, moves), [pack, moves]);
  const [sel, setSel] = useState(() => (wide && canHover && !dock ? focusId : null));
  const [ghostId, setGhostId] = useState(null);
  const [armedAct, setArmedAct] = useState(null); // phones: first tap previews, second plays
  const [armedTok, setArmedTok] = useState(null); // a token waiting for its target
  const [drag, setDrag] = useState(null); // {token, x, y, hot}
  const [floats, setFloats] = useState([]);
  const [phase, setPhase] = useState('plan'); // plan → run → done
  const [post, setPost] = useState(null);
  const [say, setSay] = useState('');
  const [shake, setShake] = useState(null);
  const [quake, setQuake] = useState(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const talk = useVoiceChain();
  // the pack's own words for the signals that landed between two states
  // (`caption`: 'full' while those words are nowhere on screen)
  const landLines = (from, to, delay, caption) =>
    to.events
      .slice(from.events.length)
      .filter((e) => e.kind === 'land')
      .map((e) => [c.signals.find((g) => g.id === e.id)?.on_land?.text, { by: 'radio', pri: 1, delay, caption }]);

  // voice: the order pinned to the table is read out as the board opens (announcer, P2)
  useEffect(() => {
    if (c.ask?.title) voice.say(c.ask.title, { by: 'announcer', pri: 2, delay: 650 });
  }, [c.ask?.title]);

  const planning = phase === 'plan';
  const view = post ?? s;
  const ghostAct = planning && ghostId ? c.actions.find((a) => a.id === ghostId) ?? null : null;
  const ghost = useMemo(() => (ghostAct && legal(pack, s, ghostAct).ok ? apply(pack, s, ghostAct) : null), [pack, s, ghostAct]);
  const endProj = useMemo(() => endTurn(pack, ghost ?? s), [pack, ghost, s]);
  const ready = useMemo(() => readiness(pack, s), [pack, s]);
  const objectives = ready.obj;

  /* ── measure the table ─────────────────────────────────────────── */
  const boardRef = useRef(null);
  const svgRef = useRef(null);
  const [bw, setBw] = useState(0);
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return undefined;
    setBw(layoutWidth(el));
    const ro = new ResizeObserver(([e]) => setBw(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const L = useMemo(() => layoutBoard(pack, view, bw || 900), [pack, view, bw]);
  const G = useMemo(() => geo(pack, L), [pack, L]);
  const night = 0.16 + 0.5 * clamp(view.beat / Math.max(1, view.maxMoves));

  /* ── juice ─────────────────────────────────────────────────────── */
  const float = useCallback(
    (id, lines, tone) => {
      const at = G.targetAt(id);
      if (!at) return;
      const key = `${id}-${performance.now()}`;
      setFloats((f) => [...f, { key, x: at.x, y: at.y - (at.r || 30) - 8, lines, tone }]);
      later(() => setFloats((f) => f.filter((x) => x.key !== key)), 1800);
    },
    [G] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const reject = (why, id) => {
    sfx.down();
    haptic([20, 30, 20]);
    setShake(id ?? 'board');
    later(() => setShake(null), 450);
    setSay(why);
  };
  const echoEvents = (from, to) => {
    const evs = to.events.slice(from.events.length).filter((e) => e.kind === 'land' || e.kind === 'missed');
    evs.forEach((e, i) => {
      later(() => {
        if (e.kind === 'land') {
          sfx.alarm();
          haptic([30, 40, 30]);
          setQuake((q) => q + 1);
          float(e.id, [{ text: e.protected ? 'mendarat · teredam' : 'mendarat', good: false }, ...deltaChips(pack, e.delta)], 'bad');
        } else {
          sfx.down();
          float(e.id, [{ text: 'lewat', good: false }], 'dim');
        }
        setSay(e.text);
      }, 380 + i * 260);
    });
  };

  /* ── play one action ───────────────────────────────────────────── */
  const play = (id) => {
    if (!planning) return;
    const a = c.actions.find((x) => x.id === id);
    const ok = legal(pack, s, a);
    if (!ok.ok) {
      reject(ok.why, a?.on);
      return;
    }
    const next = apply(pack, s, a);
    setMoves((m) => [...m, id]);
    setGhostId(null);
    setArmedAct(null);
    setArmedTok(null);
    if (!wide) setSel(null); // phones: the sheet steps aside so the move is seen
    const arch = archOf(a.verb);
    const snd = a.token ? sfx.drop : arch === 'cut' ? sfx.swipe : arch === 'scan' ? sfx.whoosh : arch === 'raise' ? sfx.up : arch === 'shield' ? sfx.spark : sfx.lift;
    snd?.();
    haptic(a.token ? [8, 30, 12] : 12);
    const chips = deltaChips(pack, next.moves.at(-1).delta);
    float(a.on, chips.length ? chips : [{ text: a.label, good: true }], 'move');
    setSay(`${a.text ?? a.label}. ${chips.map((d) => d.text).join(', ')}`);
    echoEvents(s, next);
    // voice: the radio confirms the card (P1), then what landed because of it;
    // a new move cuts what is left of the last one (never a reaction late).
    // Neither text is on the board, so the caption carries the words.
    talk.stop();
    talk.say([[a.text, { by: 'radio', pri: 1, delay: 200, caption: 'full' }], ...landLines(s, next, 260, 'full').slice(0, 2)]);
  };
  const undo = () => {
    if (!planning || !moves.length) return;
    setMoves((m) => m.slice(0, -1));
    setGhostId(null);
    setArmedAct(null);
    sfx.swipe();
    setSay('Langkah terakhir dibatalkan.');
  };

  /* ── selecting objects on the board ────────────────────────────── */
  const tokenId = drag?.token ?? armedTok;
  const targets = useMemo(() => (tokenId && planning ? actionsForToken(pack, tokenId).filter((a) => legal(pack, s, a).ok) : []), [pack, s, tokenId, planning]);
  const targetOn = useMemo(() => Object.fromEntries(targets.map((a) => [a.on, a])), [targets]);

  const lift = (id) => {
    if (wide) return;
    later(() => {
      const el = svgRef.current?.querySelector(`[data-obj="${id}"]`);
      const sc = el?.closest('.xp-scroll');
      if (!el || !sc) return;
      const r = el.getBoundingClientRect();
      const want = window.innerHeight * 0.26;
      if (Math.abs(r.top - want) > 40) sc.scrollBy({ top: r.top - want, behavior: reduce ? 'auto' : 'smooth' });
    }, 30);
  };
  const pick = (id) => {
    if (!planning) return;
    if (armedTok) {
      const a = targetOn[id];
      if (a) {
        play(a.id);
        return;
      }
      setArmedTok(null);
    }
    setArmedAct(null);
    setGhostId(null);
    setSel((cur) => (cur === id && !wide ? null : id));
    lift(id);
    sfx.tick();
    haptic(6);
  };
  const keyPick = (id) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      pick(id);
    }
  };
  const onCardPlay = (id) => {
    if (mobile && armedAct !== id) {
      setArmedAct(id);
      setGhostId(id);
      sfx.tick();
      return;
    }
    play(id);
  };
  const onCardGhost = (id) => {
    if (!planning) return;
    if (mobile && id == null && armedAct) return;
    setGhostId(id);
  };
  const showAsk = () => {
    if (!focusId || !planning) return;
    setArmedTok(null);
    setArmedAct(null);
    setGhostId(null);
    setSel(focusId);
    sfx.tick();
    lift(focusId);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setArmedTok(null);
        setGhostId(null);
        setArmedAct(null);
        if (!wide) setSel(null);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ── tokens: drag from the tray onto a lit target (or tap → target) ── */
  const toWorld = (cx, cy) => {
    const el = svgRef.current;
    if (!el?.getScreenCTM) return null;
    const pt = el.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    return pt.matrixTransform(el.getScreenCTM().inverse());
  };
  const hitTarget = (cx, cy, list) => {
    const w = toWorld(cx, cy);
    if (!w) return null;
    let best = null;
    let bd = 58;
    let zone = null;
    for (const a of list) {
      if (typeOf(pack, a.on) === 'zone') {
        const z = L.zones[a.on];
        if (z && w.x >= z.x && w.x <= z.x + z.w && w.y >= z.y && w.y <= z.y + z.h + 8) zone = a;
        continue;
      }
      const p = G.targetAt(a.on);
      const d = p ? Math.hypot(p.x - w.x, p.y - w.y) : Infinity;
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    return best ?? zone;
  };
  const dragRef = useRef(null);
  const onTokenDown = (e, t) => {
    if (!planning) return;
    e.preventDefault();
    const list = actionsForToken(pack, t.id).filter((a) => legal(pack, s, a).ok);
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false, hot: null };
    const move = (ev) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 6) return;
      if (!d.moved) {
        d.moved = true;
        sfx.lift();
        haptic(6);
        setArmedTok(null);
        setSel((cur) => (wide ? cur : null));
      }
      const hot = hitTarget(ev.clientX, ev.clientY, list);
      if ((hot?.id ?? null) !== d.hot) {
        d.hot = hot?.id ?? null;
        setGhostId(d.hot);
        if (hot) {
          sfx.tick();
          haptic(4);
        }
      }
      setDrag({ token: t.id, x: ev.clientX, y: ev.clientY, hot: d.hot });
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      if (!d.moved) {
        setArmedTok((cur) => (cur === t.id ? null : t.id));
        setGhostId(null);
        sfx.tick();
        setSay(`${t.label} di tangan. Pilih sasaran yang menyala.`);
        return;
      }
      const hot = ev.type === 'pointercancel' ? null : hitTarget(ev.clientX, ev.clientY, list);
      if (hot) play(hot.id);
      else {
        setGhostId(null);
        reject(`${t.label} kembali ke baki — jatuhkan di sasaran yang menyala.`);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const onTokenKey = (e, t) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    if (!planning) return;
    setArmedTok((cur) => (cur === t.id ? null : t.id));
    sfx.tick();
    setSay(`${t.label} di tangan. Tab ke sasaran yang menyala, lalu Enter.`);
  };

  /* ── commit: the rest of the turn elapses on the board ─────────── */
  const commit = () => {
    if (!planning || !ready.ready) return;
    const out = outputOf(pack, s);
    setPhase('run');
    setSel(null);
    setGhostId(null);
    setArmedTok(null);
    setArmedAct(null);
    const steps = [];
    let cur = s;
    while (cur.beat < cur.maxMoves) {
      cur = tick(pack, cur);
      steps.push(cur);
    }
    const dt = reduce ? 260 : 900;
    steps.forEach((st, i) => {
      later(() => {
        setPost(st);
        sfx.tick();
        echoEvents(i ? steps[i - 1] : s, st);
        // voice: pending signals land as the turn runs out (radio, P1), one after
        // another; a later beat replaces what an earlier one has not said yet
        // (the chronicle shows the words beside the board; on phones it sits below)
        const landed = landLines(i ? steps[i - 1] : s, st, 420, wide ? true : 'full').slice(0, 2);
        if (landed.length) talk.say(landed, { replace: true });
      }, dt * i + (reduce ? 120 : 350));
    });
    const tEnd = dt * steps.length + (reduce ? 200 : 700);
    later(() => {
      setPost(endTurn(pack, s));
      setPhase('done');
      sfx.stamp?.();
      haptic([14, 50, 24]);
      setSay('Giliran diputuskan.');
    }, tEnd);
    later(() => onComplete?.(out), tEnd + (reduce ? 300 : 1300));
  };

  /* ── arena hooks ───────────────────────────────────────────────── */
  useEffect(() => {
    if (!onChange) return;
    onChange(moves.length ? { ...outputOf(pack, s), ...(ready.ready ? {} : { partial: true }) } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves]);
  useEffect(() => {
    if (!onPreview) return;
    onPreview(ghost ? outputOf(pack, ghost) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ghostId]);

  /* ── pieces ────────────────────────────────────────────────────── */
  const focusDef = focusId ? defOf(pack, focusId) : null;
  const focusZone = focusId ? c.zones.find((z) => z.id === zoneOf(pack, s, focusId)) : null;
  const answered = !!focusId && (s.moves.some((m) => m.on === focusId) || c.actions.some((a) => s.used[a.id] && (a.resolves ?? []).includes(focusId)));
  const P = c.pressure;

  const board = (
    <div className="mb-table">
      <div className={`mb-table-inner ${shake === 'board' ? 'mb-shake' : ''}`} ref={boardRef}>
        <div key={quake} className={quake ? 'mb-quake' : undefined}>
          <BoardSvg
            pack={pack}
            view={view}
            plan={s}
            L={L}
            G={G}
            night={night}
            svgRef={svgRef}
            sel={planning ? sel : null}
            focusId={focusId}
            ghost={ghost}
            ghostAct={ghostAct}
            targetOn={targetOn}
            hot={drag?.hot ?? null}
            arming={!!tokenId}
            floats={floats}
            shake={shake}
            planning={planning}
            onPick={pick}
            keyPick={keyPick}
          />
        </div>
      </div>
      {armedTok && (
        <div className="absolute left-1/2 -translate-x-1/2 top-3 z-10 flex items-center gap-2 rounded-full pl-3 pr-1 h-8 border xp-mono text-[10.5px] whitespace-nowrap" style={{ background: 'rgba(14,14,13,0.94)', borderColor: TONE.gold, color: TONE.gold }}>
          <Hand className="h-3.5 w-3.5" /> {defOf(pack, armedTok)?.label} · pilih sasaran yang menyala
          <button type="button" className="grid place-items-center h-6 w-6 rounded-full" style={{ background: 'rgba(240,195,90,0.15)' }} onClick={() => setArmedTok(null)} aria-label="Batal">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );

  const inspector = sel && planning && defOf(pack, sel) && (
    <Inspector pack={pack} s={s} id={sel} onClose={() => (setSel(null), setGhostId(null), setArmedAct(null))} onPlay={onCardPlay} onGhost={onCardGhost} onSelect={pick} mobile={mobile} armed={armedAct} />
  );

  const instruments = (
    <div className={wide ? 'contents' : 'flex items-start justify-between gap-3'}>
      <BoardGauge def={P[0]} value={view.pressure[P[0].id]} ghost={ghost?.pressure[P[0].id]} end={planning ? endProj.pressure[P[0].id] : null} compact={!wide} />
      <div className={wide ? 'grid gap-4 pt-2' : 'grid gap-3 pt-1 min-w-0 flex-1'}>
        {P.slice(1).map((d) => (
          <Meter key={d.id} def={d} value={view.pressure[d.id]} ghost={ghost?.pressure[d.id]} end={planning ? endProj.pressure[d.id] : null} />
        ))}
        {!wide && objectives.length > 0 && (
          <div className="pt-1">
            <div className="xp-kicker mb-1 text-right">Sasaran</div>
            <Missions items={objectives} />
          </div>
        )}
      </div>
      {wide && objectives.length > 0 && (
        <div className="pt-2">
          <div className="xp-kicker mb-1.5 text-right">Sasaran · akhir giliran</div>
          <Missions items={objectives} />
        </div>
      )}
    </div>
  );

  const legend = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-4)' }}>
      <span className="inline-flex items-center gap-1.5">
        <svg width="16" height="6" aria-hidden>
          <line x1="0" y1="3" x2="16" y2="3" stroke="#8fb3ff" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
        ramalan langkah
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="10" height="8" aria-hidden>
          <path d="M0,0 L10,0 L5,7 Z" fill="#ede8dd" />
        </svg>
        akhir giliran
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="grid place-items-center h-3.5 w-3.5 rounded-full border xp-mono text-[8px]" style={{ borderColor: TONE.warn, color: TONE.warn }}>
          2
        </span>
        ketukan sampai mendarat
      </span>
    </div>
  );

  const footer = dock ? null : phase === 'done' ? (
    <Result pack={pack} s={s} fin={view} onReplay={onReplay} />
  ) : phase === 'run' ? (
    <div className="mx-auto w-full max-w-[560px] h-[58px] flex flex-col items-center justify-center gap-1" aria-live="polite">
      <span className="xp-kicker" style={{ color: TONE.warn }}>
        Waktu berjalan · ketukan {view.beat}/{view.maxMoves}
      </span>
      <div className="flex gap-1.5">
        {Array.from({ length: view.maxMoves }, (_, i) => (
          <span key={i} className="h-1.5 w-8 rounded-full" style={{ background: i < view.beat ? TONE.warn : 'rgba(237,232,221,0.12)', transition: 'background 0.4s' }} />
        ))}
      </div>
    </div>
  ) : (
    <CommitBar ready={ready.ready} hint={ready.hint} label={`Tahan untuk mengakhiri giliran · ${s.moves.length} langkah`} onCommit={commit} note={ready.note} />
  );

  const side =
    phase !== 'plan' ? (
      <Chronicle view={view} phase={phase} />
    ) : inspector ? (
      <div className="mb-side">{inspector}</div>
    ) : (
      <Overview pack={pack} s={s} onPick={pick} focusId={focusId} />
    );

  const body = (
    <>
      <div className={wide ? 'grid gap-5 items-start grid-cols-[minmax(0,1fr)_auto_auto_auto]' : 'grid gap-4'}>
        <AskNote ask={c.ask} target={focusDef ? { label: s.signals[focusId]?.hidden ? '?' : focusDef.label } : null} zone={focusZone} answered={answered} onShow={showAsk} compact={!wide} />
        {instruments}
      </div>
      <div className="mt-2 mb-3">{legend}</div>
      <div className={wide ? 'grid gap-4 items-start grid-cols-[minmax(0,1fr)_312px]' : ''}>
        {board}
        {wide && <div className="min-w-0">{side}</div>}
      </div>
      <div className={`mt-4 grid gap-4 items-start ${wide ? 'grid-cols-[auto_minmax(0,1fr)]' : ''}`} style={{ opacity: planning ? 1 : 0.55, pointerEvents: planning ? 'auto' : 'none', transition: 'opacity 0.4s' }}>
        <Tray pack={pack} s={s} armed={armedTok} onDown={onTokenDown} onKey={onTokenKey} />
        <div className="min-w-0">
          <TurnTrack pack={pack} s={view} ghost={ghost} ghostAction={ghostAct} onUndo={undo} committed={!planning} />
        </div>
      </div>
      {!wide && phase !== 'plan' && <div className="mt-4">{side}</div>}
      {!wide && planning && !sel && (
        <p className="mt-3 flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
          <MousePointerClick className="h-3.5 w-3.5" /> Sentuh benda di papan untuk melihat langkahnya, atau seret token dari baki.
        </p>
      )}

      {/* phones: the inspector is a sheet in the thumb zone */}
      <AnimatePresence>
        {!wide && inspector && (
          <motion.div key={sel} className="mb-sheet xp-scroll" initial={{ y: reduce ? 0 : 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }} role="dialog" aria-label="Benda terpilih">
            {inspector}
          </motion.div>
        )}
      </AnimatePresence>

      {drag && <DragChip token={defOf(pack, drag.token)} x={drag.x} y={drag.y} hot={!!drag.hot} />}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </>
  );

  if (dock) return <div className="w-full">{body}</div>;

  return (
    <ModuleStage
      chip="Papan misi"
      chipTone="warn"
      kicker={pack.kicker}
      title={pack.title}
      prompt={pack.prompt}
      meta={
        <span className="xp-chip">
          Ketukan {view.beat}/{view.maxMoves}
        </span>
      }
      wide
      footer={footer}
    >
      {c.mission && (
        <div className="-mt-2 mb-4 flex items-center gap-2 text-[12.5px]" style={{ color: 'var(--xp-ink-2)' }}>
          <span className="xp-kicker">Misi</span>
          <span>{c.mission}</span>
        </div>
      )}
      {body}
    </ModuleStage>
  );
}

/* ================================================================== */
/* The board itself                                                     */
/* ================================================================== */
function BoardSvg({ pack, view, plan, L, G, night, svgRef, sel, focusId, ghost, ghostAct, targetOn, hot, arming, floats, shake, planning, onPick, keyPick }) {
  const c = pack.content;
  const P = L.portrait;
  const lastMove = plan.moves.at(-1);
  const lastAct = lastMove ? c.actions.find((a) => a.id === lastMove.action_id) : null;
  const freshId = planning && lastMove ? lastMove.on : null;

  const ghostResolved = new Set(ghost ? Object.keys(ghost.signals).filter((id) => plan.signals[id].status === 'open' && (ghost.signals[id].status === 'resolved' || (plan.signals[id].hidden && !ghost.signals[id].hidden))) : []);
  const ghostLands = ghost ? ghost.events.slice(plan.events.length).filter((e) => e.kind === 'land') : [];

  const focusOpen = focusId && view.signals[focusId] ? view.signals[focusId].status === 'open' : !!focusId;
  const focusZoneId = focusId ? zoneOf(pack, view, focusId) : null;
  const focusAt = focusOpen && focusId ? G.targetAt(focusId) : null;

  const actorsSorted = [...c.actors].sort((a, b) => (L.pos[a.id]?.y ?? 0) - (L.pos[b.id]?.y ?? 0));
  const beacons = c.signals.filter((g) => !g.actor_id && L.pos[g.id]);
  const bubbles = c.signals.filter((g) => L.pos[g.id]);
  const placedBy = {};
  for (const p of view.placed) (placedBy[p.on] ??= []).push(p);

  const sigLabel = (g) => (view.signals[g.id]?.hidden ? 'Sinyal belum terbaca' : `${KIND[g.kind]?.label ?? 'sinyal'}: ${g.label}`);

  return (
    <svg ref={svgRef} width={L.W} height={L.H} viewBox={`0 0 ${L.W} ${L.H}`} className={`mb-board ${arming ? 'mb-arming' : ''}`} role="group" aria-label="Papan misi">
      <BoardDefs />
      <Table W={L.W} H={L.H} ground={pack.parameters.ground} night={night} seed={7} zones={L.zones} />

      {/* zones */}
      {c.zones.map((z) => (
        <Lot
          key={z.id}
          id={z.id}
          z={z}
          box={L.zones[z.id]}
          night={night}
          heat={zoneHeat(pack, view, z.id)}
          focus={focusAt && focusZoneId === z.id ? focusAt : null}
          drop={!!targetOn[z.id]}
          dropHot={hot && targetOn[z.id]?.id === hot}
          selected={sel === z.id}
          portrait={P}
          onDown={() => onPick(z.id)}
          onKey={keyPick(z.id)}
        />
      ))}
      {c.zones
        .filter((z) => view.shields[z.id] || (ghostAct?.on === z.id && archOf(ghostAct.verb) === 'shield'))
        .map((z) => {
          const b = L.zones[z.id];
          const g = !view.shields[z.id];
          return <rect key={`zs-${z.id}`} x={b.x + 4} y={b.y + 4} width={b.w - 8} height={b.h - 8} rx="17" fill="rgba(143,179,255,0.06)" stroke="#8fb3ff" strokeOpacity={g ? 0.5 : 0.8} strokeWidth="1.6" strokeDasharray="6 4" pointerEvents="none" className={freshId === z.id ? 'wm-pop' : g ? 'mb-march' : undefined} />;
        })}

      {/* links: what depends on what */}
      {c.links.map((l) => {
        const id = l.id ?? `${l.from}>${l.to}`;
        const st = view.links[id];
        const revealGhost = ghost && st.hidden && !ghost.links[id]?.hidden;
        if (st.hidden && !revealGhost) return null;
        const end = (oid) => {
          const t = typeOf(pack, oid);
          if (t === 'zone') return { x: L.zones[oid].cx, y: L.zones[oid].cy };
          const p = L.pos[oid];
          return p ? { x: p.x, y: p.y - 6 * p.s } : null;
        };
        const a = end(l.from);
        const b = end(l.to);
        if (!a || !b) return null;
        const risky = [l.from, l.to].some((oid) => typeOf(pack, oid) === 'actor' && actorState(pack, view, oid) !== 'ok');
        const fresh = lastAct?.reveals?.includes(id) && planning;
        return (
          <g key={id} opacity={revealGhost ? 0.45 : 1}>
            <Link a={a} b={b} label={revealGhost ? '?' : l.label} state={st.cut ? 'cut' : risky ? 'risk' : 'ok'} fresh={fresh} night={night} portrait={P} />
          </g>
        );
      })}

      {/* beacons for zone-level signals */}
      {beacons.map((g) => {
        const p = L.pos[g.id];
        return (
          <g key={`b-${g.id}`} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
            <Beacon g={g} st={view.signals[g.id]} night={night} />
            <rect x="-18" y="-42" width="36" height="48" fill="transparent" className="mb-hit" tabIndex={-1} onClick={() => onPick(g.id)} aria-hidden />
          </g>
        );
      })}

      {/* actors */}
      {actorsSorted.map((a) => {
        const p = L.pos[a.id];
        if (!p) return null;
        const state = actorState(pack, view, a.id);
        const shielded = !!view.shields[a.id];
        const gShield = ghostAct?.on === a.id && archOf(ghostAct.verb) === 'shield' && !shielded;
        const zoneName = (zid) => c.zones.find((z) => z.id === zid)?.label;
        let stat = P || p.tight ? null : a.role;
        let tone = null;
        if (state === 'down') (stat = 'lumpuh'), (tone = 'bad');
        else if (shielded) (stat = 'dilindungi'), (tone = 'info');
        else if (state === 'strained') (stat = P || p.tight ? 'tertekan' : `tertekan · ${a.role ?? ''}`), (tone = 'warn');
        let gtext = null;
        if (ghostAct?.on === a.id) gtext = ghostAct.move_to ? `→ ${short(zoneName(ghostAct.move_to), p.tight ? 10 : 14)}` : gShield ? '→ dilindungi' : null;
        const isSel = sel === a.id;
        return (
          <g key={a.id} className={shake === a.id ? 'mb-shake' : undefined}>
            <g transform={`translate(${p.x} ${p.y})`}>
              {isSel && <ellipse cx="0" cy="2" rx={38 * p.s} ry={11 * p.s} fill="rgba(255,255,255,0.06)" stroke="#ffffff" strokeWidth="1.6" strokeDasharray="5 4" className="mb-march" />}
              <g transform={`scale(${p.s})`}>
                <ActorSkin skin={a.skin} side={a.side} state={state} night={night} shielded={shielded} />
                {(shielded || gShield) && (
                  <g opacity={gShield ? 0.55 : 1}>
                    <ShieldDome r={40} fresh={freshId === a.id} />
                  </g>
                )}
              </g>
              <Plate y={18 * Math.max(0.85, p.s) + 2} name={P ? short(a.label, 13) : a.label} stat={stat} tone={tone} ghost={gtext} small={P} />
            </g>
            <g transform={`translate(${p.x} ${p.y}) scale(${p.s})`}>
              <rect
                x="-38"
                y="-74"
                width="76"
                height="104"
                rx="10"
                fill="transparent"
                className="mb-hit"
                data-obj={a.id}
                tabIndex={planning ? 0 : -1}
                role="button"
                aria-label={`${a.label}${a.role ? `, ${a.role}` : ''}${state === 'down' ? ', lumpuh' : state === 'strained' ? ', tertekan' : ''}${targetOn[a.id] ? ', sasaran token' : ''}`}
                aria-pressed={isSel}
                onClick={() => onPick(a.id)}
                onKeyDown={keyPick(a.id)}
              />
            </g>
          </g>
        );
      })}

      {/* tokens placed on the board */}
      {Object.entries(placedBy).map(([on, list]) => {
        const at = G.chipAt(on);
        if (!at) return null;
        return (
          <g key={`chip-${on}`} transform={`translate(${at.x} ${at.y})`} pointerEvents="none">
            {list.map((p, i) => (
              <Chip key={i} token={defOf(pack, p.token)} n={i} fresh={planning && p.beat === plan.beat && i === list.length - 1} />
            ))}
          </g>
        );
      })}

      {/* verb markers: raised, cut, held */}
      {[...Object.keys(view.raised).map((id) => ['raise', id]), ...Object.keys(view.cuts).filter((id) => !view.links[id]).map((id) => ['cut', id]), ...Object.keys(view.holds).map((id) => ['hold', id])].map(([arch, id]) => {
        const at = G.targetAt(id);
        if (!at) return null;
        return (
          <g key={`${arch}-${id}`} transform={`translate(${at.x - (at.r || 26) - 4} ${at.y - 4})`}>
            <VerbBadge arch={arch} fresh={freshId === id} extra={arch === 'hold' ? `+${view.holds[id]}` : null} />
          </g>
        );
      })}

      {/* signals as bubbles */}
      {bubbles.map((g) => {
        const b = G.bubbleAt(g.id);
        const st = view.signals[g.id];
        const left = st.status === 'open' && st.eta != null && !st.hidden ? Math.max(0, st.eta - view.beat) : null;
        const isFocus = g.id === focusId && st.status === 'open';
        const isSel = sel === g.id;
        return (
          <g key={`s-${g.id}`} transform={`translate(${b.x} ${b.y})`} className={shake === g.id ? 'mb-shake' : undefined}>
            {isSel && <circle cy={-15 * b.s} r={27 * b.s} fill="rgba(255,255,255,0.05)" stroke="#ffffff" strokeWidth="1.6" strokeDasharray="5 4" className="mb-march" />}
            <Bubble g={g} st={st} focus={isFocus} ghost={ghostResolved.has(g.id)} size={b.s} eta={left} />
            <circle
              cy={-15 * b.s}
              r={19 * b.s}
              fill="transparent"
              className="mb-hit"
              data-obj={g.id}
              tabIndex={planning ? 0 : -1}
              role="button"
              aria-label={`${sigLabel(g)}${left != null ? `, mendarat dalam ${left} ketukan` : ''}${isFocus ? ', yang diminta sekarang' : ''}${targetOn[g.id] ? ', sasaran token' : ''}`}
              aria-pressed={isSel}
              onClick={() => onPick(g.id)}
              onKeyDown={keyPick(g.id)}
            />
          </g>
        );
      })}

      {/* the ask: a small cream tag over the object it is about */}
      {focusAt && planning && (
        <g transform={`translate(${focusAt.x} ${focusAt.y - (focusAt.r || 30) - 14})`} pointerEvents="none">
          <g className="mb-tag">
            <rect x="-30" y="-11" width="60" height="16" rx="8" fill="#ece6d8" stroke="#ff5b1f" strokeWidth="1.2" />
            <text y="1" textAnchor="middle" className="mod-mono" fontSize="8.5" fontWeight="700" letterSpacing="1.4" fill="#b5431b">
              DIMINTA
            </text>
            <path d="M-4,5 L0,10 L4,5 Z" fill="#ff5b1f" />
          </g>
        </g>
      )}

      {/* ghost: where a move would take an actor */}
      {ghostAct?.move_to && typeOf(pack, ghostAct.on) === 'actor' && L.pos[ghostAct.on] && L.zones[ghostAct.move_to] && (() => {
        const p = L.pos[ghostAct.on];
        const z = L.zones[ghostAct.move_to];
        const tx = z.cx;
        const ty = z.y + z.h - 52;
        const my = Math.min(p.y, ty) - 60;
        return (
          <g pointerEvents="none">
            <path d={`M${p.x},${p.y - 10} Q${(p.x + tx) / 2},${my} ${tx},${ty - 6}`} stroke="#8fb3ff" strokeWidth="2" fill="none" strokeDasharray="5 5" className="mb-march" />
            <ellipse cx={tx} cy={ty} rx="30" ry="8" fill="rgba(143,179,255,0.12)" stroke="#8fb3ff" strokeDasharray="4 3" />
            <circle cx={tx} cy={ty - 6} r="4" fill="#8fb3ff" />
          </g>
        );
      })()}

      {/* ghost: what time passing would land if you do this */}
      {ghostLands.map((e) => {
        const at = G.targetAt(e.id);
        if (!at) return null;
        return (
          <g key={`gl-${e.id}`} transform={`translate(${at.x} ${at.y})`} pointerEvents="none">
            <circle r={(at.r || 26) + 6} fill="rgba(255,91,31,0.08)" stroke="#ff5b1f" strokeWidth="1.8" strokeDasharray="4 3" className="mb-march" />
            <text y={-(at.r || 26) - 10} textAnchor="middle" className="mod-mono" fontSize="9.5" fontWeight="700" fill="#ff5b1f" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
              akan mendarat
            </text>
          </g>
        );
      })}

      {/* drop targets while a token is in hand */}
      {Object.values(targetOn)
        .filter((a) => typeOf(pack, a.on) !== 'zone')
        .map((a) => {
          const at = G.targetAt(a.on);
          if (!at) return null;
          const isHot = hot === a.id;
          return (
            <g key={`t-${a.id}`} transform={`translate(${at.x} ${at.y})`} pointerEvents="none">
              <circle r={(at.r || 26) + (isHot ? 8 : 4)} fill={isHot ? 'rgba(240,195,90,0.18)' : 'rgba(240,195,90,0.05)'} stroke="#f0c35a" strokeWidth={isHot ? 2.4 : 1.6} strokeDasharray={isHot ? undefined : '6 5'} className={isHot ? undefined : 'mb-march'} />
              {isHot && (
                <text y={(at.r || 26) + 22} textAnchor="middle" fontSize="11" fontWeight="700" fill="#f0c35a" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.9)', strokeWidth: 3.5 }}>
                  {a.label}
                </text>
              )}
            </g>
          );
        })}

      {/* rising deltas */}
      {floats.map((f) => (
        <g key={f.key} transform={`translate(${f.x} ${f.y})`} pointerEvents="none">
          <g className="mb-rise">
            {f.lines.map((d, i) => (
              <text
                key={i}
                y={i * 14 - (f.lines.length - 1) * 14}
                textAnchor="middle"
                className="mod-mono"
                fontSize={i === 0 ? 12 : 11}
                fontWeight="700"
                fill={f.tone === 'dim' ? 'rgba(237,232,221,0.6)' : f.tone === 'bad' && i === 0 ? '#ff5b1f' : d.good ? '#62ffb6' : '#ff8a5c'}
                style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.9)', strokeWidth: 3.5 }}
              >
                {d.text}
              </text>
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

/* ── the token in the finger ───────────────────────────────────────── */
function DragChip({ token, x, y, hot }) {
  const I = glyph(token?.glyph);
  return (
    <div className="mb-float" style={{ left: 0, top: 0, transform: `translate(${x - 24}px, ${y - 30}px) scale(${hot ? 1.12 : 1})` }} aria-hidden>
      <div className="grid place-items-center h-12 w-12 rounded-full" style={{ background: '#ece6d8', color: '#1a1915', boxShadow: `0 18px 30px -8px rgba(0,0,0,0.75), inset 0 0 0 3px ${hot ? '#f0c35a' : 'rgba(26,25,21,0.18)'}`, transition: 'box-shadow 0.15s' }}>
        <I className="h-5 w-5" />
      </div>
      <div className="mt-1 text-center xp-mono text-[10px] font-semibold whitespace-nowrap" style={{ color: hot ? '#f0c35a' : 'var(--xp-ink-2)', textShadow: '0 1px 3px #000' }}>
        {token?.label}
      </div>
    </div>
  );
}

/* ── side panel when nothing is selected: the situation at a glance ── */
function Overview({ pack, s, onPick, focusId }) {
  const c = pack.content;
  const open = c.signals
    .filter((g) => s.signals[g.id].status === 'open')
    .sort((a, b) => (b.id === focusId) - (a.id === focusId) || (b.severity ?? 1) - (a.severity ?? 1));
  return (
    <div className="mb-side">
      <div className="xp-kicker">Situasi di papan</div>
      <p className="mt-1 text-[12.5px] leading-snug" style={{ color: 'var(--xp-ink-3)' }}>
        Sentuh benda di papan — hanya langkah yang dimungkinkan benda itu yang muncul.
      </p>
      <ul className="mt-3 grid gap-1.5">
        {open.map((g) => {
          const st = s.signals[g.id];
          const tone = TONE[signalTone(g, st)];
          const I = st.hidden ? KIND.clue.I : KIND[g.kind]?.I;
          const left = st.eta != null && !st.hidden ? Math.max(0, st.eta - s.beat) : null;
          const zone = c.zones.find((z) => z.id === zoneOf(pack, s, g.id));
          return (
            <li key={g.id}>
              <button type="button" onClick={() => onPick(g.id)} className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left border" style={{ borderColor: g.id === focusId ? 'rgba(255,91,31,0.45)' : 'var(--xp-line)', background: 'rgba(237,232,221,0.025)' }}>
                <span className="grid place-items-center h-7 w-7 rounded-full flex-none" style={{ background: '#ece6d8', border: `1.5px solid ${tone}` }}>
                  {I && <I className="h-3.5 w-3.5" style={{ color: tone === TONE.warn ? '#b07800' : tone === TONE.gold ? '#a8781a' : tone === TONE.info ? '#3b63c4' : tone }} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-semibold leading-tight truncate">{st.hidden ? 'Belum terbaca' : g.label}</span>
                  <span className="block xp-mono text-[9.5px] mt-0.5 truncate" style={{ color: 'var(--xp-ink-3)' }}>
                    {zone?.label}
                    {g.id === focusId ? ' · diminta' : ''}
                  </span>
                </span>
                {left != null && (
                  <span className="xp-mono text-[10px] flex-none" style={{ color: left <= 1 ? TONE.bad : TONE.warn }}>
                    {left} ktk
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── after commit: what happened, beat by beat ─────────────────────── */
function Chronicle({ view, phase }) {
  return (
    <div className="mb-side" aria-live="polite">
      <div className="xp-kicker" style={{ color: phase === 'run' ? TONE.warn : undefined }}>
        {phase === 'run' ? 'Waktu berjalan…' : 'Kronik giliran'}
      </div>
      <ol className="mt-2 grid gap-1.5">
        {view.events.map((e, i) => (
          <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2 text-[12.5px] leading-snug">
            <span className="xp-mono text-[10px] mt-0.5 w-5 flex-none" style={{ color: 'var(--xp-ink-4)' }}>
              {e.beat}
            </span>
            <span style={{ color: e.kind === 'land' ? TONE.bad : e.kind === 'missed' ? 'var(--xp-ink-3)' : 'var(--xp-ink)' }}>{e.text}</span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/* ── footer after the decision lands ───────────────────────────────── */
function Result({ pack, s, fin, onReplay }) {
  const obj = objectivesOf(pack, s);
  return (
    <motion.div className="mx-auto w-full max-w-[920px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">Giliran diputuskan · {s.moves.length} langkah</div>
        <div className="mt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
          {pack.content.pressure.map((d) => {
            const a = d.value ?? 0;
            const b = fin.pressure[d.id];
            const good = d.better === 'high' ? b >= a : b <= a;
            return (
              <span key={d.id} className="xp-chip wm-pop" style={{ color: good ? 'var(--xp-stable)' : 'var(--xp-signal)', borderColor: good ? 'rgba(98,255,182,0.35)' : 'rgba(255,91,31,0.4)' }}>
                {d.short ?? d.label} {a} → {b}
              </span>
            );
          })}
          {obj.map((o) => (
            <span key={o.id} className="xp-chip normal-case tracking-normal" style={{ color: o.ok ? 'var(--xp-stable)' : 'var(--xp-ink-3)' }}>
              {o.ok ? '✓' : '✕'} {o.label}
            </span>
          ))}
        </div>
      </div>
      {onReplay && (
        <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
          <RotateCcw className="h-3.5 w-3.5" /> Main lagi
        </button>
      )}
    </motion.div>
  );
}
