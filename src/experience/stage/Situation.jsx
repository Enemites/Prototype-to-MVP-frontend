import { useMemo } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { formatDelta } from '../model';
import { useReadAloud } from '../voice/useVoice';
import { resolveScene } from '../people/cast';
import { useVoiceChain } from './Narrative';
import { SceneCard } from './SceneCard';
import { MiniChart } from './MiniChart';

/** "≥ 4,0 bln" */
export const goalText = (v) => {
  const least = v.goal.atLeast != null;
  const n = (v.goal.atLeast ?? v.goal.atMost).toLocaleString('id-ID', { maximumFractionDigits: v.decimals ?? 0 });
  return `${least ? 'minimal' : 'maksimal'} ${n}${v.unit === '%' ? '%' : v.unit ? ` ${v.unit}` : ''}`;
};

/**
 * What is happening, before anything is asked: the place and the people, one
 * sentence that is the news, and one chart whose title says what to see in it.
 * The first one also says who you are and what counts as having done well.
 */
export function Situation({ world, onBegin }) {
  const { beat, scenario, first } = world;
  const scene = useMemo(
    () => resolveScene(beat.scene, { role: scenario.role, advisor: scenario.advisor, stakeholders: world.stakeholders }),
    [beat.scene, scenario, world.stakeholders]
  );
  const present = useIsPresent();
  // the sentence is on the page already: heard, not captioned
  useVoiceChain([{ text: beat.headline, by: 'narrator', pri: 2, delay: 420, caption: false }], present);
  useReadAloud([first && scenario.roleLine, beat.headline, beat.story], present);
  const draining = world.threads.filter((t) => t.status !== 'resolved' && t.drain);
  const goals = world.vitals.filter((v) => v.goal);
  return (
    <motion.section className="xp-decide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="xp-decide-scroll xp-scroll">
        <div className="xp-page xp-sit" data-first={first || undefined}>
          <div className="xp-sit-pic">
            <SceneCard scene={scene} height="100%" className="h-full" label={beat.headline} />
          </div>
          <div className="xp-sit-text" aria-live="polite">
            <p className="xp-clock">{beat.clock}</p>
            <h1 className="xp-serif xp-headline">{beat.headline}</h1>
            <p className="xp-story">
              {first && <b>{scenario.roleLine} </b>}
              {beat.story}
            </p>
            {first && goals.length > 0 && (
              <div className="xp-goals">
                <p className="xp-goals-t">Sasaranmu di keputusan terakhir</p>
                <ul>
                  {goals.map((v) => (
                    <li key={v.id}>
                      <b>{v.label}</b> {goalText(v)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {draining.length > 0 && (
              <ul className="xp-drains" aria-label="Masalah yang masih berjalan">
                {draining.map((t) => (
                  <li key={t.id}>
                    <b>{t.title}.</b> {costText(t, world.vitals)} sampai ada yang menanganinya.
                  </li>
                ))}
              </ul>
            )}
          </div>
          {beat.chart && (
            <div className="xp-sit-chart">
              <MiniChart chart={beat.chart} />
            </div>
          )}
        </div>
      </div>
      <div className="xp-bar" data-ready>
        <button type="button" className="xp-btn xp-btn-solid xp-cta" onClick={onBegin} autoFocus>
          {beat.live ? 'Ambil kendali' : beat.kind === 'reckon' ? 'Jawab mereka' : 'Lihat pilihanmu'} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.section>
  );
}

/** "Tenaga tim −3 tiap keputusan" */
export function costText(thread, vitals) {
  return `${Object.entries(thread.drain ?? {})
    .map(([id, [d]]) => {
      const v = vitals.find((x) => x.id === id);
      return v ? `${v.label} ${formatDelta({ decimals: Number.isInteger(d) ? 0 : 1 }, d)}` : null;
    })
    .filter(Boolean)
    .join(', ')} tiap keputusan`;
}
