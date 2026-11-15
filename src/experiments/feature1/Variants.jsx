// EXPERIMENT · feature 1: the decision surfaces under test (V1–V5).
// V0 is the arena's real Dock (see the page). Each level adds one idea:
//   1 compact face, details on lift · 2 + fixed verbs · 3 + target & cost ·
//   4 + laid out on the tension axis · 5 choose inside the scene (no cards).

import { motion } from 'framer-motion';
import { Person } from '../../experience/people/Person';
import { Scene } from '../../experience/people/Scene';
import { VERBS, VERB_ORDER } from './annotations';
import { ObjectArt, OBJECTS, isObject } from './Props';

export const targetName = (o) => (isObject(o.target) ? OBJECTS[o.target].name : o.targetWho?.name ?? '');

function VerbBadge({ verb, big = false, tight = false }) {
  const V = VERBS[verb];
  if (!V) return null;
  const I = V.icon;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="grid place-items-center rounded-full shrink-0" style={{ width: big ? 34 : 26, height: big ? 34 : 26, background: V.color, color: '#15130f' }}>
        <I className={big ? 'h-[18px] w-[18px]' : 'h-[14px] w-[14px]'} strokeWidth={2.4} />
      </span>
      {/* in a tight row (the axis, on a phone) the icon carries the verb alone */}
      <span className={`xp-mono uppercase tracking-[0.12em] font-semibold ${tight ? 'hidden sm:inline' : ''}`} style={{ fontSize: big ? 12 : 10.5, color: 'var(--xp-paper-ink)' }}>
        {V.label}
      </span>
    </span>
  );
}

function TargetArt({ o, size = 58 }) {
  if (isObject(o.target)) return <ObjectArt kind={o.target} size={size} />;
  return <Person who={o.targetWho} mood={o.targetWho?.mood ?? 0} ghost={o.moods?.[o.targetWho?.id] ?? null} size={size} />;
}

function Details({ o }) {
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="overflow-hidden">
      <p className="xp-serif mt-2 text-[13px] leading-[1.4]" style={{ color: 'var(--xp-paper-ink-2)' }}>
        {o.description}
      </p>
      {o.tags?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {o.tags.map((t) => (
            <span key={t} className="xp-mono text-[10px] rounded px-1.5 py-0.5 border" style={{ borderColor: 'var(--xp-paper-line)', color: 'var(--xp-paper-ink-2)' }}>
              {t}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

/** V1–V4: cards whose face carries less and less text and more and more picture. */
export function CompactCards({ options, level, lifted, onLift, tension }) {
  let list = [...options];
  if (level >= 2) list.sort((a, b) => VERB_ORDER.indexOf(a.verb) - VERB_ORDER.indexOf(b.verb));
  if (level >= 4) list.sort((a, b) => a.axis - b.axis);
  const axis = level >= 4;
  return (
    <div>
      {axis && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-[12.5px] font-semibold">
            <span>← {tension[0]}</span>
            <span>{tension[1]} →</span>
          </div>
          <div className="relative mt-1.5 h-[6px] rounded-full" style={{ background: 'linear-gradient(90deg, #ff9a5a, #3a3631 50%, #5ec8ff)' }}>
            {list.map((o) => (
              <span key={o.id} className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2" style={{ left: `${((o.axis + 1) / 2) * 100}%`, background: lifted === o.id ? '#ede8dd' : '#15130f', borderColor: VERBS[o.verb]?.color }} />
            ))}
          </div>
        </div>
      )}
      <div role="listbox" aria-label="Pilihan" className={`grid gap-2.5 ${axis ? '' : 'grid-cols-2'} ${list.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'}`} style={axis ? { gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` } : undefined}>
        {list.map((o, i) => {
          const on = lifted === o.id;
          return (
            <motion.button
              key={o.id}
              type="button"
              role="option"
              aria-selected={on}
              onClick={() => onLift(on ? null : o.id)}
              className={`xp-paper text-left outline-none self-start min-w-0 ${axis ? 'p-2 sm:p-3' : 'p-3'}`}
              animate={{ y: on ? -8 : 0, boxShadow: on ? '0 16px 30px rgba(0,0,0,0.45)' : '0 4px 12px rgba(0,0,0,0.3)' }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              style={{ outline: on ? `2px solid ${level >= 2 ? VERBS[o.verb]?.color : 'var(--xp-ink)'}` : 'none', outlineOffset: 2 }}
            >
              <div className="flex items-start justify-between gap-1">
                {level >= 2 ? (
                  <VerbBadge verb={o.verb} big={level >= 3} tight={axis} />
                ) : (
                  <span className="xp-mono text-[10px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                    {o.kicker}
                  </span>
                )}
                <span className="xp-mono text-[10px] opacity-50">{i + 1}</span>
              </div>
              {level >= 3 && (
                <div className="mt-2 flex flex-col items-center">
                  <TargetArt o={o} size={axis ? 50 : 60} />
                  <span className={`mt-0.5 font-semibold text-center leading-tight ${axis ? 'text-[10.5px] sm:text-[11.5px]' : 'text-[11.5px]'}`} style={{ color: 'var(--xp-paper-ink-2)' }}>
                    {targetName(o)}
                  </span>
                </div>
              )}
              <div className={`xp-display leading-[1.05] ${axis ? 'mt-2 text-[11.5px] sm:text-[14px] break-words' : level >= 3 ? 'mt-2 text-[14px]' : 'mt-2 text-[17px]'}`} style={{ color: 'var(--xp-paper-ink)' }}>
                {o.label}
              </div>
              {level >= 3 && (
                <div className={`mt-2 inline-flex items-center gap-1 xp-mono ${axis ? 'rounded-md px-1.5 py-0.5 text-[9.5px] sm:text-[10.5px] sm:rounded-full sm:px-2' : 'rounded-full px-2 py-0.5 text-[10.5px]'}`} style={{ background: 'rgba(181,50,31,0.1)', color: '#9a2f1d' }}>
                  − {o.cost}
                </div>
              )}
              {on && !axis && <Details o={o} />}
            </motion.button>
          );
        })}
      </div>
      {/* on the axis the cards stay one row, so the lifted card's details open under it */}
      {axis && lifted && (
        <div className="xp-paper mt-3 px-3.5 py-2.5">
          <Details o={list.find((o) => o.id === lifted)} />
        </div>
      )}
    </div>
  );
}

const W = 640;
const H = 280;
const FLOOR = 252;

/** V5: no cards. The targets stand in the scene; tap one, its verb comes with it. */
export function SceneChoice({ options, setting, role, lifted, onLift, people }) {
  const pick = options.find((o) => o.id === lifted);
  const moods = pick?.moods ?? {};
  // people targets stand in the scene; you stand to the left
  const cast = [
    { who: { id: 'you', name: 'Kamu', role: role ?? '' }, pose: pick ? 'talk' : 'idle', x: 190, s: 0.92, mood: 0.1 },
    ...options
      .filter((o) => !isObject(o.target))
      .map((o) => {
        const base = people.find((p) => p.id === o.targetWho?.id);
        const on = lifted === o.id;
        return {
          who: o.targetWho,
          pose: on ? (moods[o.targetWho.id] ?? 0) >= 0 ? 'cheer' : 'crossed' : 'idle',
          x: o.at,
          s: on ? 1.08 : 0.96,
          flip: o.at > 320,
          mood: base?.mood ?? o.targetWho?.mood ?? 0,
          ghost: pick ? moods[o.targetWho.id] ?? null : null,
        };
      }),
  ];
  return (
    <div className="mx-auto max-w-[760px]">
      <div className="relative w-full rounded-[14px] overflow-hidden border" style={{ aspectRatio: `${W} / ${H}`, borderColor: 'var(--xp-line-2)' }}>
        <Scene setting={setting} cast={cast} height="100%" frame="full" />
        {/* things are drawn over the scene, standing on its floor */}
        {options
          .filter((o) => isObject(o.target))
          .map((o) => (
            <div key={`art-${o.id}`} className="absolute pointer-events-none" style={{ left: `${(o.at / W) * 100}%`, bottom: `${((H - FLOOR) / H) * 100}%`, width: '17%', transform: 'translateX(-50%)' }}>
              <motion.div animate={{ scale: lifted === o.id ? 1.08 : 1 }}>
                <ObjectArt kind={o.target} size="100%" />
              </motion.div>
            </div>
          ))}
        {/* every target carries its verb and is tappable */}
        {options.map((o) => {
          const V = VERBS[o.verb];
          const I = V.icon;
          const on = lifted === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-label={`${V.label} ${targetName(o)}: ${o.label}`}
              aria-pressed={on}
              onClick={() => onLift(on ? null : o.id)}
              className="absolute flex flex-col items-center justify-start rounded-[12px] outline-none"
              // the verb sits just above its target: a person's head, or the top of a thing
              style={{ left: `${(o.at / W) * 100}%`, top: isObject(o.target) ? '38%' : '10%', bottom: '6%', width: '17%', transform: 'translateX(-50%)', background: on ? 'rgba(237,232,221,0.08)' : 'transparent', boxShadow: on ? `inset 0 0 0 2px ${V.color}` : 'none' }}
            >
              <motion.span
                className="mt-1 inline-flex items-center gap-1 rounded-full pl-1 pr-2 py-0.5 shadow-lg"
                style={{ background: on ? V.color : 'rgba(20,19,17,0.82)', color: on ? '#15130f' : V.color, border: `1px solid ${V.color}` }}
                animate={{ y: on ? -2 : [0, -3, 0] }}
                transition={on ? { duration: 0.2 } : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <span className="grid place-items-center rounded-full" style={{ width: 18, height: 18, background: on ? 'rgba(0,0,0,0.12)' : V.color, color: '#15130f' }}>
                  <I className="h-[11px] w-[11px]" strokeWidth={2.6} />
                </span>
                <span className="xp-mono text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.1em] font-semibold">{V.label}</span>
              </motion.span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 min-h-[86px] rounded-[12px] border px-3.5 py-3" style={{ borderColor: 'var(--xp-line-2)', background: 'var(--xp-bg-2)' }}>
        {pick ? (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[15px] font-semibold" style={{ color: VERBS[pick.verb].color }}>
                {VERBS[pick.verb].label}
              </span>
              <span className="text-[15px] font-semibold">{targetName(pick)}</span>
              <span className="xp-mono text-[10.5px] rounded-full px-2 py-0.5" style={{ background: 'rgba(255,106,61,0.12)', color: '#ff9a7a' }}>
                − {pick.cost}
              </span>
            </div>
            <div className="xp-serif text-[15px] mt-1">{pick.label}.</div>
            <p className="xp-serif text-[13px] mt-1 leading-[1.4]" style={{ color: 'var(--xp-ink-3)' }}>
              {pick.description}
            </p>
          </>
        ) : (
          <p className="xp-mono text-[11px] tracking-[0.06em]" style={{ color: 'var(--xp-ink-3)' }}>
            Ketuk orang atau benda di adegan.
          </p>
        )}
      </div>
    </div>
  );
}
