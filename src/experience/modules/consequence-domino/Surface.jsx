// PLATFORM · Consequence Domino — "Rantai Domino".
//
// source action → arrange consequences → (partial feedback) → commit → compare → explain,
// as a row of dominoes on a table:
//   look   (hover / focus a domino)                    → its story shows under the chain
//   set    (tap a domino, or drag it into a groove)    → it stands in the next free groove;
//          its position is painted as pips on its lower half
//   swap   (drag onto another groove, or ← → keys)     → the two trade places
//   pin    (tap the brass pin between two dominoes)    → "I am sure A causes B" = causal_link;
//          pins are what chain_confidence is read from
//   tip    (hold)                                      → the first domino falls and the REAL chain
//          plays through yours: green = right place, amber = true but elsewhere,
//          orange = unsupported (pushed aside); reality is written under every groove
// Content never draws: it fills the source, the cards, the hidden rule and the impact.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeftRight, Check, ChevronDown, ChevronRight, Link2, MoreHorizontal, RotateCcw, Unlink, X } from 'lucide-react';
import { ModuleStage, CommitBar } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { useVoiceChain } from '../crisis-interrupt/useVoiceChain';
import { normalize, linkKey, validLinks, confidence, actionData, evaluate, JOINT_WORD, POS_WORD, CAL_WORD } from './model';
import './consequence-domino.css';

function useMedia(q) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return;
    const f = () => setOn(mq.matches);
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, [q]);
  return on;
}

const TONE = {
  hit: 'var(--xp-stable)',
  strong: 'var(--xp-stable)',
  shift: 'var(--xp-caution)',
  reversed: 'var(--xp-caution)',
  missing: 'var(--xp-caution)',
  false: 'var(--xp-signal)',
  unsupported: 'var(--xp-signal)',
};
const JOINT_ICON = { strong: Check, reversed: ArrowLeftRight, missing: MoreHorizontal, unsupported: X };

/* ── domino faces ──────────────────────────────────────────────────── */
const PIP_MAP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function Pips({ n, size = 7 }) {
  if (!n) return <span className="cd-pipq" aria-hidden>?</span>;
  if (n > 6) return <span className="xp-mono text-[18px]" aria-hidden>{n}</span>;
  const on = new Set(PIP_MAP[n]);
  return (
    <div className="cd-pips" style={{ '--pip': `${size}px` }} aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="cd-pip" data-on={on.has(i) ? 'true' : 'false'} />
      ))}
    </div>
  );
}

function Face({ c, orient, rank, detail, wobble }) {
  const ink2 = { color: 'var(--xp-paper-ink-3)' };
  if (orient === 'portrait')
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 min-h-0 px-3 pt-3 pb-2 flex flex-col">
          <div className="xp-mono text-[9px] tracking-[0.16em] uppercase truncate" style={ink2}>
            {c.kicker}
          </div>
          <div className="xp-serif text-[15px] leading-[1.18] mt-1" style={{ display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {c.label}
          </div>
          {c.tag && (
            <span className="mt-auto self-start xp-mono text-[9px] px-1.5 py-[1px] rounded" style={{ background: 'rgba(26,25,21,0.07)', color: 'var(--xp-paper-ink-2)' }}>
              {c.tag}
            </span>
          )}
          {wobble && <span className="xp-mono text-[9px] mt-1" style={{ color: '#b23a0e' }}>goyah</span>}
        </div>
        <div className="cd-split h-px mx-3" />
        <div className="h-[44%] grid place-items-center">
          <Pips n={rank} size={8} />
        </div>
      </div>
    );
  return (
    <div className="h-full flex">
      <div className="w-[58px] flex-none grid place-items-center">
        <Pips n={rank} size={6} />
      </div>
      <div className="cd-split w-px my-2.5" />
      <div className="flex-1 min-w-0 px-3 py-2 flex flex-col justify-center">
        <div className="flex items-center gap-1.5 xp-mono text-[9px] tracking-[0.16em] uppercase" style={ink2}>
          <span className="truncate">{c.kicker}</span>
          {c.tag && <span className="normal-case tracking-normal px-1 rounded" style={{ background: 'rgba(26,25,21,0.07)', color: 'var(--xp-paper-ink-2)' }}>{c.tag}</span>}
          {wobble && <span style={{ color: '#b23a0e' }}>· goyah</span>}
        </div>
        <div className="xp-serif text-[14px] leading-[1.18] mt-0.5" style={{ display: '-webkit-box', WebkitLineClamp: detail ? 1 : 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {c.label}
        </div>
        {detail && c.detail && (
          <div className="text-[11px] leading-snug mt-0.5 truncate" style={{ color: 'var(--xp-paper-ink-2)' }}>
            {c.detail}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── surface ───────────────────────────────────────────────────────── */
export default function ConsequenceDominoSurface({ pack, mode = 'lab', onComplete, onReplay, onChange, onPreview }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const reduce = useReducedMotion();
  const wide = useMedia('(min-width: 980px)');
  const dock = mode === 'dock';
  const [chain, setChain] = useState(() => Array(m.n).fill(null));
  const [pins, setPins] = useState(() => new Set());
  const [focus, setFocus] = useState(null);
  const [drag, setDrag] = useState(null);
  const [shake, setShake] = useState(null);
  const [phase, setPhase] = useState('build'); // build → run → done
  const [k, setK] = useState(0); // run clock: 1 = source falls, i+2 = groove i falls, n+2 = impact
  const [ev, setEv] = useState(null);
  const [say, setSay] = useState('');
  const slotRefs = useRef([]);
  const trayRef = useRef(null);
  const rootRef = useRef(null);
  const press = useRef(null);
  const suppress = useRef(false);
  const out = useRef(null);
  const st = useRef({ chain, phase });
  st.current = { chain, phase };

  const card = useCallback((id) => m.cards.find((c) => c.id === id), [m]);
  const placed = chain.filter(Boolean).length;
  const full = placed === m.n;
  const links = useMemo(() => validLinks(chain, pins), [chain, pins]);
  const conf = confidence(m, links);
  const building = phase === 'build';

  /* ── chain grammar ─────────────────────────────────────────────── */
  const reject = useCallback((key, text) => {
    sfx.thud?.();
    haptic([10, 30, 10]);
    setShake(key);
    if (text) setSay(text);
    setTimeout(() => setShake((s) => (s === key ? null : s)), 450);
  }, []);

  const refocus = (id) => requestAnimationFrame(() => rootRef.current?.querySelector(`[data-slot-tile="${id}"]`)?.focus());

  const placeAt = useCallback(
    (id, at) => {
      const prev = st.current.chain;
      const next = [...prev];
      const from = next.indexOf(id);
      const occupant = next[at];
      if (from === at) return;
      if (from >= 0) next[from] = occupant ?? null;
      next[at] = id;
      setChain(next);
      sfx.drop();
      haptic(8);
      setFocus(id);
      setSay(`${card(id)?.label} di posisi ${at + 1}${occupant && from < 0 ? `; ${card(occupant)?.label} kembali ke meja` : occupant ? `; bertukar dengan ${card(occupant)?.label}` : ''}.`);
    },
    [card]
  );

  const removeId = useCallback(
    (id) => {
      if (st.current.phase !== 'build') return;
      setChain((c) => c.map((x) => (x === id ? null : x)));
      sfx.lift();
      setSay(`${card(id)?.label} kembali ke meja.`);
    },
    [card]
  );

  const tapTray = useCallback(
    (id) => {
      if (st.current.phase !== 'build' || suppress.current) return;
      const cur = st.current.chain;
      if (cur.includes(id)) return removeId(id);
      const at = cur.indexOf(null);
      if (at < 0) return reject('track', 'Rantai penuh — ketuk domino di rantai untuk mengembalikannya, atau seret untuk menukar.');
      sfx.lift();
      placeAt(id, at);
    },
    [placeAt, reject, removeId]
  );

  const moveBy = useCallback(
    (i, d) => {
      const j = i + d;
      const cur = st.current.chain;
      if (j < 0 || j >= cur.length || !cur[i]) return;
      placeAt(cur[i], j);
      refocus(cur[i]);
    },
    [placeAt]
  );

  const togglePin = useCallback(
    (a, b) => {
      if (st.current.phase !== 'build') return;
      const key = linkKey(a, b);
      setPins((p) => {
        const next = new Set(p);
        if (next.has(key)) {
          next.delete(key);
          sfx.down();
          setSay(`Pin dilepas: ${card(a)?.label} → ${card(b)?.label}.`);
        } else {
          next.add(key);
          sfx.tick();
          sfx.up();
          haptic(6);
          setSay(`Pin dipasang: kamu yakin ${card(a)?.label} menyebabkan ${card(b)?.label}.`);
        }
        return next;
      });
    },
    [card]
  );

  /* ── drag: lift a domino and stand it in a groove ──────────────── */
  const hit = (x, y) => {
    for (let i = 0; i < slotRefs.current.length; i++) {
      const r = slotRefs.current[i]?.getBoundingClientRect();
      if (r && x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12) return i;
    }
    const t = trayRef.current?.getBoundingClientRect();
    if (t && x >= t.left && x <= t.right && y >= t.top && y <= t.bottom) return 'tray';
    return null;
  };

  const onDown = (e, id, from) => {
    if (!building || e.button > 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { id, from, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, h: r.height, touch: e.pointerType !== 'mouse', live: false };
  };

  useEffect(() => {
    const move = (e) => {
      const p = press.current;
      if (!p) return;
      const dx = e.clientX - p.x0;
      const dy = e.clientY - p.y0;
      if (!p.live) {
        if (Math.hypot(dx, dy) < 7) return;
        // in the phone tray a sideways move is a scroll, not a lift
        if (p.from === 'tray' && p.touch && !(dy < -6 && Math.abs(dy) > Math.abs(dx))) {
          press.current = null;
          return;
        }
        p.live = true;
        suppress.current = true;
        sfx.lift();
        haptic(6);
      }
      e.preventDefault?.();
      setDrag({ id: p.id, from: p.from, x: e.clientX - p.ox, y: e.clientY - p.oy, w: p.w, h: p.h, over: hit(e.clientX, e.clientY) });
    };
    const up = (e) => {
      const p = press.current;
      press.current = null;
      if (!p?.live) return;
      const over = hit(e.clientX, e.clientY);
      setDrag(null);
      if (typeof over === 'number') placeAt(p.id, over);
      else if (over === 'tray' && p.from !== 'tray') removeId(p.id);
      setTimeout(() => (suppress.current = false), 0);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [placeAt, removeId]);

  /* ── outputs while building ────────────────────────────────────── */
  useEffect(() => {
    if (!onChange) return;
    onChange(placed ? { ...actionData(m, chain, pins), ...(full ? {} : { partial: true }) } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain, pins]);
  useEffect(() => {
    if (!onPreview) return;
    onPreview(placed ? actionData(m, chain, pins) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain, pins]);

  /* ── tip the first domino ──────────────────────────────────────── */
  const commit = () => {
    if (!building || !full) return;
    const e = evaluate(m, chain, pins);
    setEv(e);
    setFocus(null);
    out.current = {
      module_type: 'consequence_domino',
      feature_type: 'experimental_candidate',
      action_data: actionData(m, chain, pins),
      captured_at: new Date().toISOString(),
    };
    setSay(`Domino pertama jatuh: ${m.source.label}.`);
    if (reduce) {
      setK(m.n + 2);
      setPhase('done');
    } else {
      setK(0);
      setPhase('run');
    }
  };

  useEffect(() => {
    if (phase !== 'run' || !ev) return;
    if (k >= m.n + 2) {
      const t = setTimeout(() => setPhase('done'), 600);
      return () => clearTimeout(t);
    }
    const prevFalse = k >= 2 && ev.positions[k - 2]?.verdict === 'false';
    const t = setTimeout(
      () => {
        const nk = k + 1;
        if (nk === 1) sfx.whoosh();
        else if (nk <= m.n + 1) {
          const p = ev.positions[nk - 2];
          if (p.verdict === 'hit') {
            sfx.tick();
            sfx.drop();
            haptic(6);
          } else if (p.verdict === 'shift') {
            sfx.down();
            haptic(10);
          } else {
            sfx.thud?.();
            haptic([8, 24, 8]);
          }
        } else {
          sfx.stamp?.();
          haptic([14, 40, 20]);
        }
        setK(nk);
      },
      k === 0 ? 380 : prevFalse ? 640 : 460
    );
    return () => clearTimeout(t);
  }, [phase, k, ev, m.n]);

  // voice: the true chain is told as it falls — the reasons of the first two
  // dominoes (narrator, P2; words in the caption, the report is not up yet),
  // then the impact title (P1) right after the reason being heard: a reason
  // not begun by then is dropped (it would trail its domino)
  const told = useRef(new Set());
  const talk = useVoiceChain();
  useEffect(() => {
    if (phase === 'build' || !ev) return;
    const lines = [];
    for (const i of [0, 1]) {
      if (i >= m.n || k < i + 2 || told.current.has(i)) continue;
      told.current.add(i);
      lines.push([m.why[m.expected[i]], { by: 'narrator', pri: 2, delay: 240, caption: phase === 'run' ? 'full' : true }]);
    }
    if (lines.length) talk.say(lines);
    if (k >= m.n + 2 && !told.current.has('impact')) {
      told.current.add('impact');
      talk.say([[m.impact?.title, { by: 'narrator', pri: 1, delay: 300 }]], { next: true });
    }
  }, [phase, k, ev, m, talk]);

  useEffect(() => {
    if (phase !== 'done' || !out.current) return;
    setSay(ev ? `Rantai selesai. ${ev.hits} dari ${m.n} posisi tepat, ${ev.strong} sambungan kuat.` : '');
    const o = out.current;
    out.current = null;
    const t = setTimeout(() => onComplete?.(o), reduce ? 300 : 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  /* ── pieces ────────────────────────────────────────────────────── */
  const orient = wide ? 'portrait' : 'landscape';
  const H = wide ? 204 : 74;
  const nextFree = chain.indexOf(null);
  const fell = (i) => phase !== 'build' && k >= i + 2;

  const fallAnim = (i) => {
    if (!fell(i)) return { rotate: 0, rotateX: 0, x: 0, y: 0, opacity: 1 };
    const v = ev?.positions[i]?.verdict;
    if (v === 'false') return wide ? { rotate: -8, rotateX: 0, x: -4, y: 22, opacity: 0.78 } : { rotate: 2.5, rotateX: 0, x: 16, y: 0, opacity: 0.78 };
    return wide ? { rotate: 13, rotateX: 0, x: 0, y: 0, opacity: 1 } : { rotate: 0, rotateX: 50, x: 0, y: 0, opacity: 1 };
  };
  const fallStyle = (i) => {
    const v = ev?.positions[i]?.verdict;
    return wide ? { originX: v === 'false' ? 0 : 1, originY: 1 } : { originX: 0.5, originY: 1, transformPerspective: 700 };
  };
  const spring = reduce ? { duration: 0 } : { type: 'spring', stiffness: 240, damping: 15 };

  const source = (
    <motion.div
      className={`cd-source ${wide ? 'h-[204px]' : 'h-[74px]'}`}
      animate={phase !== 'build' && k >= 1 ? (wide ? { rotate: 13 } : { rotateX: 50 }) : { rotate: 0, rotateX: 0 }}
      style={wide ? { originX: 1, originY: 1 } : { originY: 1, transformPerspective: 700 }}
      transition={spring}
      aria-label={`Domino pertama — ${m.source.kicker}: ${m.source.label}. ${m.source.detail}`}
      role="img"
    >
      {wide ? (
        <div className="h-full flex flex-col">
          <div className="flex-1 min-h-0 px-3 pt-3 pb-2">
            <div className="xp-mono text-[9px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-signal)' }}>
              {m.source.kicker}
            </div>
            <div className="xp-serif text-[15px] leading-[1.18] mt-1" style={{ display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {m.source.label}
            </div>
          </div>
          <div className="cd-split h-px mx-3" />
          <div className="h-[44%] grid place-items-center">
            <Pips n={1} size={9} />
          </div>
        </div>
      ) : (
        <div className="h-full flex items-center">
          <div className="w-[58px] flex-none grid place-items-center">
            <Pips n={1} size={7} />
          </div>
          <div className="cd-split w-px self-stretch my-2.5" />
          <div className="flex-1 min-w-0 px-3">
            <div className="xp-mono text-[9px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-signal)' }}>
              {m.source.kicker} · domino pertama
            </div>
            <div className="xp-serif text-[14.5px] leading-[1.18] mt-0.5 line-clamp-2">{m.source.label}</div>
          </div>
        </div>
      )}
    </motion.div>
  );

  const joint = (i) => {
    // joint i sits before groove i: 0 = the push from the source; 1..n-1 = pinnable; n = into the impact
    const o = wide ? 'h' : 'v';
    const size = wide ? 'w-[30px]' : 'h-[30px] w-full';
    const a = i === 0 ? m.source.id : chain[i - 1];
    const b = i < m.n ? chain[i] : null;
    const pinned = i > 0 && i < m.n && a && b && pins.has(linkKey(a, b));
    const jv = ev && i < m.n && fell(i) ? ev.joints[i] : null;
    const Icon = jv ? JOINT_ICON[jv.verdict] : null;
    return (
      <div key={`j${i}`} className={`cd-joint ${size}`} style={wide ? { height: H } : undefined} data-o={o} data-pinned={pinned ? 'true' : 'false'}>
        {jv ? (
          <motion.span
            className="cd-badge"
            style={{ color: TONE[jv.verdict] }}
            initial={reduce ? false : { scale: 0.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            title={`${JOINT_WORD[jv.verdict]}${jv.pinned ? (jv.verdict === 'strong' ? ' · pin tepat' : ' · pin patah') : ''}`}
            aria-label={`Sambungan ${i}: ${JOINT_WORD[jv.verdict]}${jv.pinned ? (jv.verdict === 'strong' ? ', pin tepat' : ', pin patah') : ''}`}
          >
            {jv.pinned && jv.verdict !== 'strong' ? <Unlink className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
          </motion.span>
        ) : i > 0 && i < m.n && building ? (
          <button
            type="button"
            role="switch"
            aria-checked={!!pinned}
            className="cd-pin"
            disabled={!a || !b}
            onClick={() => a && b && togglePin(a, b)}
            aria-label={a && b ? `Pin sambungan ${card(a)?.label} ke ${card(b)?.label}: ${pinned ? 'terpasang' : 'lepas'}` : `Sambungan ${i}: isi kedua domino dulu`}
            data-testid={`pin-${i}`}
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
        ) : (
          <span className="relative z-[1] grid place-items-center h-5 w-5 rounded-full" style={{ background: '#1f1a16', color: 'rgba(237,232,221,0.4)' }} aria-hidden>
            {wide ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </span>
        )}
      </div>
    );
  };

  const plaque = (i) => {
    if (!ev || !fell(i)) return null;
    const p = ev.positions[i];
    const real = card(m.expected[i]);
    return (
      <motion.div
        className={`xp-mono text-[10px] leading-snug ${wide ? 'mt-3 text-center' : 'mt-1 pl-[66px]'}`}
        initial={reduce ? false : { opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ color: p.verdict === 'hit' ? 'var(--xp-stable)' : 'var(--xp-info)' }}
      >
        {p.verdict === 'hit' ? (
          <span>✓ sesuai kenyataan</span>
        ) : (
          <span>
            <span style={{ color: TONE[p.verdict] }}>{p.verdict === 'shift' ? `seharusnya #${p.should + 1}` : 'tak didukung'}</span>
            {' · '}nyatanya: <span style={{ color: 'var(--xp-ink)' }}>{real?.label}</span>
          </span>
        )}
      </motion.div>
    );
  };

  const groove = (i) => {
    const id = chain[i];
    const c = id ? card(id) : null;
    const wob = m.partial && building && c && !m.expected.includes(c.id);
    return (
      <div key={`s${i}`} className="min-w-0" role="listitem">
        <div
          ref={(el) => (slotRefs.current[i] = el)}
          className="cd-slot"
          style={{ height: H }}
          data-hot={drag && drag.over === i ? 'true' : 'false'}
          data-filled={c ? 'true' : 'false'}
          data-next={building && !drag && i === nextFree ? 'true' : 'false'}
          data-testid={`groove-${i}`}
        >
          {!c && (
            <div className={`absolute inset-0 flex ${wide ? 'flex-col items-center justify-center gap-2' : 'items-center gap-3 px-4'} pointer-events-none`}>
              <span className="xp-mono text-[22px] leading-none" style={{ color: 'rgba(237,232,221,0.16)' }}>
                {i + 1}
              </span>
              <span className="cd-zone" style={{ letterSpacing: '0.18em' }}>
                {i === nextFree ? 'berikutnya' : 'akibat'}
              </span>
            </div>
          )}
          {c && (
            <motion.div className="absolute inset-0" animate={fallAnim(i)} style={fallStyle(i)} transition={spring}>
              <motion.button
                type="button"
                layoutId={reduce ? undefined : `cd-${c.id}`}
                data-slot-tile={c.id}
                data-testid={`tile-${c.id}`}
                data-v={ev && fell(i) ? ev.positions[i].verdict : undefined}
                data-lifted={drag?.id === c.id ? 'true' : 'false'}
                className={`cd-tile absolute inset-0 w-full ${wob ? 'cd-wobble' : ''}`}
                style={{ touchAction: 'none' }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                onPointerDown={(e) => onDown(e, c.id, i)}
                onClick={() => !suppress.current && removeId(c.id)}
                onMouseEnter={() => setFocus(c.id)}
                onFocus={() => setFocus(c.id)}
                onKeyDown={(e) => {
                  if (!building) return;
                  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), moveBy(i, -1));
                  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), moveBy(i, 1));
                  else if (e.key === 'Delete' || e.key === 'Backspace') (e.preventDefault(), removeId(c.id));
                }}
                disabled={!building}
                aria-label={`Posisi ${i + 1}: ${c.label}. ${c.detail}${wob ? ' Domino ini goyah.' : ''} Ketuk untuk mengembalikan; panah untuk memindah.`}
              >
                <Face c={c} orient={orient} rank={i + 1} detail={!wide} wobble={wob} />
              </motion.button>
            </motion.div>
          )}
        </div>
        {plaque(i)}
      </div>
    );
  };

  const impactOpen = !!ev && k >= m.n + 2;
  const plate = (
    <div className={`cd-plate ${wide ? 'h-[204px]' : 'min-h-[86px]'} ${impactOpen ? '' : 'grid place-items-center'}`} data-open={impactOpen ? 'true' : 'false'} aria-live="polite">
      {impactOpen && m.impact ? (
        <motion.div className="h-full p-3 flex flex-col" initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <div className="xp-mono text-[9px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {m.impact.kicker ?? 'Akhir rantai'}
          </div>
          <div className="xp-serif text-[15px] leading-[1.18] mt-1">{m.impact.title}</div>
          {m.impact.text && (
            <p className="text-[11px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)', display: '-webkit-box', WebkitLineClamp: wide ? 4 : 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {m.impact.text}
            </p>
          )}
          <div className="mt-auto pt-2 flex flex-wrap gap-1">
            {(m.impact.chips ?? []).map((ch, j) => (
              <span key={ch.label} className="xp-mono text-[9.5px] px-1.5 py-[1px] rounded wm-pop" style={{ animationDelay: `${j * 90}ms`, background: ch.tone === 'good' ? 'rgba(20,120,80,0.14)' : ch.tone === 'bad' ? 'rgba(200,60,10,0.13)' : 'rgba(26,25,21,0.07)', color: ch.tone === 'good' ? '#0f6b45' : ch.tone === 'bad' ? '#a8360c' : 'var(--xp-paper-ink-2)' }}>
                {ch.label} {ch.delta}
              </span>
            ))}
          </div>
        </motion.div>
      ) : (
        <div className="text-center px-3">
          <div className="xp-serif text-[26px] leading-none wm-blink" style={{ color: 'rgba(237,232,221,0.3)' }} aria-hidden>
            ?
          </div>
          <div className="cd-zone mt-2">{m.impact?.kicker ?? 'Akhir rantai'}</div>
        </div>
      )}
    </div>
  );

  const track = (
    <div className={`relative ${shake === 'track' ? 'cd-shake' : ''}`}>
      <div
        role="list"
        aria-label={`Rantai akibat dari ${m.source.label}, ${m.n} posisi`}
        className={wide ? 'grid items-start' : 'flex flex-col'}
        style={wide ? { gridTemplateColumns: `minmax(96px,0.8fr) ${Array(m.n).fill('30px minmax(0,1fr)').join(' ')} 30px minmax(150px,1.2fr)` } : undefined}
      >
        <div>{source}</div>
        {Array.from({ length: m.n }, (_, i) => [joint(i), groove(i)])}
        {joint(m.n)}
        {plate}
      </div>
      {wide && <div className="cd-floor" style={{ top: H - 6, bottom: 'auto' }} />}
    </div>
  );

  const focusCard = building ? card(focus) : null;
  const bubble = wide && (
    <div className="mt-6 mx-auto max-w-[680px] h-[76px]">
      <AnimatePresence mode="wait">
        {focusCard && (
          <motion.div key={focusCard.id} className="cd-bubble px-4 py-2.5" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
            <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {chain.includes(focusCard.id) ? `Posisi ${chain.indexOf(focusCard.id) + 1}` : 'Di meja'} · {focusCard.kicker}
            </div>
            <p className="xp-serif text-[14.5px] leading-snug mt-0.5 line-clamp-2" style={{ color: 'var(--xp-paper-ink)' }}>
              <b className="font-medium">{focusCard.label}.</b> {focusCard.detail}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const trayW = wide ? 188 : 176;
  const trayH = wide ? 86 : 78;
  const tray = (
    <div
      ref={trayRef}
      role="list"
      aria-label="Domino akibat di meja"
      className={`flex gap-3 ${wide ? 'flex-wrap justify-center px-2 pt-2 pb-1' : 'overflow-x-auto xp-noscroll px-3 pt-3 pb-1'} ${drag && drag.over === 'tray' ? 'rounded-2xl' : ''}`}
      style={drag && drag.over === 'tray' && drag.from !== 'tray' ? { background: 'rgba(143,179,255,0.06)' } : undefined}
    >
      {m.cards.map((c) => {
        const at = chain.indexOf(c.id);
        const size = { width: trayW, height: trayH, flex: 'none' };
        if (at >= 0)
          return (
            <div key={`${c.id}-ph`} role="listitem" style={size}>
              <button
                type="button"
                className="cd-tray-ph w-full h-full grid place-items-center xp-mono text-[9.5px] tracking-[0.14em] uppercase px-2 text-center"
                style={{ color: 'rgba(143,179,255,0.75)' }}
                onClick={() => removeId(c.id)}
                disabled={!building}
                aria-label={`${c.label} berdiri di posisi ${at + 1}. Ketuk untuk mengembalikan.`}
              >
                <span>
                  {c.label}
                  <br />
                  <span style={{ color: 'var(--xp-ink-4)' }}>di posisi {at + 1}</span>
                </span>
              </button>
            </div>
          );
        return (
          <div key={c.id} role="listitem" style={size}>
            <motion.button
              type="button"
              layoutId={reduce ? undefined : `cd-${c.id}`}
              data-testid={`card-${c.id}`}
              className={`cd-tile w-full h-full ${shake === c.id ? 'cd-shake' : ''}`}
              style={{ touchAction: wide ? 'none' : 'pan-x', opacity: drag?.id === c.id ? 0.3 : 1 }}
              initial={reduce ? false : { y: 30, opacity: 0 }}
              animate={{ y: focus === c.id && wide ? -6 : 0, opacity: drag?.id === c.id ? 0.3 : 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              onPointerDown={(e) => onDown(e, c.id, 'tray')}
              onClick={() => tapTray(c.id)}
              onMouseEnter={() => setFocus(c.id)}
              onMouseLeave={() => setFocus((f) => (f === c.id ? null : f))}
              onFocus={() => setFocus(c.id)}
              disabled={!building}
              aria-label={`${c.kicker}: ${c.label}. ${c.detail} Ketuk untuk menaruh di posisi berikutnya.`}
            >
              <Face c={c} orient="landscape" rank={0} />
            </motion.button>
          </div>
        );
      })}
    </div>
  );

  const meter = (
    <div className="flex items-center gap-2.5 xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={conf} aria-label={`Keyakinan rantai, dibaca dari ${links.length} pin`}>
      <span className="uppercase tracking-[0.16em]">Keyakinan</span>
      <span className="relative h-1.5 w-24 rounded-full overflow-hidden" style={{ background: 'rgba(237,232,221,0.1)' }}>
        <motion.span className="absolute inset-y-0 left-0 rounded-full" animate={{ width: `${conf}%` }} style={{ background: 'linear-gradient(90deg,#a8792f,#f6d48a)' }} />
      </span>
      <span style={{ color: 'var(--xp-caution)' }}>{conf}%</span>
      <span>
        · {links.length}/{m.n - 1} pin
      </span>
    </div>
  );

  const commitBar =
    phase === 'done' && ev ? (
      <Landed ev={ev} n={m.n} onReplay={onReplay} />
    ) : phase === 'run' ? (
      <div className="h-[52px] grid place-items-center xp-mono text-[11px] tracking-[0.18em] uppercase" style={{ color: 'var(--xp-ink-3)' }}>
        Rantai berjalan…
      </div>
    ) : (
      <div className="flex flex-col items-center gap-2">
        {meter}
        <CommitBar ready={full} hint={placed === 0 ? 'Tegakkan domino akibat di belakang domino pertama' : `Isi ${m.n - placed} posisi lagi`} label="Tahan untuk menjatuhkan domino pertama" onCommit={commit} />
      </div>
    );

  const table = (
    <div className={`cd-table ${wide ? 'px-8 pt-8 pb-7' : 'px-3 pt-4 pb-4'}`} ref={rootRef}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <span className="cd-zone">Rantai · {m.n} langkah</span>
        <span className="cd-zone hidden sm:inline">{building ? 'pin = yakin a ⇒ b' : phase === 'run' ? 'kenyataan berjalan' : 'kenyataan'}</span>
      </div>
      {track}
      {building && bubble}
      {phase === 'done' && ev && <Report m={m} ev={ev} chain={chain} card={card} wide={wide} reduce={reduce} />}
      {wide && building && (
        <div className="mt-2">
          <div className="cd-zone text-center mb-2">Domino di meja · ketuk atau seret ke rantai</div>
          {tray}
        </div>
      )}
    </div>
  );

  const ghost = drag && card(drag.id) && (
    <div className="cd-float" style={{ left: 0, top: 0, width: drag.w, height: drag.h, transform: `translate(${drag.x}px, ${drag.y}px) rotate(-3deg) scale(1.05)` }} aria-hidden>
      <div className="cd-tile h-full" style={{ boxShadow: '0 30px 60px -10px rgba(0,0,0,0.8), 4px 4px 0 -1px #b3a78e' }}>
        <Face c={card(drag.id)} orient={drag.from === 'tray' ? 'landscape' : orient} rank={typeof drag.over === 'number' ? drag.over + 1 : 0} detail={!wide && drag.from !== 'tray'} />
      </div>
    </div>
  );

  if (dock)
    return (
      <div className="w-full">
        {table}
        {!wide && building && tray}
        {ghost}
        <span className="sr-only" aria-live="polite">{say}</span>
      </div>
    );

  return (
    <ModuleStage
      chip="Ramalan rantai"
      chipTone="info"
      kicker={pack?.kicker}
      title={pack?.title}
      prompt={pack?.prompt}
      meta={<span className="xp-chip">{m.n} domino · eksperimental</span>}
      wide
      footer={
        wide ? (
          commitBar
        ) : (
          <div className="-mx-3 -mt-3">
            {building && tray}
            <div className="px-3 pt-3">{commitBar}</div>
          </div>
        )
      }
    >
      {table}
      {ghost}
      <span className="sr-only" aria-live="polite">
        {say}
      </span>
    </ModuleStage>
  );
}

/* ── the true chain, explained step by step ────────────────────────── */
function Report({ m, ev, chain, card, wide, reduce }) {
  return (
    <motion.div className="mt-7 grid gap-4" style={{ gridTemplateColumns: wide ? 'minmax(0,1fr) 260px' : '1fr' }} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.15 }}>
      <div className="cd-bubble p-4 min-w-0" data-testid="domino-report">
        <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
          Rantai sebenarnya · {m.source.label}
        </div>
        <ol className="mt-2 grid gap-2.5">
          {m.expected.map((id, i) => {
            const real = card(id);
            const p = ev.positions[i];
            const mine = card(chain[i]);
            return (
              <li key={id} className="grid gap-x-3" style={{ gridTemplateColumns: '22px minmax(0,1fr)' }}>
                <span className="xp-mono text-[12px] mt-0.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="xp-serif text-[15px]" style={{ color: 'var(--xp-paper-ink)' }}>
                      {real?.label}
                    </span>
                    <span className="xp-mono text-[10px]" style={{ color: p.verdict === 'hit' ? '#0f6b45' : p.verdict === 'shift' ? '#8a5a00' : '#a8360c' }}>
                      {p.verdict === 'hit' ? '✓ ramalanmu tepat' : `kamu: ${mine?.label} — ${POS_WORD[p.verdict]}${p.verdict === 'shift' ? ` (#${p.should + 1})` : ''}`}
                    </span>
                  </div>
                  {m.why[id] && (
                    <p className="text-[12px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink-2)' }}>
                      {m.why[id]}
                    </p>
                  )}
                  {p.verdict === 'false' && m.why[mine?.id] && (
                    <p className="text-[12px] leading-snug mt-0.5" style={{ color: '#a8360c' }}>
                      {m.why[mine.id]}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="grid gap-3 content-start min-w-0">
        <div className="rounded-2xl p-3" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(237,232,221,0.08)' }}>
          <div className="cd-zone">Sambungan</div>
          <div className="mt-2 grid gap-1.5">
            {ev.joints.map((j) => (
              <div key={j.i} className="flex items-center gap-2 text-[11.5px] leading-tight">
                <span className="h-2 w-2 rounded-full flex-none" style={{ background: TONE[j.verdict] }} />
                <span className="truncate" style={{ color: 'var(--xp-ink-2)' }}>
                  {j.i === 0 ? m.source.label : card(j.from)?.label} → {card(j.to)?.label}
                </span>
                <span className="ml-auto xp-mono text-[9.5px] flex-none" style={{ color: TONE[j.verdict] }}>
                  {JOINT_WORD[j.verdict]}
                  {j.pinned ? (j.verdict === 'strong' ? ' · pin ✓' : ' · pin patah') : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
        {ev.missed.length > 0 && (
          <div className="rounded-2xl p-3" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(237,232,221,0.08)' }}>
            <div className="cd-zone">Terlewat dari rantaimu</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ev.missed.map((id) => (
                <span key={id} className="xp-chip" style={{ color: 'var(--xp-info)', borderColor: 'rgba(143,179,255,0.4)' }}>
                  {card(id)?.label}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="rounded-2xl p-3" style={{ background: 'rgba(0,0,0,0.25)', border: '1px solid rgba(237,232,221,0.08)' }}>
          <div className="cd-zone">Kalibrasi</div>
          <p className="text-[12px] leading-snug mt-1.5" style={{ color: 'var(--xp-ink-2)' }}>
            Keyakinan <span className="xp-mono" style={{ color: 'var(--xp-caution)' }}>{ev.conf}%</span> · ketepatan <span className="xp-mono" style={{ color: 'var(--xp-ink)' }}>{ev.accuracy}%</span>. {CAL_WORD[ev.calibration]}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* ── after the chain has fallen ────────────────────────────────────── */
function Landed({ ev, n, onReplay }) {
  return (
    <motion.div className="mx-auto w-full max-w-[760px] flex flex-col sm:flex-row items-center gap-3" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex-1 min-w-0 flex flex-wrap justify-center sm:justify-start gap-1.5">
        <span className="xp-chip wm-pop" style={{ color: 'var(--xp-stable)', borderColor: 'rgba(98,255,182,0.35)' }}>
          Posisi tepat {ev.hits}/{n}
        </span>
        <span className="xp-chip wm-pop" style={{ color: 'var(--xp-ink)', animationDelay: '80ms' }}>
          Sambungan kuat {ev.strong}/{n}
        </span>
        {ev.pinnedTotal > 0 && (
          <span className="xp-chip wm-pop" style={{ color: 'var(--xp-caution)', borderColor: 'rgba(255,194,75,0.4)', animationDelay: '160ms' }}>
            Pin tepat {ev.pinnedRight}/{ev.pinnedTotal}
          </span>
        )}
      </div>
      {onReplay && (
        <button type="button" className="xp-btn h-10 text-[12.5px]" onClick={onReplay}>
          <RotateCcw className="h-3.5 w-3.5" /> Main lagi
        </button>
      )}
    </motion.div>
  );
}
