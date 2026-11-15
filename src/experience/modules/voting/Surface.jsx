// PLATFORM · Voting — "Ruang Sidang".
//
// shared options → actor votes → aggregation rule → collective decision, as a
// council chamber:
//   read     every seat shows what the actor has *said* (lean chip + certainty
//            ring); tap a seat to read its stance and its conditions ("if the
//            chair backs A, I follow")
//   cast     drop your token in a ballot box (tap the box, or drag the token);
//            swing actors react at once and the ghost tally (dashed) re-forms
//   lock     hold to open the boxes: every seat's chip flies in, one by one —
//            what they *do* can differ from what they said
//   result   the rule decides (majority line, tie-break, veto, quorum), the
//            winning box glows; accept the result or challenge it if allowed.
// Ballots: single · weighted · approval · ranked (Borda) · veto. Content never
// draws: it fills actors, options, weighting, quorum, tie_breaker, discussion.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Gavel, Flag, RotateCcw, Check } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { normalize, allBallots, decide, poolOf, actionData, userReady, RULE_LABEL, TIE_LABEL, fmtN } from './model';
import { geometry, Room, Seat, Urn, colorOf } from './Chamber';
import './voting.css';
import { voice } from '../../voice/engine';
import { whoKey } from '../../voice/cast';
import { Person as Figure } from '../../people/Person';

function useCompact() {
  const q = '(max-width: 640px)';
  const [c, setC] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const f = () => setC(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, []);
  return c;
}

const certWord = (c) => (c >= 0.8 ? 'yakin' : c >= 0.55 ? 'condong' : 'ragu');

function unitWord(m, n) {
  if (m.ballot === 'ranked') return `${fmtN(n)} poin`;
  if (m.ballot === 'weighted') return `${fmtN(n)} bobot`;
  if (m.ballot === 'approval') return `${fmtN(n)} setuju`;
  return `${fmtN(n)} suara`;
}

function castHint(m, ub) {
  if (m.ballot === 'ranked') return ub.picks.length ? `Urutan ${ub.picks.length}/${m.rankDepth} · ketuk kotak berikutnya` : 'Ketuk kotak pilihan pertamamu';
  if (m.ballot === 'approval') return 'Ketuk setiap kotak yang kamu setujui';
  if (m.ballot === 'veto') return 'Jatuhkan suaramu · pakai veto bila perlu';
  return 'Jatuhkan tokenmu ke satu kotak';
}

export default function VotingSurface({ pack, onComplete, onReplay }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const reduce = useReducedMotion();
  const compact = useCompact();
  const g = useMemo(() => geometry(m.actors.length, m.options.length, compact), [m, compact]);
  const [ub, setUb] = useState({ picks: [], veto: null });
  const [active, setActive] = useState('vote');
  const [look, setLook] = useState(() => (m.actors.find((a) => a.args.length || a.stance) ?? m.actors[0])?.id ?? null);
  const [phase, setPhase] = useState('ballot');
  const [revealed, setRevealed] = useState(0);
  const [flash, setFlash] = useState({});
  const [hot, setHot] = useState(null);
  const [drag, setDrag] = useState(null);
  const [say, setSay] = useState('');
  const [shake, setShake] = useState(false);
  const press = useRef(null);

  const opt = useCallback((id) => m.options.find((o) => o.id === id), [m]);
  const projected = useMemo(() => allBallots(m, ub, false), [m, ub]);
  const actual = useMemo(() => allBallots(m, ub, true), [m, ub]);
  const ghost = useMemo(() => decide(m, projected, ub), [m, projected, ub]);
  const counted = useMemo(() => actual.map((b, i) => (i < revealed ? b : { ...b, present: false })), [actual, revealed]);
  const live = useMemo(() => decide(m, counted, ub), [m, counted, ub]);
  const final = useMemo(() => decide(m, actual, ub), [m, actual, ub]);
  const pool = poolOf(m, projected);
  const unit = g.colMax / Math.max(1, m.ballot === 'approval' ? projected.filter((b) => b.present).length : pool);
  const order = useMemo(() => actual.map((b, i) => ({ b, i })).filter(({ b }) => b.present), [actual]);
  const total = order.length;

  /* ── listening ────────────────────────────────────────────────── */
  // tap a seat to listen: the actor says its argument (voice plan: discussion_state.arguments[].text,
  // character, P3); a seat already speaking is left to finish, an absent seat stays silent
  const listen = (a) => {
    const line = a.args[0]?.text;
    if (!line || !a.present || voice.mouthOf(whoKey(a)) >= 0) return;
    voice.say(line, { by: 'character', who: a, pri: 3 });
  };

  /* ── casting ──────────────────────────────────────────────────── */
  const reject = (text) => {
    sfx.thud?.();
    haptic([10, 30, 10]);
    setShake(true);
    setTimeout(() => setShake(false), 420);
    setSay(text);
  };

  const drop = useCallback(
    (id, as = active) => {
      if (phase !== 'ballot') return;
      const o = opt(id);
      if (!o) return;
      const prev = ub;
      let next = prev;
      if (m.ballot === 'veto' && as === 'veto') {
        if (prev.picks[0] === id) return reject('Tidak bisa memveto opsi yang kamu pilih sendiri.');
        next = { ...prev, veto: prev.veto === id ? null : id };
        sfx.thud?.();
        setSay(next.veto ? `Veto dipasang pada ${o.label}.` : 'Veto dicabut.');
        setActive('vote');
      } else if (m.ballot === 'approval') {
        const on = prev.picks.includes(id);
        if (!on && m.user.max_approvals && prev.picks.length >= m.user.max_approvals) return reject(`Paling banyak ${m.user.max_approvals} persetujuan.`);
        next = { ...prev, picks: on ? prev.picks.filter((x) => x !== id) : [...prev.picks, id] };
        setSay(on ? `Persetujuan untuk ${o.label} dicabut.` : `Kamu menyetujui ${o.label}.`);
      } else if (m.ballot === 'ranked') {
        const on = prev.picks.includes(id);
        if (!on && prev.picks.length >= m.rankDepth) return reject(`Urutan sudah penuh (${m.rankDepth}). Ketuk kotak berurutan untuk mencabut.`);
        next = { ...prev, picks: on ? prev.picks.filter((x) => x !== id) : [...prev.picks, id] };
        setSay(on ? `${o.label} dicabut dari urutan.` : `${o.label} jadi pilihan ke-${next.picks.length}.`);
      } else {
        if (prev.veto === id) return reject('Opsi ini sedang kamu veto.');
        const on = prev.picks[0] === id;
        next = { ...prev, picks: on ? [] : [id] };
        setSay(on ? 'Tokenmu kembali ke tangan.' : `Suaramu di kotak ${o.label}.`);
      }
      if (next !== prev) {
        sfx.drop();
        haptic(10);
        // who moves because of the chair's vote?
        const before = allBallots(m, prev, false);
        const after = allBallots(m, next, false);
        const moved = {};
        after.forEach((b, i) => {
          if (!b.user && b.present && b.picks[0] !== before[i].picks[0]) moved[b.actor_id] = b.picks[0];
        });
        const names = Object.keys(moved);
        if (names.length) {
          setTimeout(() => sfx.tick(), 160);
          setFlash(moved);
          setTimeout(() => setFlash({}), 1600);
          const a = m.actors.find((x) => x.id === names[0]);
          setLook(a.id);
          setSay((s) => `${s} ${names.map((n) => m.actors.find((x) => x.id === n)?.name).join(', ')} berpindah ke ${opt(moved[names[0]])?.label}.`);
        }
        setUb(next);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, ub, m, active, opt]
  );

  /* ── drag a token from the tray onto a box ────────────────────── */
  const onDown = (e, as) => {
    if (phase !== 'ballot') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    press.current = { as, x0: e.clientX, y0: e.clientY, pid: e.pointerId, dragging: false };
  };
  useEffect(() => {
    const urnAt = (x, y) => document.elementFromPoint(x, y)?.closest?.('[data-urn]')?.dataset.urn ?? null;
    const move = (e) => {
      const p = press.current;
      if (!p || p.pid !== e.pointerId) return;
      if (!p.dragging && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 8) return;
      if (!p.dragging) {
        p.dragging = true;
        sfx.lift();
      }
      e.preventDefault?.();
      setDrag({ as: p.as, x: e.clientX, y: e.clientY });
      setHot(urnAt(e.clientX, e.clientY));
    };
    const up = (e) => {
      const p = press.current;
      if (!p || p.pid !== e.pointerId) return;
      press.current = null;
      if (!p.dragging) return;
      setDrag(null);
      setHot(null);
      const id = urnAt(e.clientX, e.clientY);
      p.suppress = true;
      if (id) drop(id, p.as);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [drop]);

  /* ── keyboard: 1–9 = box, V = veto token ──────────────────────── */
  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || phase !== 'ballot') return;
      const n = Number(e.key);
      if (n >= 1 && n <= Math.min(9, m.options.length)) {
        e.preventDefault();
        drop(m.options[n - 1].id);
      }
      if ((e.key === 'v' || e.key === 'V') && m.ballot === 'veto') setActive((a) => (a === 'veto' ? 'vote' : 'veto'));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [m, drop, phase]);

  /* ── open the boxes: the count ────────────────────────────────── */
  const lock = () => {
    if (phase !== 'ballot' || !userReady(m, ub)) return;
    setPhase('count');
    setRevealed(0);
    sfx.commit?.();
    haptic([14, 40, 14]);
    setSay('Kotak suara dibuka.');
  };
  useEffect(() => {
    if (phase !== 'count') return undefined;
    if (revealed >= actual.length) {
      const t = setTimeout(() => {
        setPhase('result');
        sfx.stamp?.();
        haptic([16, 60, 30]);
        setSay(final.result ? `Diputuskan: ${opt(final.result)?.label}.` : final.reason === 'quorum' ? 'Kuorum tidak tercapai.' : 'Tidak ada keputusan.');
      }, reduce ? 80 : 520);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      () => {
        const b = actual[revealed];
        if (b?.present) {
          sfx.tick();
          const pj = projected[revealed];
          if (!b.user && pj && b.picks[0] !== pj.picks[0]) {
            setTimeout(() => sfx.spark?.(), 120);
            haptic([6, 20, 6]);
          }
        }
        setRevealed((r) => r + 1);
      },
      reduce ? 40 : actual[revealed]?.present ? 430 : 60
    );
    return () => clearTimeout(t);
  }, [phase, revealed, actual, projected, final, opt, reduce]);

  const finish = (challenged) => {
    if (phase !== 'result') return;
    setPhase('done');
    sfx[challenged ? 'down' : 'up']?.();
    const out = {
      module_type: 'voting',
      feature_type: 'voting',
      action_data: actionData(m, actual, final, !challenged, challenged),
      captured_at: new Date().toISOString(),
    };
    setTimeout(() => onComplete?.(out), reduce ? 200 : 700);
  };

  /* ── derived view ─────────────────────────────────────────────── */
  const counting = phase !== 'ballot';
  const d = counting ? (phase === 'count' ? live : final) : null;
  const scoreOf = (id) => (counting ? d.score[id] : 0);
  const winner = phase === 'result' || phase === 'done' ? final.result : null;
  const mineOf = (id) => {
    if (m.ballot === 'ranked') return ub.picks.includes(id) ? String(ub.picks.indexOf(id) + 1) : null;
    if (m.ballot === 'approval') return ub.picks.includes(id) ? '✓' : null;
    return ub.picks[0] === id ? '●' : null;
  };
  const lookA = m.actors.find((a) => a.id === look);
  const lookIdx = lookA ? m.actors.indexOf(lookA) + 1 : -1;
  const seatOpt = (a, i) => {
    const pj = projected[i + 1];
    const ac = actual[i + 1];
    if (!a.present) return { o: null };
    if (counting && i + 1 < revealed) return { o: opt(ac.picks[0]), voted: true, flipped: ac.picks[0] !== pj.picks[0] };
    if (a.hidden) return { o: null };
    return { o: opt(pj.picks[0]), swayed: pj.picks[0] !== a.lean[0] };
  };
  const flyIdx = phase === 'count' ? revealed - 1 : -1;
  const flyB = flyIdx >= 0 ? actual[flyIdx] : null;
  const flyFrom = flyB ? (flyB.user ? { x: 50, y: g.H + 30 } : g.seats[flyIdx - 1]) : null;
  const flyTo = flyB?.picks[0] ? g.urns[opt(flyB.picks[0]).index] : null;
  const majLine = (m.ballot === 'single' || m.ballot === 'weighted' || m.ballot === 'veto') && m.options.length > 1;

  const stage = (
    <div className={`vot-room ${shake ? 'vot-shake' : ''}`}>
      <div className="vot-stage flex flex-wrap items-center justify-center gap-1.5 px-3 pt-3 sm:pt-4">
        <span className="xp-chip" style={{ color: '#e6c690', borderColor: 'rgba(176,141,87,0.45)' }}>
          <Gavel className="h-3 w-3" aria-hidden /> {RULE_LABEL[m.ballot]}
        </span>
        {m.quorum.need > 0 && (
          <span className="xp-chip" style={{ color: (counting ? d.quorum_met : ghost.quorum_met) ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
            Kuorum {m.quorum.need}/{m.actors.length + 1} · hadir {m.actors.filter((a) => a.present).length + 1}
          </span>
        )}
        <span className="xp-chip">Seri: {m.tie.label ?? TIE_LABEL[m.tie.rule] ?? m.tie.rule}</span>
      </div>
      <div className="vot-stage relative mx-auto" style={{ height: g.H, maxWidth: 1000 }}>
        <Room g={g} />
        {majLine && (
          <div
            className="absolute z-[1] pointer-events-none"
            style={{
              left: `calc(${g.urns[0].x}% - ${g.urnW / 2 + 10}px)`,
              right: `calc(${100 - g.urns.at(-1).x}% - ${g.urnW / 2 + 10}px)`,
              top: g.urnTop + (compact ? 9 : 12) - (pool / 2) * unit,
              borderTop: '1.5px dashed rgba(255,194,75,0.55)',
            }}
            aria-hidden
          >
            <span className="absolute -top-[15px] right-0 xp-mono text-[9px] tracking-[0.14em] uppercase" style={{ color: 'rgba(255,194,75,0.85)' }}>
              mayoritas &gt; {fmtN(pool / 2)}
            </span>
          </div>
        )}
        {m.actors.map((a, i) => {
          const s = seatOpt(a, i);
          const badge = flash[a.id] ? 'ikut kamu' : s.flipped ? 'berbalik' : null;
          return (
            <Seat
              key={a.id}
              a={a}
              pos={g.seats[i]}
              opt={s.o}
              voted={s.voted}
              certainty={a.certainty}
              phase={phase}
              badge={badge}
              badgeTone={s.flipped ? 'bad' : 'info'}
              on={look === a.id}
              compact={compact}
              onPick={() => {
                setLook(a.id);
                sfx.tick();
                listen(a);
              }}
            />
          );
        })}
        {m.options.map((o, j) => {
          const sc = scoreOf(o.id);
          const gsc = !counting ? ghost.score[o.id] : null;
          return (
            <Urn
              key={o.id}
              o={o}
              pos={g.urns[j]}
              w={g.urnW}
              score={sc}
              ghost={gsc}
              unit={unit}
              sub={counting ? unitWord(m, sc) : `≈ ${fmtN(gsc)}`}
              label={counting ? unitWord(m, sc) : `Ramalan ${unitWord(m, gsc)}`}
              mine={mineOf(o.id)}
              vetoMine={ub.veto === o.id && !counting}
              vetoed={counting ? d.vetoed.has(o.id) : ghost.vetoed.has(o.id) && ub.veto !== o.id}
              won={winner === o.id}
              lost={!!winner && winner !== o.id}
              hot={hot === o.id}
              compact={compact}
              reduce={reduce}
              disabled={counting}
              onDrop={() => {
                if (press.current?.suppress) return;
                drop(o.id);
              }}
            />
          );
        })}
        {/* the chip in flight */}
        <AnimatePresence>
          {flyB && flyFrom && flyTo && (
            <motion.span
              key={`fly-${flyIdx}`}
              className="vot-fly vot-chip"
              style={{ x: '-50%', y: '-50%', width: compact ? 18 : 24, height: compact ? 18 : 24, background: flyB.user ? '#f3ecdf' : colorOf(opt(flyB.picks[0])) }}
              initial={{ left: `${flyFrom.x}%`, top: flyFrom.y, scale: 1.3, opacity: 1 }}
              animate={{ left: `${flyTo.x}%`, top: flyTo.y + 6, scale: 0.7, opacity: [1, 1, 0] }}
              transition={reduce ? { duration: 0 } : { duration: 0.42, ease: [0.3, 0.1, 0.3, 1] }}
              aria-hidden
            />
          )}
        </AnimatePresence>
        {/* the result ribbon */}
        <AnimatePresence>
          {(phase === 'result' || phase === 'done') && (
            <motion.div className="vot-ribbon" style={{ top: compact ? '34%' : '36%', x: '-50%', y: '-50%', rotate: -3 }} initial={reduce ? false : { scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }} data-testid="vote-result">
              <div className="xp-mono text-[9.5px] tracking-[0.2em] uppercase" style={{ color: '#c23a0c' }}>
                {final.result ? (final.tied ? `Seri · ${TIE_LABEL[m.tie.rule] ?? m.tie.rule}` : final.majority === false ? 'Diputuskan · tanpa mayoritas mutlak' : 'Diputuskan') : 'Tanpa keputusan'}
              </div>
              <div className={`xp-serif ${compact ? 'text-[19px]' : 'text-[24px]'} leading-tight mt-0.5`}>
                {final.result ? opt(final.result)?.label : final.reason === 'quorum' ? 'Kuorum tidak tercapai' : final.reason === 'all_vetoed' ? 'Semua opsi diveto' : 'Putaran ulang'}
              </div>
              {final.result && (
                <div className="xp-mono text-[10.5px] mt-0.5" style={{ color: 'var(--xp-paper-ink-2)' }}>
                  {unitWord(m, final.score[final.result])} dari {fmtN(m.ballot === 'approval' ? total : poolOf(m, actual))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  /* the inspected seat: what it said, and what would move it */
  const stance = lookA && (
    <AnimatePresence mode="wait">
      <motion.div key={lookA.id} className="vot-bubble mt-3 px-4 py-3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }} aria-live="polite" data-testid="stance">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {lookA.role || 'Aktor'} · {lookA.name}
          </span>
          {lookA.present ? (
            (() => {
              const s = seatOpt(lookA, lookIdx - 1);
              const o = s.o;
              return (
                <span className="xp-mono text-[10px] px-1.5 rounded" style={{ background: o ? `${colorOf(o)}33` : 'rgba(0,0,0,0.06)', color: 'var(--xp-paper-ink)' }}>
                  {s.voted ? `memilih ${o?.label ?? '—'}${s.flipped ? ' · berbalik' : ''}` : o ? `${certWord(lookA.certainty)} ke ${o.label} · ${Math.round(lookA.certainty * 100)}%` : 'menyimpan sikap'}
                </span>
              );
            })()
          ) : (
            <span className="xp-mono text-[10px]" style={{ color: '#c23a0c' }}>
              tidak hadir
            </span>
          )}
        </div>
        {(lookA.stance || lookA.args.length > 0) && (
          <p className="xp-serif text-[14px] sm:text-[15px] leading-snug mt-1">
            {lookA.args[0]?.text ?? lookA.stance}
          </p>
        )}
        {lookA.args.slice(1).map((x, k) => (
          <p key={k} className="xp-serif text-[13px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
            {x.text}
          </p>
        ))}
        {Object.keys(lookA.sway).length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {Object.entries(lookA.sway).map(([k, v]) => (
              <span key={k} className="xp-mono text-[10px] rounded px-1.5 py-0.5 border" style={{ borderColor: 'var(--xp-paper-line)', color: 'var(--xp-paper-ink-2)' }}>
                jika kamu → {opt(k)?.label}: ikut {opt(v)?.label}
              </span>
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );

  /* your seat: the tokens */
  const tokens = (() => {
    const T = [];
    if (m.ballot === 'ranked') for (let r = 0; r < m.rankDepth; r++) T.push({ key: `r${r}`, as: 'vote', label: String(r + 1), spent: r < ub.picks.length });
    else if (m.ballot === 'approval') {
      const k = m.user.max_approvals ?? m.options.length;
      for (let r = 0; r < k; r++) T.push({ key: `a${r}`, as: 'vote', label: '✓', spent: r < ub.picks.length });
    } else T.push({ key: 'v', as: 'vote', label: m.user.weight !== 1 ? `×${m.user.weight}` : '●', spent: ub.picks.length > 0 });
    if (m.ballot === 'veto') T.push({ key: 'x', as: 'veto', label: '✕', spent: !!ub.veto, veto: true });
    return T;
  })();
  const tray = (
    <div className="flex items-center gap-3 justify-center" data-testid="tray">
      <div className="flex items-center gap-2 min-w-0">
        <span className="vot-medal flex-none overflow-hidden" style={{ width: compact ? 34 : 40, height: compact ? 34 : 40 }}>
          <Figure who={{ id: 'you', name: m.user.name, role: m.user.role }} mood={0.2} size={compact ? 34 : 40} round />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-[12.5px] font-semibold truncate">{m.user.name}</span>
          <span className="block xp-mono text-[9.5px] truncate" style={{ color: 'var(--xp-ink-3)' }}>
            {m.user.role}
          </span>
        </span>
      </div>
      <div className="flex items-center gap-1.5" role="group" aria-label="Token suaramu">
        {tokens.map((t) => (
          <motion.button
            key={t.key}
            type="button"
            className="vot-chip"
            data-active={m.ballot === 'veto' && active === t.as && !t.spent ? 'true' : 'false'}
            data-spent={t.spent ? 'true' : 'false'}
            data-testid={`token-${t.key}`}
            style={{ width: compact ? 34 : 40, height: compact ? 34 : 40, fontSize: 12, background: t.veto ? '#ff5b1f' : '#f3ecdf' }}
            onPointerDown={(e) => onDown(e, t.as)}
            onClick={() => {
              if (m.ballot === 'veto') setActive(t.as);
              sfx.tick();
            }}
            animate={{ y: t.spent ? 4 : 0 }}
            whileTap={{ scale: 0.92 }}
            aria-label={t.veto ? `Token veto${t.spent ? ', sudah dipasang' : ''}` : `Token suara ${t.label}${t.spent ? ', sudah di kotak' : ''}`}
          >
            {t.label}
          </motion.button>
        ))}
      </div>
    </div>
  );

  const forecast = (
    <div className="mt-2 text-center xp-mono text-[10.5px] leading-snug" style={{ color: counting ? 'var(--xp-ink-2)' : '#8fb3ff' }} aria-live="polite">
      {!counting &&
        (ghost.result
          ? `Ramalan dari ucapan dewan: ${opt(ghost.result)?.label} unggul · ${unitWord(m, ghost.score[ghost.result])}${ghost.tied ? ' · seri, ' + (TIE_LABEL[m.tie.rule] ?? '') : ''}${ghost.quorum_met ? '' : ' · kuorum belum'}`
          : ghost.reason === 'quorum'
            ? 'Ramalan: kuorum tidak akan tercapai'
            : 'Ramalan: belum ada pemenang')}
      {phase === 'count' && `Menghitung… ${Math.min(revealed, actual.length)}/${actual.length}`}
      {(phase === 'result' || phase === 'done') && (Object.keys(flash).length === 0 ? `${actual.filter((b, i) => i > 0 && b.present && b.picks[0] !== projected[i].picks[0]).length} aktor memilih berbeda dari ucapannya` : '')}
    </div>
  );

  const footer =
    phase === 'ballot' ? (
      <CommitBar ready={userReady(m, ub)} hint={castHint(m, ub)} label="Tahan untuk membuka kotak suara" onCommit={lock} />
    ) : phase === 'count' ? (
      <div className="h-[52px] grid place-items-center xp-mono text-[12px]" style={{ color: 'var(--xp-ink-2)' }}>
        Kotak dibuka · {Math.min(revealed, actual.length)}/{actual.length}
      </div>
    ) : (
      <motion.div className="mx-auto w-full max-w-[560px] flex items-center gap-2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {phase === 'result' ? (
          <>
            {m.challenge && (
              <button type="button" className="xp-btn h-12 flex-1 text-[13px]" onClick={() => finish(true)} data-testid="challenge">
                <Flag className="h-4 w-4" /> Gugat hasil
              </button>
            )}
            <button type="button" className="xp-btn xp-btn-solid h-12 flex-[2] text-[13.5px]" onClick={() => finish(false)} data-testid="accept">
              <Check className="h-4 w-4" /> Terima hasil
            </button>
          </>
        ) : (
          <>
            <span className="flex-1 xp-mono text-[11px]" style={{ color: 'var(--xp-ink-2)' }}>
              Hasil sidang tercatat.
            </span>
            {onReplay && (
              <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
                <RotateCcw className="h-3.5 w-3.5" /> Sidang lagi
              </button>
            )}
          </>
        )}
      </motion.div>
    );

  return (
    <ModuleStage
      chip="Sidang"
      chipTone="info"
      kicker={pack?.kicker}
      title={pack?.title ?? m.title}
      prompt={pack?.prompt ?? m.prompt}
      meta={<span className="xp-chip">{m.actors.length + 1} kursi</span>}
      wide
      footer={
        <div className="grid gap-2.5">
          {phase === 'ballot' && tray}
          {footer}
        </div>
      }
    >
      {stage}
      {forecast}
      <div className="mx-auto max-w-[760px]">{stance}</div>
      {drag && (
        <span className="vot-float vot-chip" style={{ left: drag.x - 20, top: drag.y - 20, width: 40, height: 40, background: drag.as === 'veto' ? '#ff5b1f' : '#f3ecdf', fontSize: 12 }} aria-hidden>
          {drag.as === 'veto' ? '✕' : '●'}
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}
