import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowClockwise,
  CheckCircle,
  Flag,
  Gauge,
  Plugs,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { ControlSlot } from '../overlays/ControlSlot.jsx';
import { ExperienceLayer } from '../overlays/ExperienceLayer.jsx';
import { ArenaStep } from './ArenaStep.jsx';
import { useArena } from './useArena.js';

function formatElapsed(startedAt) {
  if (!startedAt) return '0s';
  const elapsed = Math.max(0, Date.now() - startedAt);
  const minutes = Math.floor(elapsed / 60000);
  const seconds = Math.floor((elapsed % 60000) / 1000);
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function ArenaLoader() {
  return (
    <main className="arena-shell center-shell">
      <div className="loader-panel" role="status">
        <span className="loader-ring" aria-hidden="true" />
        <span>Loading arena state</span>
      </div>
    </main>
  );
}

function ArenaTerminalState({ status, onBack }) {
  const isComplete = status === 'completed';

  return (
    <main className="arena-shell center-shell">
      <section className="terminal-panel">
        {isComplete ? <CheckCircle size={32} weight="regular" /> : <Flag size={32} weight="regular" />}
        <h1>Arena {isComplete ? 'completed' : 'abandoned'}</h1>
        <p>The backend state is no longer active for this arena instance.</p>
        <button className="button button-void" type="button" onClick={onBack}>
          <X size={18} weight="regular" />
          <span>Close</span>
        </button>
      </section>
    </main>
  );
}

function EmptyArenaState({ arenaState, mode, error, onReload, onBack }) {
  return (
    <main className="arena-shell center-shell">
      <section className="empty-arena">
        <div className="empty-icon" aria-hidden="true">
          {error ? <WarningCircle size={28} weight="regular" /> : <Plugs size={28} weight="regular" />}
        </div>
        <p className="eyebrow">{mode === 'local' ? 'Local preview' : 'Backend arena'}</p>
        <h1>{error ? 'Arena state unavailable' : 'Waiting for active mission payload'}</h1>
        <p>
          {error ||
            'This arena has no active mission payload yet. Reload after Function Flow inserts modules for the current instance.'}
        </p>
        {arenaState ? (
          <dl className="state-list">
            <div>
              <dt>Arena instance</dt>
              <dd>{arenaState.arena_instance_id}</dd>
            </div>
            <div>
              <dt>Current run</dt>
              <dd>{arenaState.current_step || 0}</dd>
            </div>
          </dl>
        ) : null}
        <div className="button-row">
          <button className="button button-void" type="button" onClick={onReload}>
            <ArrowClockwise size={18} weight="regular" />
            <span>Reload</span>
          </button>
          <button className="button button-void" type="button" onClick={onBack}>
            <X size={18} weight="regular" />
            <span>Exit</span>
          </button>
        </div>
      </section>
    </main>
  );
}

export function ArenaShell({ mode = 'remote' }) {
  const params = useParams();
  const navigate = useNavigate();
  const arenaInstanceId = params.arenaInstanceId;
  const { arenaState, currentStep, error, isLoading, isSubmitting, reload, submitStep, setStatus } =
    useArena(arenaInstanceId, { mode });

  const statusItems = useMemo(() => {
    if (!arenaState) return [];
    return [
      { label: 'Run', value: arenaState.current_step || currentStep?.step_number || 0 },
      { label: 'Modules', value: currentStep?.modules?.length || 0 },
      { label: 'Outputs', value: arenaState.measurement_state?.total_outputs || 0 },
      { label: 'Elapsed', value: formatElapsed(arenaState.started_at) },
    ];
  }, [arenaState, currentStep]);

  if (isLoading) return <ArenaLoader />;

  if (!arenaState || error) {
    return (
      <EmptyArenaState
        mode={mode}
        error={error}
        arenaState={arenaState}
        onReload={reload}
        onBack={() => navigate('/arena')}
      />
    );
  }

  if (arenaState.status === 'completed' || arenaState.status === 'abandoned') {
    return <ArenaTerminalState status={arenaState.status} onBack={() => navigate('/arena')} />;
  }

  if (!currentStep) {
    return (
      <EmptyArenaState
        mode={mode}
        arenaState={arenaState}
        onReload={reload}
        onBack={() => navigate('/arena')}
      />
    );
  }

  return (
    <main className="arena-shell" data-mode={mode}>
      <ControlSlot stepId={currentStep.step_id} measurementState={arenaState.measurement_state} />
      <ExperienceLayer arenaState={arenaState} measurementState={arenaState.measurement_state} />

      <div className="arena-hud" aria-label="Arena status">
        <div className="arena-hud-title">
          <span className="brand-mark small" aria-hidden="true">
            NX
          </span>
          <span>NovaX Arena</span>
        </div>
        <div className="hud-metrics">
          {statusItems.map((item) => (
            <div key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </div>
          ))}
        </div>
        <div className="hud-actions">
          <button className="icon-button" type="button" onClick={reload} aria-label="Reload arena">
            <ArrowClockwise size={18} weight="regular" />
          </button>
          {mode === 'remote' ? (
            <button
              className="icon-button danger"
              type="button"
              onClick={() => setStatus('abandoned')}
              aria-label="Abandon arena"
            >
              <Flag size={18} weight="regular" />
            </button>
          ) : null}
          <button className="icon-button" type="button" onClick={() => navigate('/arena')} aria-label="Exit arena">
            <X size={18} weight="regular" />
          </button>
        </div>
      </div>

      <ArenaStep
        arenaState={arenaState}
        step={currentStep}
        isSubmitting={isSubmitting}
        onSubmit={submitStep}
      />

      <div className="arena-footer-meter" aria-hidden="true">
        <Gauge size={16} weight="regular" />
        <span>{mode === 'local' ? 'Local contract preview' : 'Connected to modular arena API'}</span>
      </div>
    </main>
  );
}
