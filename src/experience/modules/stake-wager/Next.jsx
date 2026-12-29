// PLATFORM · Stake Wager, new Lab version: how far out do you walk?
//
// Confidence is a feeling before it is a percentage, and everybody already owns
// the feeling of standing on a plank over a drop. Evidence is the weight that
// holds the plank down on the near side; what speaks against you hangs off the
// far end. You walk out as far as you dare: two rods of the abacus, one for being
// right and one for being wrong, fill up with every step on one scale. Past what
// the evidence can hold, the plank starts to tip. Same model and output as Surface.jsx.

import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import World from '../native/World';
import { actionData, fmt, normalize, wager } from './model';
import { buildScene } from './scene';
import './next.css';

const WEIGHT = { strong: 3, medium: 2, weak: 1, against: 2 };

/** How far the evidence can carry you: 0..1 of the plank. */
const holdOf = (m) => {
  const pro = m.evidence.filter((e) => e.strength !== 'against').reduce((s, e) => s + WEIGHT[e.strength], 0);
  const con = m.evidence.filter((e) => e.strength === 'against').reduce((s, e) => s + WEIGHT.against, 0);
  return pro + con ? Math.max(0.12, pro / (pro + con)) : 0.6;
};

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [c, setC] = useState(m.conf.start);
  const [moved, setMoved] = useState(false);
  const [out, setOut] = useState(false);
  const [why, setWhy] = useState(null);
  const [landed, setLanded] = useState(calm ? 99 : 0);
  const [lit, setLit] = useState(null);
  const world = useRef(null);
  const grip = useRef(false);
  const tier = useRef(null);
  const free = useRef(false); // the player took over, the intro stops talking
  const wg = wager(m, c);
  const hold = useMemo(() => holdOf(m), [m]);

  /* the evidence falls into place, one piece and one sentence at a time */
  useEffect(() => {
    if (calm) return undefined;
    const ts = [];
    let at = 1500;
    m.evidence.forEach((e, i) => {
      ts.push(setTimeout(() => {
        setLanded(i + 1);
        e.strength === 'against' ? sfx.loss() : sfx.thud();
        haptic(e.strength === 'strong' ? 24 : 12);
        if (!free.current) { setLit(e.id); cap.tell(e.label, { tone: e.strength === 'against' ? 'bad' : undefined }); }
      }, at));
      at += 900 + e.label.length * 34;
    });
    ts.push(setTimeout(() => { if (!free.current) setLit(null); }, at + 400));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, calm]);

  const k = (c - m.conf.min) / (m.conf.max - m.conf.min || 1); // 0..1 along the plank
  const over = Math.max(0, k - hold) / Math.max(0.08, 1 - hold);

  // being right and being wrong share one ruler, so the eye compares them for free
  const top = useMemo(() => Math.max(...[m.conf.min, m.conf.max, ...m.tiers.map((t) => t.conf[1])].map((x) => { const q = wager(m, x); return Math.max(q.reward, q.penalty); })) || 1, [m]);
  const items = useMemo(() => [
    { id: 'up', label: moved ? `Benar  +${fmt(m, wg.reward)}` : 'Kalau benar', health: moved ? wg.reward / top : 0, danger: null, coat: 'up', quiet: true, now: `${fmt(m, wg.reward)} ${m.budget.unit}` },
    { id: 'down', label: moved ? `Salah  −${fmt(m, wg.penalty)}` : 'Kalau salah', health: moved ? wg.penalty / top : 0, danger: null, coat: 'down', quiet: true, now: `${fmt(m, wg.penalty)} ${m.budget.unit}` },
  ], [m, moved, wg.reward, wg.penalty, top]);
  const down = useMemo(() => new Set(m.evidence.slice(0, landed).map((e) => e.id)), [m, landed]);
  const state = useMemo(() => ({ k, over, landed: down, lit, out, moved }), [k, over, down, lit, out, moved]);

  const set = (x) => {
    if (out) return;
    const s = m.conf.step || 1;
    const v = Math.max(m.conf.min, Math.min(m.conf.max, Math.round(x / s) * s));
    if (v === c && moved) return;
    if (!free.current) { free.current = true; setLit(null); }
    setMoved(true);
    setC(v);
    const q = wager(m, v);
    if (tier.current !== q.tier.id) {
      tier.current = q.tier.id;
      sfx.gain(Math.min(3, q.tier.index));
      haptic(10);
      cap.tell(q.tier.label, { tone: (v - m.conf.min) / (m.conf.max - m.conf.min) > hold ? 'bad' : undefined });
    } else sfx.tick();
  };
  const from = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    set(m.conf.min + ((world.current.scene.along(e.clientX - r.left, e.clientY - r.top) - 0.05) / 0.92) * (m.conf.max - m.conf.min));
  };
  const rock = (e) => {
    free.current = true;
    setLit(lit === e.id ? null : e.id);
    sfx.lift();
    cap.tell([e.label, e.detail], { tone: e.strength === 'against' ? 'bad' : undefined });
  };

  const commit = () => {
    if (out) return;
    setOut(true);
    sfx.stamp();
    setTimeout(() => onComplete?.({ module_type: 'stake_wager', feature_type: 'experimental_candidate', action_data: actionData(m, wg, why), captured_at: new Date().toISOString() }), calm ? 200 : 700);
  };

  const needWhy = m.justification.required && m.justification.options.length > 0;

  const words = (id) => `${id === 'up' ? 'Kalau kamu benar, tambah' : 'Kalau kamu salah, kurang'} ${fmt(m, id === 'up' ? wg.reward : wg.penalty)} ${m.budget.unit}.`;
  return (
    <World
      make={(stage) => buildScene(stage, {
        pro: m.evidence.filter((e) => e.strength !== 'against').map((e) => ({ id: e.id, w: WEIGHT[e.strength] })), con: m.evidence.filter((e) => e.strength === 'against'),
        tiers: m.tiers.slice(1).map((t) => 0.05 + ((t.conf[0] - m.conf.min) / (m.conf.max - m.conf.min)) * 0.92),
      })}
      state={state} items={items} words={words} title={m.title} about={m.prompt} cap={cap}
      foot={<CommitBar ready={moved && !out && (!needWhy || !!why)} hint={needWhy && moved ? 'Kenapa sejauh itu?' : 'Geser orangnya'} label="Berhenti di sini" onCommit={commit} />}
      aboveDock={needWhy && moved && !out && (
        <div className="pw-why" role="radiogroup" aria-label="Alasan">
          {m.justification.options.map((j) => <button key={j.id} type="button" role="radio" aria-checked={why === j.id} onClick={() => setWhy(j.id)}>{j.label}</button>)}
        </div>
      )}
    >
      {(api) => {
        world.current = api;
        return (
          <>
            <div className="pw-box" style={{ position: 'absolute', zIndex: 3, inset: 0, bottom: api.bottom, touchAction: 'none', cursor: out ? 'default' : 'ew-resize' }}
              onPointerDown={(e) => { if (out) return; e.currentTarget.setPointerCapture?.(e.pointerId); grip.current = true; from(e); }}
              onPointerMove={(e) => grip.current && from(e)}
              onPointerUp={() => { grip.current = false; }}
              onPointerCancel={() => { grip.current = false; }}
              role="slider" tabIndex={0} aria-label="Seberapa yakin" aria-valuemin={m.conf.min} aria-valuemax={m.conf.max} aria-valuenow={wg.confidence} aria-valuetext={`${wg.confidence} persen, ${wg.tier.label}. Kalau benar tambah ${fmt(m, wg.reward)}, kalau salah kurang ${fmt(m, wg.penalty)} ${m.budget.unit}`}
              onKeyDown={(e) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); set(c + d); } }}
            />
            {m.evidence.map((e, i) => i < landed && <button key={e.id} type="button" data-rock className="wd-hit" style={{ ...api.px(api.scene.spot(e.id)), width: 56, height: 56 }} onClick={() => rock(e)} aria-label={`${e.label}. ${e.detail}`} />)}
          </>
        );
      }}
    </World>
  );
}
