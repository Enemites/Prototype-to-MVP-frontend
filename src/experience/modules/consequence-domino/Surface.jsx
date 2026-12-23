// PLATFORM · Consequence Domino, "Rantai Domino".
//
// The decision is the first domino and it has already been pushed. The player
// says what falls next, one domino at a time: a right answer stands up and
// falls at once with its reason on it, a wrong one says why not and drops out
// of the choices. Nothing is arranged in advance and nothing is held back.
// Content never draws: it fills the source, the cards, the rule and the impact.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ModuleStage } from '../kit/Frame';
import { sfx, haptic } from '../../sound';
import { useVoiceRun } from '../../voice/useVoiceRun';
import { normalize, actionData, choicesAt } from './model';
import './consequence-domino.css';

const PIP_MAP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function Pips({ n }) {
  const on = new Set(PIP_MAP[Math.min(6, n)]);
  return (
    <span className="cd-pips" aria-hidden>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="cd-pip" data-on={on.has(i) ? 'true' : 'false'} />
      ))}
    </span>
  );
}

export default function ConsequenceDominoSurface({ pack, mode = 'lab', onComplete, onChange }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const reduce = useReducedMotion();
  const [chain, setChain] = useState([]);
  const [wrong, setWrong] = useState([]); // ids already refused for the domino being asked
  const [misses, setMisses] = useState([]); // { at, id } over the whole run
  const [open, setOpen] = useState(false); // the end of the chain is on the table
  const [say, setSay] = useState('');
  const track = useRef(null);
  const at = chain.length;
  const asking = at < m.n;
  const choices = useMemo(() => (asking ? choicesAt(m, at) : []), [m, at, asking]);
  const card = useCallback((id) => m.cards.find((c) => c.id === id), [m]);
  const talk = useVoiceRun();

  const pick = useCallback(
    (id) => {
      if (!asking || wrong.includes(id)) return;
      if (id !== m.expected[at]) {
        sfx.thud?.();
        haptic([8, 24, 8]);
        setWrong((w) => [...w, id]);
        setMisses((x) => [...x, { at, id }]);
        setSay(`Bukan itu. ${m.expected.includes(id) ? 'Itu baru terjadi nanti.' : m.why[id] ?? ''}`);
        return;
      }
      sfx.drop();
      haptic(8);
      setTimeout(() => sfx.whoosh?.(), 260);
      setChain((c) => [...c, id]);
      setWrong([]);
      setSay(`${card(id).label}. ${m.why[id] ?? ''}`);
      if (at < 2) talk.say([[m.why[id], { by: 'narrator', pri: 2, delay: 240, caption: true }]]);
    },
    [asking, wrong, m, at, card, talk]
  );

  useEffect(() => {
    onChange?.(chain.length ? { ...actionData(m, chain, misses), ...(asking ? { partial: true } : {}) } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chain]);

  // the last domino falls onto the end of the chain
  useEffect(() => {
    if (asking) return undefined;
    const a = setTimeout(() => {
      setOpen(true);
      sfx.stamp?.();
      talk.say([[m.impact?.title, { by: 'narrator', pri: 1, delay: 200 }]], { next: true });
    }, reduce ? 0 : 620);
    const c = setTimeout(() => track.current?.querySelector('[data-now]')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 2150);
    const b = setTimeout(
      () => onComplete?.({ module_type: 'consequence_domino', feature_type: 'experimental_candidate', action_data: actionData(m, chain, misses), captured_at: new Date().toISOString() }),
      reduce ? 300 : 1700
    );
    return () => (clearTimeout(a), clearTimeout(b), clearTimeout(c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asking]);

  // on a small screen the newest domino is the one to look at
  useEffect(() => {
    if (!at) return;
    const el = track.current?.querySelector('[data-now]');
    el?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [at, open, reduce]);

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName)) return;
      const id = choices[Number(e.key) - 1];
      if (id) pick(id);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [choices, pick]);

  const fall = reduce ? {} : { initial: { rotate: 0, y: 14, opacity: 0 }, animate: { rotate: [0, 0, 'var(--fall)'], y: 0, opacity: 1 }, transition: { duration: 0.62, times: [0, 0.4, 1], ease: [0.5, 0, 0.6, 1], y: { duration: 0.2 }, opacity: { duration: 0.16 } } };
  const table = (
    <div className="cd-table" ref={track} style={{ '--n': m.n }}>
      <div className="cd-track" role="list" aria-label={`Rantai akibat dari ${m.source.label}`}>
        <div className="cd-cell" role="listitem">
          <motion.div className="cd-source" initial={reduce ? false : { rotate: 0 }} animate={{ rotate: reduce ? 0 : 'var(--fall)' }} transition={{ delay: 0.35, duration: 0.3, ease: 'easeIn' }}>
            <span className="cd-text">{m.source.label}</span>
            <Pips n={1} />
          </motion.div>
        </div>
        {Array.from({ length: m.n }, (_, i) => {
          const c = card(chain[i]);
          return (
            <div key={i} className="cd-cell" role="listitem" data-now={i === at - 1 && !open ? '' : undefined} data-testid={`groove-${i}`}>
              {c ? (
                <motion.div className="cd-tile" {...fall}>
                  <span className="cd-text">{c.label}</span>
                  <Pips n={i + 2} />
                </motion.div>
              ) : (
                <div className="cd-slot" data-next={i === at || undefined}>
                  {i === at ? '?' : ''}
                </div>
              )}
              {c && m.why[c.id] && (
                <motion.p className="cd-why" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
                  {m.why[c.id]}
                </motion.p>
              )}
            </div>
          );
        })}
        {m.impact && (
          <div className="cd-cell cd-end" role="listitem" data-now={open ? '' : undefined}>
            {open ? (
              <motion.div className="cd-plate" data-testid="cd-impact" initial={reduce ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
                <span className="cd-text">{m.impact.title}</span>
                <span className="cd-chips">
                  {(m.impact.chips ?? []).map((ch) => (
                    <span key={ch.label} data-tone={ch.tone}>
                      {ch.label} <b>{ch.delta}</b>
                    </span>
                  ))}
                </span>
              </motion.div>
            ) : (
              <div className="cd-slot cd-slot-end">{m.impact.kicker}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const ask = asking && (
    <div className="cd-ask" data-testid="cd-ask">
      <h2>{at === 0 ? 'Apa yang terjadi lebih dulu?' : at === m.n - 1 ? 'Dan akhirnya?' : 'Lalu apa?'}</h2>
      <div style={{ '--c': choices.length }}>
        {choices.map((id) => {
          const c = card(id);
          const no = wrong.includes(id);
          return (
            <button key={`${at}-${id}`} type="button" className={no ? 'cd-shake' : undefined} data-no={no || undefined} disabled={no} onClick={() => pick(id)} data-testid={`card-${id}`}>
              <b>{c.label}</b>
              {no && <small>{m.expected.includes(id) ? 'Itu baru terjadi nanti.' : m.why[id] ?? 'Itu tidak disebabkan keputusan ini.'}</small>}
            </button>
          );
        })}
      </div>
    </div>
  );
  const live = (
    <span className="sr-only" aria-live="polite">
      {say}
    </span>
  );

  if (mode === 'dock')
    return (
      <div className="w-full">
        {table}
        {ask && <div className="mt-4">{ask}</div>}
        {live}
      </div>
    );
  return (
    <ModuleStage title={pack?.title} prompt={pack?.prompt} wide footer={ask || null}>
      {table}
      {live}
    </ModuleStage>
  );
}
