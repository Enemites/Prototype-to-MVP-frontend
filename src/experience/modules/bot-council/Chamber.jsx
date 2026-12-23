// PLATFORM · Bot Council — the council chamber.
//
// A warm 3/4 diorama: advisors behind their desks in a shallow arc, each with
// a banker's lamp whose glow is their confidence and a row of coins that is
// their track record. Your seat is at the front; the brass seal on it is the
// decision. Drag the seal onto a desk to follow that advisor, drag it off to
// take it back, swipe a plaque down to reject. The SVG is pure scenery; every
// interactive thing (seats, bubbles, plaques, the seal) is an HTML layer
// positioned on the same grid, so it stays crisp, focusable and labelled.

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Rocket, ScanSearch, Coins, Eye, Users, Target, Scale, Link2, Hourglass } from 'lucide-react';
import { Advisor, Desk } from './Figures';
import { mulberry } from './paint';
import { synthesisFor } from './model';
import { sfx, haptic } from '../../sound';

export const PERSONA_ICON = { guardian: Shield, builder: Rocket, analyst: ScanSearch, steward: Coins, scout: Eye, advocate: Users, strategist: Target, skeptic: Scale };

export function chamberLayout(n, narrow) {
  const W = narrow ? 400 : 1000;
  const H = narrow ? 340 : 384;
  const margin = narrow ? 6 : 40;
  const step = (W - margin * 2) / Math.max(n, narrow ? 1 : 3);
  const s = narrow ? Math.min(0.8, step / 112) : Math.min(1.05, step / 205);
  const baseY = narrow ? 214 : 252;
  const seats = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0 : (i - (n - 1) / 2) / ((n - 1) / 2);
    return { x: W / 2 + (i - (n - 1) / 2) * step, y: baseY + t * t * (narrow ? 10 : 22) };
  });
  const hw = Math.min(110, (step * (narrow ? 0.94 : 0.9)) / 2 / s);
  return { W, H, step, s, hw, baseY, seats, home: { x: W / 2, y: H - (narrow ? 36 : 38) } };
}

const pct = (v, of) => `${(v / of) * 100}%`;

export function Chamber({ model, st, narrow, ghost, dragOver, setDragOver, done, onSelect, onHover, onSeal, onReject, onFollow, onCombine }) {
  const n = model.advisors.length;
  const L = useMemo(() => chamberLayout(n, narrow), [n, narrow]);
  const box = useRef(null);
  const seatRefs = useRef([]);
  const [drag, setDrag] = useState(null); // { x, y } in viewBox units while the seal is in hand
  const swipe = useRef(null);

  const conf = (a) => st.conf[a.id] ?? a.confidence;
  const stateOf = (a) =>
    st.rejectAll || st.rejected.includes(a.id) ? 'rejected' : st.followed.includes(a.id) ? 'followed' : st.challenged.includes(a.id) && st.selected === a.id ? 'challenged' : st.selected === a.id ? 'selected' : 'idle';
  const lampOf = (a) => {
    const k = stateOf(a);
    if (k === 'rejected') return 0;
    if (k === 'followed') return 1;
    return conf(a) * (st.deferred ? 0.45 : 1);
  };

  // where the seal rests
  const fIdx = st.followed.map((id) => model.advisors.findIndex((a) => a.id === id)).filter((i) => i >= 0);
  const restAt = useMemo(() => {
    if (fIdx.length === 2) {
      const [A, B] = fIdx.map((i) => L.seats[i]);
      return { x: (A.x + B.x) / 2, y: Math.max(A.y, B.y) + 72 * L.s, small: true };
    }
    if (fIdx.length === 1) {
      const A = L.seats[fIdx[0]];
      return { x: A.x, y: A.y - 9 * L.s, small: true };
    }
    return { ...L.home, small: false };
  }, [fIdx.join(','), L]); // eslint-disable-line react-hooks/exhaustive-deps

  const toBox = (e) => {
    const r = box.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * L.W, y: ((e.clientY - r.top) / r.height) * L.H };
  };
  const targetAt = (e) => {
    const els = document.elementsFromPoint?.(e.clientX, e.clientY) ?? [];
    for (const el of els) {
      const id = el.closest?.('[data-adv]')?.getAttribute('data-adv');
      if (id) return id;
    }
    return null;
  };

  const onSealDown = (e) => {
    if (done) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag(toBox(e));
    sfx.lift();
    haptic(8);
  };
  const onSealMove = (e) => {
    if (!drag) return;
    setDrag(toBox(e));
    const t = targetAt(e);
    if (t !== dragOver) {
      if (t) sfx.tick();
      setDragOver(t);
    }
  };
  const onSealUp = (e) => {
    if (!drag) return;
    const t = targetAt(e);
    setDrag(null);
    setDragOver(null);
    const rejectedT = t && (st.rejectAll || st.rejected.includes(t));
    if (t && !(st.followed.length === 1 && st.followed[0] === t)) onSeal(t, { rejected: rejectedT });
    else if (!t && st.followed.length) onSeal(null);
    else sfx.drop();
  };

  // keyboard: arrows move between seats, F follows, X rejects
  const onSeatKey = (e, i, a) => {
    if (done) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
      seatRefs.current[j]?.focus();
      onHover(model.advisors[j].id);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      onSelect(a.id);
    } else if (e.key.toLowerCase() === 'f') onFollow(a.id);
    else if (e.key.toLowerCase() === 'x') onReject(a.id);
  };

  const deco = useMemo(() => {
    const r = mulberry(n * 97 + 13);
    const windows = Array.from({ length: n + 1 }, (_, i) => {
      const x = L.W / 2 + (i - n / 2) * L.step;
      return { x, lights: Array.from({ length: 5 }, () => ({ dx: (r() - 0.5) * 0.7, dy: 0.45 + r() * 0.45, k: r() })) };
    });
    const planks = Array.from({ length: 7 }, (_, i) => L.baseY + 50 * L.s + Math.pow(i + 1, 1.45) * (narrow ? 7 : 8));
    return { windows, planks };
  }, [n, L, narrow]);

  const ww = Math.min(narrow ? 46 : 78, L.step * 0.34);
  const winTop = narrow ? 18 : 22;
  const winBot = L.baseY - 70 * L.s;
  const deskBottom = L.baseY + 46 * L.s;
  const speaking = narrow ? model.advisors.find((a) => a.id === (dragOver ?? st.selected)) : null;
  const sealPos = drag ?? restAt;

  return (
    <div ref={box} className="bc-chamber relative w-full select-none" style={{ aspectRatio: `${L.W} / ${L.H}`, '--bc-ar': L.W / L.H }}>
      <svg viewBox={`0 0 ${L.W} ${L.H}`} className="absolute inset-0 w-full h-full" aria-hidden>
        <defs>
          <linearGradient id="bc-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#17120f" />
            <stop offset="1" stopColor="#2c231d" />
          </linearGradient>
          <linearGradient id="bc-glass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2533" />
            <stop offset="1" stopColor="#263749" />
          </linearGradient>
          <radialGradient id="bc-warm">
            <stop offset="0" stopColor="#ffd27d" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd27d" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bc-spot">
            <stop offset="0" stopColor="#ede8dd" stopOpacity="0.22" />
            <stop offset="1" stopColor="#ede8dd" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="bc-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#201914" />
            <stop offset="1" stopColor="#120e0c" />
          </linearGradient>
        </defs>
        {/* back wall */}
        <rect x="0" y="0" width={L.W} height={L.baseY} fill="url(#bc-wall)" />
        <rect x="0" y="0" width={L.W} height="10" fill="#0f0c0a" />
        {deco.windows.map((w, i) => (
          <g key={i}>
            <path d={`M${w.x - ww / 2},${winBot} V${winTop + ww / 2} A${ww / 2},${ww / 2} 0 0 1 ${w.x + ww / 2},${winTop + ww / 2} V${winBot} Z`} fill="url(#bc-glass)" stroke="#3b2e25" strokeWidth={narrow ? 3 : 4} />
            {w.lights.map((l, k) => (
              <circle key={k} cx={w.x + l.dx * ww} cy={winTop + l.dy * (winBot - winTop)} r={narrow ? 1 : 1.5} fill="#ffd27d" opacity={0.3 + l.k * 0.5} className={l.k > 0.8 ? 'wm-blink' : undefined} style={{ animationDelay: `${l.k * 3}s` }} />
            ))}
            <path d={`M${w.x},${winTop + 2} V${winBot} M${w.x - ww / 2},${(winTop + winBot) / 2 + 10} H${w.x + ww / 2}`} stroke="#3b2e25" strokeWidth={narrow ? 1.5 : 2.5} />
          </g>
        ))}
        {/* wainscot */}
        <rect x="0" y={L.baseY - 58 * L.s} width={L.W} height={58 * L.s + 2} fill="#241c17" />
        <path d={`M0,${L.baseY - 58 * L.s} H${L.W}`} stroke="#4a3a2d" strokeWidth="2" />
        {Array.from({ length: Math.ceil(L.W / 46) }, (_, i) => (
          <rect key={i} x={i * 46 + 6} y={L.baseY - 50 * L.s} width="34" height={40 * L.s} rx="2" fill="none" stroke="rgba(0,0,0,0.3)" />
        ))}
        {/* floor + runner to your seat */}
        <rect x="0" y={L.baseY} width={L.W} height={L.H - L.baseY} fill="url(#bc-floor)" />
        {deco.planks.map((y, i) => (
          <path key={i} d={`M0,${y} H${L.W}`} stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
        ))}
        <path d={`M${L.W / 2 - (narrow ? 66 : 96)},${L.H} L${L.W / 2 + (narrow ? 66 : 96)},${L.H} L${L.W / 2 + (narrow ? 38 : 58)},${deskBottom} L${L.W / 2 - (narrow ? 38 : 58)},${deskBottom} Z`} fill="#3f211d" />
        <path d={`M${L.W / 2 - (narrow ? 58 : 86)},${L.H} L${L.W / 2 - (narrow ? 33 : 52)},${deskBottom + 3} M${L.W / 2 + (narrow ? 58 : 86)},${L.H} L${L.W / 2 + (narrow ? 33 : 52)},${deskBottom + 3}`} stroke="#9b7a45" strokeOpacity="0.55" strokeWidth="1.2" />
        {/* your pedestal */}
        <g transform={`translate(${L.home.x} ${L.home.y + (narrow ? 12 : 16)})`}>
          <ellipse rx={narrow ? 32 : 42} ry={narrow ? 9 : 12} cy="8" fill="rgba(0,0,0,0.4)" />
          <rect x={narrow ? -30 : -40} y="-2" width={narrow ? 60 : 80} height="10" fill="#2a1f18" />
          <ellipse rx={narrow ? 30 : 40} ry={narrow ? 8 : 11} cy="-2" fill="#4a3a2d" stroke="#6b513e" />
        </g>
        {/* spotlight under the one speaking */}
        {model.advisors.map((a, i) => {
          const on = st.selected === a.id || dragOver === a.id;
          return on ? <ellipse key={`sp${a.id}`} cx={L.seats[i].x} cy={deskBottom + 18} rx={L.step * 0.42} ry={narrow ? 14 : 20} fill="url(#bc-spot)" /> : null;
        })}
        {/* advisors then their desks */}
        {model.advisors.map((a, i) => (
          <Advisor key={a.id} a={a} x={L.seats[i].x} y={L.seats[i].y} s={L.s} hw={L.hw} lamp={lampOf(a)} state={stateOf(a)} speaking={st.selected === a.id && !done} delay={i * 0.37} />
        ))}
        {model.advisors.map((a, i) => (
          <Desk key={a.id} a={a} x={L.seats[i].x} y={L.seats[i].y} s={L.s} hw={L.hw} lamp={lampOf(a)} state={stateOf(a)} narrow={narrow} showTrack={model.params.show_track_record} Icon={PERSONA_ICON[a.persona]} />
        ))}
        {/* synthesis cord */}
        {fIdx.length === 2 && (
          <path
            d={`M${L.seats[fIdx[0]].x},${L.seats[fIdx[0]].y + 40 * L.s} Q${(L.seats[fIdx[0]].x + L.seats[fIdx[1]].x) / 2},${restAt.y + 26} ${L.seats[fIdx[1]].x},${L.seats[fIdx[1]].y + 40 * L.s}`}
            fill="none"
            stroke="#d7b46a"
            strokeWidth={narrow ? 2.5 : 3.5}
            strokeDasharray="1 0"
            className="bc-cord"
          />
        )}
      </svg>

      {/* ── HTML layer ── */}
      {/* speech: per desk on wide screens, one banner on phones */}
      {!narrow &&
        model.advisors.map((a, i) => {
          const k = stateOf(a);
          const challenged = st.challenged.includes(a.id) && a.challenge;
          const text = done ? (k === 'followed' ? a.reaction.followed : k === 'rejected' ? a.reaction.rejected : null) : challenged ? a.challenge.response : a.stance;
          if (!text) return null;
          const sel = st.selected === a.id || dragOver === a.id;
          return (
            <motion.div
              key={`b${a.id}${done ? 'r' : ''}${challenged ? 'c' : ''}`}
              className={`bc-bubble ${sel ? 'is-on' : ''} ${k === 'rejected' && !done ? 'is-off' : ''}`}
              style={{ left: pct(L.seats[i].x, L.W), top: pct(L.seats[i].y - 140 * L.s, L.H), width: pct(Math.min(232, L.step - 18), L.W) }}
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: k === 'rejected' && !done ? 0.45 : 1, y: sel ? -4 : 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22, delay: done ? i * 0.12 : 0.05 + i * 0.06 }}
              aria-hidden
            >
              {challenged && !done && <span className="bc-bubble-kick">↩ menjawab tantangan</span>}
              <span className="bc-bubble-text">{text}</span>
            </motion.div>
          );
        })}
      {narrow && (
        <div className="bc-banner" style={{ top: '2.5%' }} aria-live="polite">
          <AnimatePresence mode="wait">
            {speaking ? (
              <motion.div key={speaking.id + (st.challenged.includes(speaking.id) ? 'c' : '')} className="bc-banner-in" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
                <span className="bc-bubble-kick">
                  {speaking.name} · {speaking.role}
                  {st.challenged.includes(speaking.id) && speaking.challenge ? ' · menjawab' : ''}
                </span>
                <span className="bc-bubble-text">{st.challenged.includes(speaking.id) && speaking.challenge ? speaking.challenge.response : speaking.stance}</span>
                <span className="bc-banner-tail" style={{ left: `calc(${pct(L.seats[model.advisors.indexOf(speaking)].x, L.W)} - 8px)` }} />
              </motion.div>
            ) : (
              <motion.div key="hint" className="bc-banner-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {done ? 'Dewan sudah mendengar putusanmu.' : 'Ketuk seorang penasihat untuk mendengar sikapnya.'}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* seats: tap = listen, swipe the plaque down = reject */}
      {model.advisors.map((a, i) => {
        const S = L.seats[i];
        const k = stateOf(a);
        const top = S.y - 136 * L.s;
        const h = 46 * L.s + 136 * L.s;
        return (
          <button
            key={a.id}
            ref={(el) => (seatRefs.current[i] = el)}
            type="button"
            data-adv={a.id}
            className={`bc-seat ${st.selected === a.id ? 'is-sel' : ''} ${dragOver === a.id ? (k === 'rejected' ? 'is-over-bad' : 'is-over') : ''} ${ghost === a.id && !dragOver ? 'is-ghost' : ''}`}
            style={{ left: pct(S.x - L.step / 2 + 3, L.W), top: pct(top, L.H), width: pct(L.step - 6, L.W), height: pct(h, L.H) }}
            aria-pressed={st.selected === a.id}
            aria-label={`${a.name}, ${a.role}. Sikap: ${a.stance}. Keyakinan ${Math.round(conf(a) * 100)} persen.${k === 'followed' ? ' Diikuti.' : k === 'rejected' ? ' Ditolak.' : ''} Enter untuk mendengar, F untuk mengikuti, X untuk menolak.`}
            aria-keyshortcuts="Enter F X ArrowLeft ArrowRight"
            disabled={done}
            onKeyDown={(e) => onSeatKey(e, i, a)}
            onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(a.id)}
            onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}
            onPointerDown={(e) => (swipe.current = { id: a.id, x: e.clientX, y: e.clientY, t: performance.now() })}
            onPointerUp={(e) => {
              const sw = swipe.current;
              swipe.current = null;
              if (!sw || sw.id !== a.id) return;
              const dy = e.clientY - sw.y;
              const dx = e.clientX - sw.x;
              if (dy > 34 && Math.abs(dx) < 40) onReject(a.id);
              else if (Math.abs(dy) < 12 && Math.abs(dx) < 12) onSelect(a.id);
            }}
            onPointerCancel={() => (swipe.current = null)}
            onClick={(e) => e.detail === 0 && onSelect(a.id)}
          />
        );
      })}

      {/* plaques (HTML so names stay readable at any size) */}
      {model.advisors.map((a, i) => {
        const S = L.seats[i];
        const k = stateOf(a);
        const heard = st.inspected.includes(a.id);
        return (
          <div key={`p${a.id}`} className={`bc-plaque-h ${k === 'rejected' ? 'is-flipped' : ''} ${k === 'followed' ? 'is-followed' : ''}`} style={{ left: pct(S.x, L.W), top: pct(S.y + 22 * L.s, L.H) }} aria-hidden>
            <span className="bc-plaque-face">
              {a.name}
              {heard && <span className="bc-heard" title="sudah didengar" />}
            </span>
            <span className="bc-plaque-back">Ditolak</span>
            {k === 'followed' && <span className="bc-ribbon">{st.followed.length === 2 ? 'gabung' : 'diikuti'}</span>}
          </div>
        );
      })}

      {/* + combine chips */}
      {!done &&
        st.followed.length === 1 &&
        model.advisors.map((a, i) => {
          if (st.followed.includes(a.id) || st.rejected.includes(a.id)) return null;
          const syn = synthesisFor(model, st.followed[0], a.id);
          if (!syn) return null;
          const S = L.seats[i];
          return (
            <motion.button
              key={`c${a.id}`}
              type="button"
              className="bc-combine"
              style={{ left: pct(S.x, L.W), top: pct(S.y - 30 * L.s, L.H) }}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={() => onCombine(a.id)}
              aria-label={`Gabungkan dengan ${a.name}: ${syn.label}`}
              title={syn.stance}
            >
              <Link2 className="h-3 w-3" /> {narrow ? 'gabung' : `gabung · ${syn.label}`}
            </motion.button>
          );
        })}

      {/* the seal */}
      <motion.div
        className={`bc-seal ${drag ? 'is-drag' : ''} ${restAt.small && !drag ? 'is-placed' : ''} ${done ? 'is-done' : ''}`}
        style={{ touchAction: 'none' }}
        initial={false}
        animate={{ left: pct(sealPos.x, L.W), top: pct(sealPos.y, L.H), scale: drag ? 1.12 : restAt.small ? (narrow ? 0.62 : 0.72) : 1 }}
        transition={drag ? { left: { duration: 0 }, top: { duration: 0 }, scale: { type: 'spring', stiffness: 420, damping: 24 } } : { type: 'spring', stiffness: 320, damping: 24 }}
        onPointerDown={onSealDown}
        onPointerMove={onSealMove}
        onPointerUp={onSealUp}
        onPointerCancel={() => (setDrag(null), setDragOver(null))}
        role="img"
        aria-label={st.followed.length ? 'Stempel mandat ada di meja penasihat yang kamu ikuti. Seret keluar untuk menariknya kembali.' : 'Stempel mandat. Seret ke meja penasihat yang ingin kamu ikuti.'}
      >
        <SealArt />
        {!st.followed.length && !drag && !done && <span className="bc-seal-hint">{narrow ? 'seret ke penasihat' : 'klik orang yang sarannya kamu ikuti'}</span>}
      </motion.div>
      {st.deferred && !drag && (
        <div className="bc-defer" style={{ left: pct(L.home.x, L.W), top: pct(L.home.y - (narrow ? 44 : 58), L.H) }}>
          <Hourglass className="h-3.5 w-3.5" /> ditunda
        </div>
      )}

      <AnimatePresence>
        {done && (
          <motion.div className="bc-stamp" initial={{ opacity: 0, scale: 1.8, rotate: -14 }} animate={{ opacity: 1, scale: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 360, damping: 16, delay: 0.1 }} style={{ top: narrow ? '76%' : '81%' }}>
            Diputuskan
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SealArt() {
  return (
    <svg viewBox="-32 -46 64 70" width="64" height="70" aria-hidden>
      <ellipse cx="0" cy="18" rx="27" ry="8" fill="rgba(0,0,0,0.45)" />
      <path d="M-25,6 L-25,13 C-25,20 25,20 25,13 L25,6 Z" fill="#8a6a2c" />
      <ellipse cx="0" cy="6" rx="25" ry="8.5" fill="#d7b46a" stroke="#f2d48e" strokeWidth="1" />
      <ellipse cx="0" cy="6" rx="16" ry="5.2" fill="none" stroke="#8a6a2c" strokeWidth="1.4" />
      <path d="M-6,6 L-1.5,9 L7,3" fill="none" stroke="#8a6a2c" strokeWidth="2" strokeLinecap="round" />
      <path d="M-7,4 L-9,-24 C-9,-30 9,-30 9,-24 L7,4 Z" fill="#5a3a26" />
      <path d="M2,-28 C6,-28 9,-27 9,-24 L7,4 L3,4 Z" fill="rgba(0,0,0,0.25)" />
      <circle cx="0" cy="-33" r="10" fill="#6b4630" />
      <circle cx="-3" cy="-36" r="3.4" fill="rgba(255,255,255,0.18)" />
    </svg>
  );
}
