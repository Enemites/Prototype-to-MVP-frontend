// PLATFORM · Manual Assignment — "Papan Regu".
//
// actors + assignables -> assign / reassign / swap / split -> validate workload and constraints,
// as a crew board on the warm table:
//   lift    (tap a token, or start dragging it)   → every station shows whether it fits
//   place   (tap a station, or drop on it)        → the token lands in that tray, the load
//            tube fills, the lamp and the fairness level react at once
//   swap    (lift a token, tap / drop on a token of another station) → both trade places
//   split   (lift a splittable token, "Bagi dua") → two halves you can give to two people;
//            halves that meet again become one
//   return  (drop on the rack / "Ke rak")         → unassigned again
//   lock    (hold)                                → stamp, every station reacts
// Hovering a target with a lifted token previews the move: ghost blocks in the tubes,
// ghost bars on the skyline and the fairness figure before → after.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Hand, RotateCcw, Scissors, Undo2, X, AlertTriangle, Lock } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, derive, tryMove, trySplit, actionData, fmt, fairnessWord } from './model';
import { Token, Medallion, LoadTube, FitBadge, Hud } from './Parts';
import './manual-assignment.css';

function useMQ(q) {
  const [v, setV] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return;
    const f = () => setV(mq.matches);
    f();
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, [q]);
  return v;
}

const keyAt = (x, y) => document.elementFromPoint(x, y)?.closest?.('[data-drop]')?.dataset.drop ?? null;

export default function ManualAssignmentSurface({ pack, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const reduce = useReducedMotion();
  const dock = mode === 'dock';
  const wide = useMQ('(min-width: 768px)');
  const fine = useMQ('(pointer: fine)');
  const [pieces, setPieces] = useState(m.initial);
  const [counts, setCounts] = useState({ swaps: 0, reassigns: 0, moves: 0 });
  const [held, setHeld] = useState(null);
  const [hover, setHover] = useState(null);
  const [drag, setDrag] = useState(null);
  const [shake, setShake] = useState(null);
  const [landed, setLanded] = useState(false);
  const [story, setStory] = useState(null);
  const press = useRef(null);
  const suppress = useRef(false);
  const viaDrag = useRef(null);
  const live = useRef({ pieces, held, landed });
  live.current = { pieces, held, landed };

  const d = useMemo(() => derive(m, pieces), [m, pieces]);
  useEffect(() => {
    if (!story) return undefined;
    const t = setTimeout(() => setStory(null), 3200);
    return () => clearTimeout(t);
  }, [story]);
  const pieceOf = useCallback((pid) => live.current.pieces.find((x) => x.pid === pid), []);
  const activePid = drag?.pid ?? held;
  // phones: with a task in hand the board folds to one row per person, so every
  // place it could go is in view at once
  const boardRef = useRef(null);
  useEffect(() => {
    if (held && !wide) boardRef.current?.scrollIntoView({ block: 'nearest' });
  }, [held, wide]);
  const active = activePid ? pieces.find((x) => x.pid === activePid) : null;

  /* ── feedback ─────────────────────────────────────────────────── */
  const reject = useCallback((where, text) => {
    sfx.thud?.();
    haptic([10, 30, 10]);
    setShake(where ?? 'pool');
    setStory({ text: `Tidak bisa: ${text}`, tone: 'bad' });
    setTimeout(() => setShake((s) => (s === (where ?? 'pool') ? null : s)), 450);
  }, []);

  const tell = useCallback(
    (res, before, after) => {
      const t = m.task[res.piece.aid];
      const A = (id) => m.actor[id];
      const fb = before.fairness == null ? null : Math.round(before.fairness * 100);
      const fa = after.fairness == null ? null : Math.round(after.fairness * 100);
      const fTxt = fb != null && fa != null && fb !== fa ? `. Kerataan ${fb}% ke ${fa}%` : '';
      let text;
      if (res.kind === 'swap') text = `Tukar: ${t.label} ⇄ ${m.task[res.other.aid].label} (${A(res.from).name} ↔ ${A(res.to).name})`;
      else if (res.kind === 'unassign') text = `${t.label} kembali ke rak`;
      else {
        const s = after.stats[res.to];
        const cap = A(res.to).capacity;
        text = `${t.label} → ${A(res.to).name}${res.kind === 'reassign' ? ` (dari ${A(res.from).name})` : ''} · ${fmt(s.load)}/${fmt(cap)} ${m.unit}${s.status === 'over' ? ` · kelebihan +${fmt(s.load - cap)}` : ''}`;
      }
      if (res.merged) text += ' · bagiannya menyatu lagi';
      const newOver = after.over.filter((id) => !before.over.includes(id));
      const newSoft = after.violations.filter((v) => !v.hard && !before.violations.some((b) => b.rule === v.rule && b.actor_id === v.actor_id && b.assignable_ids.join() === v.assignable_ids.join()));
      if (newSoft.length) text += ` · ⚠ ${newSoft[0].reason}`;
      setStory({ text: text + fTxt, tone: newOver.length ? 'bad' : newSoft.length ? 'warn' : after.fairness != null && before.fairness != null && after.fairness > before.fairness + 0.005 ? 'good' : 'info' });
      return newOver.length > 0;
    },
    [m]
  );

  const doMove = useCallback(
    (pid, target, fromDrag) => {
      if (live.current.landed || !target) return false;
      const cur = live.current.pieces;
      const res = tryMove(m, cur, pid, target);
      if (!res) return false;
      if (res.reject) {
        reject(res.actor ?? 'pool', res.reject);
        return false;
      }
      const before = derive(m, cur);
      const after = derive(m, res.next);
      if (fromDrag) {
        viaDrag.current = pid;
        setTimeout(() => (viaDrag.current = null), 450);
      }
      setPieces(res.next);
      setHeld(null);
      setHover(null);
      setCounts((c) => ({ swaps: c.swaps + (res.kind === 'swap' ? 1 : 0), reassigns: c.reassigns + (res.kind === 'reassign' ? 1 : 0), moves: c.moves + 1 }));
      if (res.kind === 'swap') {
        sfx.swipe();
        haptic([6, 30, 6]);
      } else {
        sfx.drop();
        haptic(8);
      }
      if (res.merged) setTimeout(() => sfx.up(), 90);
      const alarm = tell(res, before, after);
      if (alarm) setTimeout(() => sfx.alarm(), 160);
      return true;
    },
    [m, reject, tell]
  );

  const lift = useCallback(
    (pid) => {
      const p = pieceOf(pid);
      if (!p) return;
      if (m.locked.has(p.aid)) return reject(p.at ?? 'pool', `${m.task[p.aid].label} sudah dikunci di tempatnya`);
      setHeld(pid);
      sfx.lift();
      haptic(6);
      const t = m.task[p.aid];
      setStory({ text: `Diangkat: ${t.label} · ${fmt(p.load)} ${m.unit}${t.hint ? `: ${t.hint}` : ''}`, tone: 'info' });
    },
    [m, pieceOf, reject]
  );

  const split = useCallback(() => {
    const pid = live.current.held;
    if (!pid || live.current.landed) return;
    const res = trySplit(m, live.current.pieces, pid);
    if (!res) return;
    if (res.reject) return reject(pieceOf(pid)?.at ?? 'pool', res.reject);
    setPieces(res.next);
    setHeld(res.newPid);
    sfx.spark();
    haptic([6, 20, 6]);
    setStory({ text: `${m.task[pieceOf(pid).aid].label} dibagi dua · ${fmt(res.half)} + ${fmt(res.half)} ${m.unit}. Satu bagian sedang diangkat.`, tone: 'info' });
  }, [m, pieceOf, reject]);

  /* ── tap grammar ──────────────────────────────────────────────── */
  const tapTarget = (heldP, tapped) => {
    if (!tapped.at || tapped.at === heldP.at) return null; // → lift the tapped one instead
    if (!heldP.at) return { type: 'actor', id: tapped.at };
    return { type: 'piece', pid: tapped.pid };
  };

  const onTokenTap = (e, pid) => {
    e.stopPropagation();
    if (suppress.current || live.current.landed) return;
    const h = live.current.held;
    if (!h) return lift(pid);
    if (h === pid) {
      setHeld(null);
      sfx.drop();
      setStory({ text: 'Diletakkan kembali.', tone: 'info' });
      return;
    }
    const tg = tapTarget(pieceOf(h), pieceOf(pid));
    if (!tg) return lift(pid);
    doMove(h, tg);
  };

  const onActorTap = (aid) => {
    if (suppress.current || live.current.landed) return;
    const h = live.current.held;
    if (h) {
      if (pieceOf(h)?.at === aid) {
        setHeld(null);
        return;
      }
      doMove(h, { type: 'actor', id: aid });
      return;
    }
    // nothing in hand: touching someone takes the task that is the problem there,
    // or their heaviest one, so a touch always moves the work along
    const mine = live.current.pieces.filter((x) => x.at === aid && !m.locked.has(x.aid));
    const bad = (d.stats[aid].violations ?? []).flatMap((v) => v.assignable_ids);
    const pick = mine.find((x) => bad.includes(x.aid)) ?? [...mine].sort((x, y) => y.load - x.load)[0];
    if (pick) lift(pick.pid);
    else reject(aid, live.current.pieces.some((x) => x.at === aid) ? 'tugasnya sudah dikunci' : `${m.actor[aid].name} belum memegang apa pun`);
  };

  const onPoolTap = (e) => {
    if (e.target.closest?.('[data-drop^="piece:"]') || suppress.current) return;
    const h = live.current.held;
    if (h && pieceOf(h)?.at) doMove(h, { type: 'pool' });
  };

  /* ── drag ─────────────────────────────────────────────────────── */
  const onDown = (e, pid, from) => {
    if (live.current.landed) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { pid, from, x0: e.clientX, y0: e.clientY, r, id: e.pointerId, el: e.currentTarget, touch: e.pointerType !== 'mouse', dragging: false };
  };

  useEffect(() => {
    const move = (e) => {
      const p = press.current;
      if (!p) {
        // a lifted token follows the mouse as a preview (desktop)
        if (live.current.held && e.pointerType === 'mouse') {
          const k = keyAt(e.clientX, e.clientY);
          setHover((h) => (h === k ? h : k));
        }
        return;
      }
      if (e.pointerId !== p.id) return;
      const dx = e.clientX - p.x0;
      const dy = e.clientY - p.y0;
      if (!p.dragging) {
        if (Math.hypot(dx, dy) < 8) return;
        if (p.touch && (p.from === 'tray' || Math.abs(dx) > Math.abs(dy))) {
          press.current = null; // touch: trays scroll the page, the rack scrolls sideways — tap to lift there
          return;
        }
        const piece = pieceOf(p.pid);
        if (piece && m.locked.has(piece.aid)) {
          press.current = null;
          reject(piece.at ?? 'pool', `${m.task[piece.aid].label} sudah dikunci di tempatnya`);
          return;
        }
        p.dragging = true;
        try {
          p.el.setPointerCapture?.(p.id);
        } catch {
          /* best-effort */
        }
        setHeld(null);
        sfx.lift();
      }
      e.preventDefault?.();
      setDrag({ pid: p.pid, x: e.clientX - (p.x0 - p.r.left), y: e.clientY - (p.y0 - p.r.top), w: p.r.width, h: p.r.height, tilt: Math.max(-5, Math.min(5, dx / 30)) });
      const k = keyAt(e.clientX, e.clientY);
      setHover((h) => (h === k ? h : k));
    };
    const end = (e, cancelled) => {
      const p = press.current;
      if (!p || e.pointerId !== p.id) return;
      press.current = null;
      if (!p.dragging) return;
      suppress.current = true;
      setTimeout(() => (suppress.current = false), 0);
      setDrag(null);
      setHover(null);
      if (cancelled) return;
      const tg = parseKey(keyAt(e.clientX, e.clientY));
      if (!tg || !doMove(p.pid, tg, true)) sfx.drop();
    };
    const up = (e) => end(e, false);
    const cancel = (e) => end(e, true);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  });

  /* ── keyboard: 1–9 place on station n, 0 to the rack, S split, Esc drop ── */
  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || live.current.landed) return;
      const h = live.current.held;
      if (!h) return;
      const n = Number(e.key);
      if (e.key >= '1' && e.key <= '9' && n <= m.actors.length) {
        e.preventDefault();
        doMove(h, { type: 'actor', id: m.actors[n - 1].id });
      } else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        if (pieceOf(h)?.at) doMove(h, { type: 'pool' });
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        split();
      } else if (e.key === 'Escape') {
        setHeld(null);
        sfx.drop();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [m, doMove, split, pieceOf]);

  /* ── preview of the hovered target ────────────────────────────── */
  const parseKey = (k) => {
    if (!k) return null;
    if (k === 'pool') return { type: 'pool' };
    const [kind, id] = k.split(':');
    if (kind === 'actor') return { type: 'actor', id };
    if (kind === 'piece') return { type: 'piece', pid: id };
    return null;
  };
  const preview = useMemo(() => {
    if (!active || !hover || landed) return null;
    let tg = parseKey(hover);
    if (tg?.type === 'piece' && !drag) {
      const q = pieces.find((x) => x.pid === tg.pid);
      tg = q ? tapTarget(active, q) : null;
    }
    const res = tg ? tryMove(m, pieces, active.pid, tg) : null;
    if (!res || res.reject) return null;
    return { res, d: derive(m, res.next) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, hover, drag, pieces, m, landed]);
  const pv = preview?.d ?? null;

  const fits = useMemo(() => {
    if (!active || landed) return null;
    const out = {};
    for (const a of m.actors) {
      if (active.at === a.id) {
        out[a.id] = { kind: 'home' };
        continue;
      }
      const res = tryMove(m, pieces, active.pid, { type: 'actor', id: a.id });
      if (!res) continue;
      if (res.reject) {
        out[a.id] = { kind: 'reject', text: res.reject };
        continue;
      }
      const s = derive(m, res.next).stats[a.id];
      const soft = s.violations.find((v) => !v.hard && v.assignable_ids.includes(active.aid));
      out[a.id] = { kind: s.status === 'over' ? 'over' : s.status === 'full' ? 'full' : 'ok', load: s.load, soft: soft?.reason };
    }
    return out;
  }, [active, pieces, m, landed]);

  /* ── outputs ──────────────────────────────────────────────────── */
  useEffect(() => {
    if (!dock && !onChange) return;
    onChange?.({ ...actionData(m, pieces, counts, true), ...(d.ready ? {} : { partial: true }) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pieces, counts]);
  useEffect(() => {
    if (!onPreview) return;
    onPreview(preview ? actionData(m, preview.res.next, counts, false) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);

  const commit = () => {
    if (landed || !d.ready) return;
    setLanded(true);
    setHeld(null);
    setHover(null);
    setTimeout(() => sfx.stamp?.(), 140);
    haptic([14, 50, 24]);
    const used = m.actors.filter((a) => d.stats[a.id].load > 0).length;
    setStory({ text: `Penugasan dikunci · ${pieces.filter((p) => p.at).length} tugas di ${used} pemegang · keadilan ${d.fairness == null ? '—' : `${Math.round(d.fairness * 100)}%`}`, tone: d.over.length ? 'bad' : 'good' });
    const out = {
      module_type: 'manual_assignment',
      feature_type: 'manual_assignment',
      action_data: actionData(m, pieces, counts, true),
      captured_at: new Date().toISOString(),
    };
    setTimeout(() => onComplete?.(out), 260);
  };

  /* ── render ───────────────────────────────────────────────────── */
  const compact = dock || !wide;
  const n = m.actors.length;
  const cols = !wide ? 1 : dock ? Math.min(n, 4) : n <= 5 ? n : n === 6 ? 3 : 4;
  const where = (p) => (p.at ? `dipegang ${m.actor[p.at].name}` : 'di rak, belum dibagi');
  const tokenWarn = (p) => {
    if (!p.at) return null;
    const vs = d.stats[p.at].violations.filter((v) => v.assignable_ids.includes(p.aid));
    return vs.some((v) => v.hard) ? 'hard' : vs.length ? 'soft' : null;
  };
  const tokenProps = (p, chip) => ({
    m,
    p,
    chip,
    held: held === p.pid,
    swapHint: !!active && !drag && active.at && p.at && p.at !== active.at,
    warn: tokenWarn(p),
    dragging: drag?.pid === p.pid,
    skipLayout: viaDrag.current === p.pid,
    reduce,
    landed,
    where: where(p),
    onDown: (e) => onDown(e, p.pid, chip ? 'pool' : 'tray'),
    onTap: (e) => onTokenTap(e, p.pid),
  });

  const board = (
    <div ref={boardRef} data-picking={(compact && !!held) || undefined} className={`ma-board grid ${compact ? 'gap-2.5' : 'gap-3'}`} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {m.actors.map((a, i) => (
        <Station
          key={a.id}
          a={a}
          i={i}
          m={m}
          st={d.stats[a.id]}
          pvSt={pv ? pv.stats[a.id] : null}
          fit={fits?.[a.id]}
          hot={!!hover && (hover === `actor:${a.id}` || (preview && (preview.res.to === a.id || preview.res.from === a.id)))}
          shake={shake === a.id}
          compact={compact}
          landed={landed}
          lifting={!!active}
          showKey={fine && !!held && i < 9}
          onTap={() => onActorTap(a.id)}
        >
          {d.stats[a.id].pieces.map((p) => (
            <Token key={p.pid} {...tokenProps(p, false)} />
          ))}
        </Station>
      ))}
    </div>
  );

  const heldP = held ? pieces.find((x) => x.pid === held) : null;
  const heldT = heldP ? m.task[heldP.aid] : null;
  const canSplit = !!heldT && heldT.splittable > 0 && pieces.filter((x) => x.aid === heldT.id).length < heldT.splittable && heldP.load / 2 >= 0.5;
  const rack = (
    <div data-drop="pool" className={`ma-rack ${shake === 'pool' ? 'ma-shake' : ''}`} data-hot={hover === 'pool' && active?.at ? 'true' : 'false'} onClick={onPoolTap} data-testid="ma-rack">
      <div className="flex items-center gap-2 min-h-[30px] flex-wrap">
        {heldP && !landed ? (
          <div className="flex items-center gap-1.5 flex-wrap w-full">
            <span className="xp-chip" style={{ color: 'var(--xp-info)', borderColor: 'rgba(143,179,255,0.45)' }}>
              <Hand className="h-3 w-3" aria-hidden /> {heldT.label} · {fmt(heldP.load)} {m.unit}
            </span>
            {canSplit && (
              <button type="button" className="xp-chip ma-act" onClick={(e) => (e.stopPropagation(), split())} data-testid="ma-split">
                <Scissors className="h-3 w-3" aria-hidden /> Bagi dua
              </button>
            )}
            {heldP.at && (
              <button type="button" className="xp-chip ma-act" onClick={(e) => (e.stopPropagation(), doMove(held, { type: 'pool' }))}>
                <Undo2 className="h-3 w-3" aria-hidden /> Ke rak
              </button>
            )}
            <button type="button" className="xp-chip ma-act" onClick={(e) => (e.stopPropagation(), setHeld(null))} aria-label="Batal mengangkat">
              <X className="h-3 w-3" aria-hidden />
            </button>
            <span className="ma-hint ml-auto hidden sm:inline">{heldP.at ? 'Ketuk orang untuk memindahkan, atau tugas lain untuk menukar' : 'Ketuk orang yang akan memegangnya'}</span>
          </div>
        ) : (
          <>
            <span className="ma-zone">{d.pool.length ? `${d.pool.length} tugas belum ada yang pegang` : 'Semua tugas sudah ada yang pegang'}</span>
          </>
        )}
      </div>
      <div className={`mt-1.5 ${compact ? 'flex gap-2 overflow-x-auto xp-noscroll pb-1 -mx-1 px-1' : 'flex flex-wrap gap-2'} min-h-[38px]`} role="list" aria-label="Belum dibagi">
        {d.pool.map((p) => (
          <div role="listitem" key={p.pid} className={compact ? 'flex-none w-[168px]' : 'w-[188px]'}>
            <Token {...tokenProps(p, true)} />
          </div>
        ))}
        {d.pool.length === 0 && <span className="ma-hint self-center">{active?.at ? 'lepas di sini untuk mengembalikan ke rak' : 'Ketuk tugas mana pun untuk memindahkannya.'}</span>}
      </div>
    </div>
  );

  // the commit bar says what is missing; this line only answers what was just done
  // what a move did is seen on the board; only a refusal needs its reason read
  const refused = story?.text.startsWith('Tidak bisa');
  const ticker = story && (
    <div className={refused ? 'ma-ticker' : 'sr-only'} data-tone={story.tone ?? 'info'} aria-live="polite">
      {story.text}
    </div>
  );

  const float = drag && pieceOf(drag.pid) && (
    <div className="ma-float" style={{ width: drag.w, height: drag.h, transform: `translate(${drag.x}px, ${drag.y}px) rotate(${drag.tilt}deg) scale(1.05)` }} aria-hidden>
      <div className="xp-paper ma-token h-full" style={{ boxShadow: '0 24px 40px -10px rgba(0,0,0,0.85)' }}>
        <span className="min-w-0 flex-1 truncate">{m.task[pieceOf(drag.pid).aid].label}</span>
        <span className="ma-weight xp-mono">{fmt(pieceOf(drag.pid).load)}</span>
      </div>
    </div>
  );

  if (dock) {
    return (
      <div className="w-full grid gap-2.5">
        <Hud m={m} d={d} pv={pv} compact />
        {board}
        {rack}
        {ticker}
        {float}
      </div>
    );
  }

  const hint = d.hard.length ? 'Pindahkan yang bertanda oranye' : m.requireAll && d.pool.length ? `Bagi ${d.pool.length} tugas lagi` : !m.allowOverload && d.over.length ? `Kurangi beban ${d.over.map((id) => m.actor[id].name).join(', ')}` : 'Bagi minimal satu tugas';
  const softN = d.violations.length - d.hard.length;
  const note = d.ready && (d.over.length || softN) ? [d.over.length ? `${d.over.length} kelebihan beban` : null, softN ? `${softN} risiko` : null].filter(Boolean).join(' · ') + '. Tetap bisa dikunci' : null;
  const commitBar = landed ? (
    <Landed m={m} d={d} counts={counts} onReplay={onReplay} />
  ) : (
    <CommitBar ready={d.ready} hint={hint} label="Pakai pembagian ini" onCommit={commit} note={note} />
  );

  return (
    <ModuleStage
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      wide
      footer={
        compact ? (
          <div className="relative grid gap-2.5 grid-cols-[minmax(0,1fr)]">
            {!landed && ticker}
            {!landed && rack}
            {commitBar}
          </div>
        ) : (
          <div className="relative">
            {!landed && ticker}
            {commitBar}
          </div>
        )
      }
    >
      <div className={`ma-felt ${compact ? 'p-3' : 'p-5 sm:p-6'}`}>
        <div className="grid gap-3">
          <Hud m={m} d={d} pv={pv} compact={compact} />
          {board}
          {!compact && rack}
        </div>
        {landed && (
          <motion.div className="ma-stamp" initial={reduce ? false : { scale: 1.6, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 0.9, rotate: -8 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} aria-hidden>
            Diputuskan
          </motion.div>
        )}
      </div>
      {float}
    </ModuleStage>
  );
}

/* ── one actor's station ──────────────────────────────────────────── */
function Station({ a, i, m, st, pvSt, fit, hot, shake, compact, landed, lifting, showKey, onTap, children }) {
  const empty = st.pieces.length === 0;
  const reaction = landed ? reactionOf(a, st) : null;
  const bubble = !lifting && !landed && st.status === 'over' ? `kewalahan +${fmt(st.load - a.capacity)}` : !lifting && !landed && st.hard ? 'melanggar aturan' : null;
  return (
    <div
      role="group"
      aria-label={`${a.name}${a.role ? `, ${a.role}` : ''}`}
      data-drop={`actor:${a.id}`}
      data-testid={`station-${a.id}`}
      data-status={st.status}
      data-hot={hot ? 'true' : 'false'}
      data-fit={fit?.kind ?? 'none'}
      data-lifting={lifting ? 'true' : 'false'}
      className={`ma-station ${compact ? 'ma-station-sm' : ''} ${shake ? 'ma-shake' : ''}`}
      onClick={(e) => {
        if (e.target.closest?.('[data-drop^="piece:"]')) return;
        onTap();
      }}
    >
      {bubble && (
        <span key={bubble} className="ma-bubble wm-pop" data-tone={st.status === 'over' ? 'bad' : 'warn'}>
          {bubble}
        </span>
      )}
      {fit && (
        <span className="ma-fit-tag">
          <FitBadge fit={fit} cap={a.capacity} unit={m.unit} />
        </span>
      )}
      {showKey && <span className="xp-kbd ma-key hidden md:inline-grid">{i + 1}</span>}
      {reaction && (
        <span className="ma-bubble wm-pop" data-tone={reaction.tone}>
          {reaction.text}
        </span>
      )}
      <button
        type="button"
        className="ma-head"
        disabled={landed}
        aria-label={`${a.name}. Beban ${fmt(st.load)} dari ${fmt(a.capacity)} ${m.unit}${st.status === 'over' ? ', kelebihan' : ''}.${fit && fit.kind !== 'home' ? ` Taruh di sini: ${fit.kind === 'reject' ? `ditolak, ${fit.text}` : fit.kind === 'over' ? 'akan kelebihan' : 'muat'}${fit.soft ? `, risiko: ${fit.soft}` : ''}.` : ''}`}
      >
        <Medallion a={a} status={st.status} bob={lifting && fit && (fit.kind === 'ok' || fit.kind === 'full')} size={compact ? 34 : 40} />
        <span className="min-w-0 flex-1 text-left">
          {a.role && <span className="ma-role block truncate">{a.role}</span>}
          <span className="xp-serif block truncate text-[15.5px] sm:text-[16.5px] leading-tight" style={{ color: 'var(--xp-ink)' }}>
            {a.name}
          </span>
        </span>
        <span className="text-right flex-none xp-mono text-[13px]" style={{ color: st.status === 'over' ? 'var(--xp-signal)' : st.status === 'full' ? 'var(--xp-caution)' : 'var(--xp-ink-2)' }}>
          {fmt(st.load)}
          <span style={{ color: 'var(--xp-ink-4)' }}>/{fmt(a.capacity)}</span>
        </span>
      </button>
      <div className="mt-2">
        <LoadTube cap={a.capacity} load={st.load} pvLoad={pvSt ? pvSt.load : null} status={st.status} blocks={st.pieces} compact={compact} />
      </div>
      {(a.skills.length > 0 || a.note) && (
        <div className="mt-1.5 flex items-center gap-1 flex-wrap min-w-0">
          {a.skills.map((s) => (
            <span key={s} className="ma-skill">
              {s}
            </span>
          ))}
          {a.note && <span className="ma-note truncate">{a.note}</span>}
        </div>
      )}
      {fit?.soft && (
        <div className="mt-1 ma-warn">
          <AlertTriangle className="h-3 w-3 flex-none" aria-hidden /> <span className="truncate">{fit.soft}</span>
        </div>
      )}
      {fit?.kind === 'reject' && (
        <div className="mt-1 ma-warn" data-tone="bad">
          <Lock className="h-3 w-3 flex-none" aria-hidden /> <span className="truncate">{fit.text}</span>
        </div>
      )}
      <div className={`ma-tray ${compact ? 'ma-tray-sm' : ''} mt-2`} data-empty={empty ? 'true' : 'false'}>
        {children}
        {empty && <span className="ma-hint text-center w-full self-center">{lifting ? 'taruh di sini' : 'kosong'}</span>}
      </div>
      {!fit && st.violations.length > 0 && !landed && (
        <div className="mt-1.5 ma-warn" data-tone={st.hard ? 'bad' : 'warn'}>
          <AlertTriangle className="h-3 w-3 flex-none" aria-hidden /> <span>{st.violations[0].reason}</span>
        </div>
      )}
    </div>
  );
}

function reactionOf(a, st) {
  if (st.status === 'over') return { text: `kewalahan +${fmt(st.load - a.capacity)}`, tone: 'bad' };
  if (st.soft) return { text: 'berisiko', tone: 'warn' };
  if (st.status === 'idle') return { text: 'belum dapat tugas', tone: 'idle' };
  if (st.status === 'full') return { text: 'penuh, aman', tone: 'good' };
  return { text: 'siap', tone: 'good' };
}

/* ── after the lock ──────────────────────────────────────────────── */
function Landed({ m, d, counts, onReplay }) {
  const softN = d.violations.length - d.hard.length;
  const f = d.fairness;
  return (
    <motion.div className="mx-auto w-full max-w-[860px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 text-center sm:text-left">
        <div className="xp-kicker">{m.swapRule.after_commit === 'swap' ? `Dibagi. Masih bisa ditukar ${m.swapRule.max_swaps ?? 'beberapa'} kali` : 'Dibagi'}</div>
        <div className="mt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
          <span className="xp-chip wm-pop" style={{ color: f == null ? 'var(--xp-ink-3)' : f >= 0.9 ? 'var(--xp-stable)' : f >= 0.75 ? 'var(--xp-caution)' : 'var(--xp-signal)' }}>
            Beban {fairnessWord(f).toLowerCase()}
          </span>
          <span className="xp-chip wm-pop" style={{ color: d.over.length ? 'var(--xp-signal)' : 'var(--xp-stable)' }}>
            {d.over.length ? `${d.over.length} kewalahan` : 'Tak ada yang kewalahan'}
          </span>
          {softN > 0 && (
            <span className="xp-chip wm-pop" style={{ color: 'var(--xp-caution)' }}>
              {softN} risiko
            </span>
          )}
          <span className="xp-chip wm-pop">
            {counts.reassigns} pindah · {counts.swaps} tukar
          </span>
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
