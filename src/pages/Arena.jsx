import { useState } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { modularArena, arenaError } from '../api/modularArena';
import { Lobby } from '../experience/Lobby';
import { ArenaStage } from '../experience/ArenaStage';
import { useSimWorld } from '../experience/sim/useSimWorld';
import { useLiveWorld } from '../experience/live/useLiveWorld';
import { SCENARIOS, scenarioById } from '../experience/sim/scenarios';
import { clearRun, doneOf, loadRun } from '../experience/sim/store';
import { AssessmentResults } from '../arena/AssessmentResults';
import '../experience/xp.css';

/**
 * /realms               → lobby
 * /realms?play=<id>     → demo simulation (no backend, no login)
 * /realms?id=<arena id> → live modular arena (backend world model)
 */
export default function Arena() {
  const [search, setSearch] = useSearchParams();
  const id = search.get('id');
  const play = search.get('play');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const authed = apiClient.auth.isAuthenticated();

  if (id) {
    if (!authed) return <Navigate to={`/login?redirect=${encodeURIComponent(`/realms?id=${id}`)}`} replace />;
    return <LiveArena key={id} arenaId={id} onExit={() => setSearch({})} />;
  }

  if (play && scenarioById(play)) return <SimArena key={play} scenarioId={play} onExit={() => setSearch({})} onSwitch={(next) => setSearch({ play: next })} />;

  async function generate(input) {
    setBusy(true);
    setError('');
    try {
      const result = await modularArena.generate({ ...input, environment_tag: 'focused' });
      setSearch({ id: result.arena_instance_id });
    } catch (e) {
      setError(arenaError(e));
    } finally {
      setBusy(false);
    }
  }

  return <Lobby onPlay={(sid) => setSearch({ play: sid })} onGenerate={generate} canGenerate={authed} generating={busy} error={error} />;
}

/**
 * One realm in the demo engine. A run left half-way opens where it was; the
 * debrief can also reopen the decision that carried the result, with
 * everything before it unchanged.
 */
function SimArena({ scenarioId, onExit, onSwitch }) {
  const scenario = scenarioById(scenarioId);
  const [game, setGame] = useState(() => ({ n: 0, from: loadRun(scenarioId, scenario.beats) }));
  const again = (from = null) => {
    clearRun(scenarioId);
    setGame((g) => ({ n: g.n + 1, from }));
  };
  return <SimRun key={game.n} scenarioId={scenarioId} from={game.from} onExit={onExit} onAgain={again} onSwitch={onSwitch} />;
}

function SimRun({ scenarioId, from, onExit, onAgain, onSwitch }) {
  const world = useSimWorld(scenarioId, { from });
  const at = SCENARIOS.findIndex((s) => s.id === scenarioId);
  // after a realm: one you have not played, else the next in line
  const order = [...SCENARIOS.slice(at + 1), ...SCENARIOS.slice(0, at)];
  const next = order.find((s) => !doneOf(s.id)) ?? order[0];
  return (
    <ArenaStage
      world={world}
      onExit={onExit}
      onReplay={() => onAgain()}
      onReplayFrom={(index) => onAgain({ ...world.log[index].before, log: world.log.slice(0, index) })}
      onNext={next ? () => onSwitch(next.id) : undefined}
      nextTitle={next?.title}
    />
  );
}

function LiveArena({ arenaId, onExit }) {
  const world = useLiveWorld(arenaId);
  if (world.phase === 'loading')
    return (
      <div className="xp-root grid place-items-center">
        <div className="xp-layer text-center px-6">
          {world.error ? (
            <>
              <p role="alert" className="xp-serif text-[20px]">
                {world.error}
              </p>
              <button className="xp-btn mt-5" onClick={world.actions.retry}>
                Coba kembali
              </button>
            </>
          ) : (
            <>
              <div className="relative h-px w-[220px] mx-auto overflow-hidden" style={{ background: 'var(--xp-line-2)' }}>
                <span className="absolute inset-y-0 w-1/3" style={{ background: 'var(--xp-ink)', animation: 'xp-scan 1s ease-in-out infinite' }} />
              </div>
              <p role="status" className="mt-4 text-[15px]" style={{ color: 'var(--xp-ink-2)' }}>
                Memuat realm…
              </p>
            </>
          )}
        </div>
      </div>
    );
  return <ArenaStage world={world} onExit={onExit} resultsSlot={world.phase === 'ended' ? <div className="mt-3 text-[14px]"><AssessmentResults arenaId={arenaId} /></div> : null} />;
}
