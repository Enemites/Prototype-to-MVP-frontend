import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowSquareOut,
  Database,
  GameController,
  PlugsConnected,
  Play,
  WarningCircle,
} from '@phosphor-icons/react';
import { ARENA_BASE_URL, ArenaApiError, startArena } from '../api/arenaApi.js';

const defaultArenaDefId = '00000000-0000-0000-0000-000000000101';
const defaultUserId = '00000000-0000-0000-0000-000000000201';

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function ArenaStart() {
  const navigate = useNavigate();
  const [arenaDefId, setArenaDefId] = useState(defaultArenaDefId);
  const [userId, setUserId] = useState(defaultUserId);
  const [existingArenaId, setExistingArenaId] = useState('');
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');

  const formState = useMemo(() => {
    return {
      canStart: isUuid(arenaDefId) && isUuid(userId) && !isStarting,
      canOpen: isUuid(existingArenaId) && !isStarting,
    };
  }, [arenaDefId, existingArenaId, isStarting, userId]);

  async function handleStart(event) {
    event.preventDefault();
    setError('');
    setIsStarting(true);

    try {
      const state = await startArena({ arenaDefId, userId });
      navigate(`/arena/${state.arena_instance_id}`);
    } catch (requestError) {
      const hint =
        requestError instanceof ArenaApiError && requestError.status === 500
          ? 'Backend rejected the arena start request. Check whether the database has matching arena/user rows.'
          : requestError.message;
      setError(hint);
    } finally {
      setIsStarting(false);
    }
  }

  function handleOpenExisting(event) {
    event.preventDefault();
    if (formState.canOpen) navigate(`/arena/${existingArenaId}`);
  }

  return (
    <main className="arena-entry">
      <section className="entry-hero" aria-labelledby="arena-entry-title">
        <div className="entry-brand">
          <span className="brand-mark" aria-hidden="true">
            NX
          </span>
          <span>NovaX Arena</span>
        </div>

        <div className="entry-grid">
          <div className="entry-copy">
            <p className="eyebrow">Modular arena frontend</p>
            <h1 id="arena-entry-title">
              Run the <span className="gradient-text gradient-technical">arena shell</span>
            </h1>
            <p>
              Open a live arena instance, start from explicit IDs, or inspect the local contract
              preview while the next backend horsemen are still being attached.
            </p>

            <div className="entry-status-grid" aria-label="Frontend scope">
              <div>
                <GameController size={20} weight="regular" />
                <span>Arena only</span>
              </div>
              <div>
                <PlugsConnected size={20} weight="regular" />
                <span>Module registry</span>
              </div>
              <div>
                <Database size={20} weight="regular" />
                <span>{ARENA_BASE_URL}</span>
              </div>
            </div>
          </div>

          <div className="entry-panel" aria-label="Arena launch controls">
            <form onSubmit={handleStart} className="entry-form">
              <label>
                <span>Arena definition ID</span>
                <input
                  value={arenaDefId}
                  onChange={(event) => setArenaDefId(event.target.value)}
                  spellCheck="false"
                />
              </label>
              <label>
                <span>User ID</span>
                <input
                  value={userId}
                  onChange={(event) => setUserId(event.target.value)}
                  spellCheck="false"
                />
              </label>
              <button className="button button-brand" type="submit" disabled={!formState.canStart}>
                <Play size={18} weight="bold" />
                <span>{isStarting ? 'Starting...' : 'Start backend arena'}</span>
              </button>
            </form>

            <form onSubmit={handleOpenExisting} className="entry-form secondary-form">
              <label>
                <span>Existing arena instance ID</span>
                <input
                  value={existingArenaId}
                  onChange={(event) => setExistingArenaId(event.target.value)}
                  placeholder="Paste arena_instance_id"
                  spellCheck="false"
                />
              </label>
              <button className="button button-void" type="submit" disabled={!formState.canOpen}>
                <ArrowSquareOut size={18} weight="regular" />
                <span>Open existing arena</span>
              </button>
            </form>

            <button className="button button-void full-width" type="button" onClick={() => navigate('/arena/local')}>
              <GameController size={18} weight="regular" />
              <span>Open local arena preview</span>
            </button>

            {error ? (
              <div className="entry-error" role="alert">
                <WarningCircle size={18} weight="regular" />
                <span>{error}</span>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
