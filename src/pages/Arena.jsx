import { useEffect, useState } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { modularArena, arenaError } from '../api/modularArena';
import { Lobby } from '../experience/Lobby';
import { ArenaStage } from '../experience/ArenaStage';
import { useSimWorld } from '../experience/sim/useSimWorld';
import { useLiveWorld } from '../experience/live/useLiveWorld';
import { SCENARIOS, scenarioById } from '../experience/sim/scenarios';
import { ENDING } from '../experience/model';
import { AssessmentResults } from '../arena/AssessmentResults';
import '../experience/xp.css';

/**
 * /arena               → lobby (dossiers, deal-a-situation, custom builder)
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
      const result = await modularArena.generate({ ...input, environment_tag: 'casual' });
      setSearch({ id: result.arena_instance_id });
    } catch (e) {
      setError(arenaError(e));
    } finally {
      setBusy(false);
    }
  }

  return <Lobby onPlay={(sid) => setSearch({ play: sid })} onGenerate={generate} canGenerate={authed} generating={busy} error={error} />;
}

function SimArena({ scenarioId, onExit, onSwitch }) {
  const [run, setRun] = useState(0);
  return <SimRun key={run} scenarioId={scenarioId} onExit={onExit} onReplay={() => setRun((r) => r + 1)} onSwitch={onSwitch} />;
}

function SimRun({ scenarioId, onExit, onReplay, onSwitch }) {
  const world = useSimWorld(scenarioId);
  useEffect(() => {
    if (!world.ending) return;
    try {
      const p = JSON.parse(localStorage.getItem('xp-progress') ?? '{}');
      p[scenarioId] = ENDING[world.ending.type]?.label ?? world.ending.type;
      localStorage.setItem('xp-progress', JSON.stringify(p));
    } catch {
      /* storage unavailable */
    }
  }, [world.ending, scenarioId]);
  // "next realm" walks the lobby's order, wrapping around
  const at = SCENARIOS.findIndex((s) => s.id === scenarioId);
  const next = SCENARIOS.length > 1 ? SCENARIOS[(at + 1) % SCENARIOS.length] : null;
  return <ArenaStage world={world} onExit={onExit} onReplay={onReplay} onNext={next ? () => onSwitch(next.id) : undefined} />;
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
              <p role="status" className="mt-4 xp-mono text-[11px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-ink-2)' }}>
                Membangun dunia…
              </p>
            </>
          )}
        </div>
      </div>
    );
  return <ArenaStage world={world} onExit={onExit} resultsSlot={world.phase === 'ended' ? <div className="mt-3 text-[14px]"><AssessmentResults arenaId={arenaId} /></div> : null} />;
}
