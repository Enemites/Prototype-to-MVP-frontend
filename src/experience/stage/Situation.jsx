import { useMemo, useState } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, HelpCircle, X } from 'lucide-react';
import { formatDelta } from '../model';
import { useReadAloud } from '../voice/useVoice';
import { resolveScene } from '../people/cast';
import { useVoiceChain } from './Narrative';
import { SceneCard } from './SceneCard';
import { MiniChart } from './MiniChart';

/** "minimal 4,0 bln" */
export const goalText = (v) => {
  const least = v.goal.atLeast != null;
  const n = (v.goal.atLeast ?? v.goal.atMost).toLocaleString('id-ID', { maximumFractionDigits: v.decimals ?? 0 });
  return `${least ? 'minimal' : 'maksimal'} ${n}${v.unit === '%' ? '%' : v.unit ? ` ${v.unit}` : ''}`;
};

/** On a dial the size of a thumb: "min 65%", "maks 4,5". */
export const goalShort = (v) => {
  const n = (v.goal.atLeast ?? v.goal.atMost).toLocaleString('id-ID', { maximumFractionDigits: v.decimals ?? 0 });
  return `${v.goal.atLeast != null ? 'min' : 'maks'} ${n}${v.unit === '%' ? '%' : v.unit?.length <= 3 ? ` ${v.unit}` : ''}`;
};

function useScene(world) {
  const { beat, scenario } = world;
  return useMemo(
    () => resolveScene(beat.scene, { role: scenario.role, advisor: scenario.advisor, stakeholders: world.stakeholders }),
    // the picture is the moment as it opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [beat.id]
  );
}

/** Problems that keep costing, in one line. */
function Still({ world }) {
  const list = world.threads.filter((t) => t.status !== 'resolved' && t.drain);
  if (!list.length) return null;
  return (
    <ul className="xp-still" aria-label="Masalah yang masih berjalan">
      {list.map((t) => (
        <li key={t.id}>
          {t.title}: <b>{costText(t, world.vitals).replace(' tiap keputusan', '')}</b>
        </li>
      ))}
    </ul>
  );
}

/**
 * The place and the people, one sentence that is the news, one that says what
 * makes it hard, and the question: all of it above the choices, on one page.
 */
export function Lead({ world, active }) {
  const { beat, scenario, screen, first } = world;
  const scene = useScene(world);
  const [help, setHelp] = useState(false);
  useVoiceChain([{ text: beat.headline, by: 'narrator', pri: 2, delay: 420, caption: false }], active);
  useReadAloud([first && scenario.roleLine, beat.headline, beat.story, screen.title], active);
  return (
    <header className="xp-lead">
      <div className="xp-lead-pic">
        <SceneCard scene={scene} height="100%" className="h-full" label={beat.headline} />
        <span className="xp-lead-clock">{beat.clock}</span>
      </div>
      <div className="xp-lead-text">
        <h1 className="xp-serif xp-headline">{beat.headline}</h1>
        <p className="xp-story">
          {first && <b>{scenario.roleLine} </b>}
          {beat.story}
        </p>
        <Still world={world} />
      </div>
      <div className="xp-lead-ask">
        <h2>{screen.title}</h2>
        {beat.hint && (
          <button type="button" aria-expanded={help} aria-label={help ? 'Tutup petunjuk' : 'Petunjuk'} title="Petunjuk" onClick={() => setHelp(!help)}>
            {help ? <X className="h-5 w-5" /> : <HelpCircle className="h-5 w-5" />}
          </button>
        )}
      </div>
      {help && (
        <div className="xp-lead-help">
          <p>
            <b>{scenario.advisor?.name}:</b> {beat.hint}
          </p>
          {beat.chart && <MiniChart chart={beat.chart} />}
        </div>
      )}
    </header>
  );
}

/** A live beat takes the whole screen, so its news has a page of its own. */
export function Situation({ world, onBegin }) {
  const { beat, scenario, first } = world;
  const scene = useScene(world);
  const present = useIsPresent();
  // the sentence is on the page already: heard, not captioned
  useVoiceChain([{ text: beat.headline, by: 'narrator', pri: 2, delay: 420, caption: false }], present);
  useReadAloud([first && scenario.roleLine, beat.headline, beat.story], present);
  return (
    <motion.section className="xp-decide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="xp-decide-scroll xp-scroll">
        <div className="xp-page xp-sit">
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
            <Still world={world} />
          </div>
        </div>
      </div>
      <div className="xp-bar" data-ready>
        <button type="button" className="xp-btn xp-btn-solid xp-cta" onClick={onBegin} autoFocus>
          Ambil kendali <ArrowRight className="h-4 w-4" />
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
