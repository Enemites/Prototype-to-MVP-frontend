import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CaretLeft, CaretRight, CheckCircle, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { FlowEditor } from '../flow-editor/FlowEditor.jsx';
import {
  getModuleTitle,
  moduleNeedsInput,
  moduleRegistry,
  UnknownModule,
  unwrapPayload,
} from './modules.jsx';

function normalizeStepModules(step) {
  return Array.isArray(step?.modules) ? step.modules.filter(Boolean) : [];
}

function outputToBackendRecord(moduleId, record) {
  return {
    module_id: moduleId,
    value: record.value,
    captured_at: record.value?.captured_at || Date.now(),
  };
}

function getModuleType(module) {
  return String(module?.type || '').toLowerCase();
}

const missionProfiles = {
  text_output: {
    lane: 'Text',
    action: 'Acknowledge the briefing',
    signal: 'Context received',
  },
  implication: {
    lane: 'Implication',
    action: 'Read the confirmed consequence',
    signal: 'Consequence visible',
  },
  fast_implication: {
    lane: 'Fast Implication',
    action: 'Read the early consequence hint',
    signal: 'Hint visible',
  },
  text: {
    lane: 'Text Input',
    action: 'Write the smallest useful answer',
    signal: 'Reason captured',
  },
  text_input: {
    lane: 'Text Input',
    action: 'Write the tradeoff clearly',
    signal: 'Reason captured',
  },
  selection: {
    lane: 'Selection',
    action: 'Pick the move that survives pressure',
    signal: 'Decision locked',
  },
  adjustable_bar: {
    lane: 'Adjustable Bar',
    action: 'Balance the available budget',
    signal: 'Budget stabilized',
  },
  drag_and_drop: {
    lane: 'Drag and Drop',
    action: 'Put each operator where they matter',
    signal: 'Team aligned',
  },
  swipe: {
    lane: 'Swipe',
    action: 'Discard, keep, or flag every card',
    signal: 'Scope triaged',
  },
  visual_mission_board: {
    lane: 'Visual Mission Board',
    action: 'Operate the mission map and visual interaction layer',
    signal: 'Board state locked',
  },
  spatial_route_command: {
    lane: 'Spatial Route Command',
    action: 'Plot the route, deploy the unit, and lock the logistics path',
    signal: 'Route locked',
  },
  system_circuit_console: {
    lane: 'System Circuit Console',
    action: 'Patch the system signal through the right technical path',
    signal: 'Circuit stable',
  },
  prompt_suggestion_popup: {
    lane: 'Prompt Suggestion Popup',
    action: 'Click or dismiss the suggested arena action',
    signal: 'Suggestion resolved',
  },
  crisis_interrupt: {
    lane: 'Crisis Interrupt',
    action: 'Choose a response before the arena state drifts',
    signal: 'Crisis answered',
  },
  pulse_lock: {
    lane: 'Pulse Lock',
    action: 'Lock the moving pressure windows before they drift',
    signal: 'Pulse synced',
  },
  stake_wager: {
    lane: 'Stake Wager',
    action: 'Set confidence and risk before the next move',
    signal: 'Stake locked',
  },
  constraint_switchboard: {
    lane: 'Constraint Switchboard',
    action: 'Turn constraints on and read the tradeoff',
    signal: 'Constraints set',
  },
  consequence_domino: {
    lane: 'Consequence Domino',
    action: 'Build the consequence chain before it hits',
    signal: 'Chain mapped',
  },
  alternate_timeline: {
    lane: 'Replay / Alternate Timeline',
    action: 'Inspect the road not taken after commit',
    signal: 'What-if compared',
  },
  bot_council: {
    lane: 'Bot Council',
    action: 'Pick a teammate signal or reject the room',
    signal: 'Council resolved',
  },
  data: {
    lane: 'Data',
    action: 'Inspect the visualized arena state',
    signal: 'Data visible',
  },
  flow: {
    lane: 'Flow',
    action: 'Open the map and mark the minimum loop',
    signal: 'Loop mapped',
  },
  flow_input: {
    lane: 'Flow Input',
    action: 'Open the map and mark the minimum loop',
    signal: 'Loop mapped',
  },
  flow_output: {
    lane: 'Flow Output',
    action: 'Inspect the map before committing',
    signal: 'Flow visible',
  },
  auto_assignment: {
    lane: 'Auto Assignment',
    action: 'Inspect the system-generated assignment',
    signal: 'Assignment visible',
  },
  voting: {
    lane: 'Voting',
    action: 'Vote with the group signal',
    signal: 'Vote captured',
  },
  manual_assignment: {
    lane: 'Manual Assignment',
    action: 'Assign role or task manually',
    signal: 'Assignment locked',
  },
};

function getMissionProfile(module) {
  return missionProfiles[getModuleType(module)] || {
    lane: 'Unknown signal',
    action: 'Resolve this module payload',
    signal: 'Payload handled',
  };
}

function getMissionPhase(progressRatio, readyToSubmit) {
  if (readyToSubmit) return 'Commit window';
  if (progressRatio >= 0.75) return 'Locking';
  if (progressRatio >= 0.45) return 'Moving';
  if (progressRatio > 0) return 'Forming';
  return 'Drop zone';
}

function getCountdownRatio(measurementState) {
  const countdownMs = Number(
    measurementState?.countdown_ms ??
      measurementState?.countdownMs ??
      measurementState?.control?.countdown_ms ??
      measurementState?.countdown?.remaining_ms ??
      0
  );
  const totalMs = Number(
    measurementState?.countdown_total_ms ?? measurementState?.countdown?.total_ms ?? countdownMs
  );

  if (!countdownMs || !totalMs) return 1;
  return Math.max(0, Math.min(1, countdownMs / totalMs));
}

function formatArenaLabel(arenaId) {
  const value = String(arenaId || '');
  if (value === 'local-arena-preview') return 'local preview';
  if (value.length <= 18) return value || 'unknown';
  return `${value.slice(0, 8)}...${value.slice(-6)}`;
}

function getPressureState(progressRatio, countdownRatio, readyToSubmit) {
  if (readyToSubmit) return { label: 'Ready to commit', tone: 'stable' };
  if (countdownRatio <= 0.2) return { label: 'Critical', tone: 'critical' };
  if (countdownRatio <= 0.5 || progressRatio < 0.35) return { label: 'High pressure', tone: 'urgent' };
  return { label: 'Controlled pressure', tone: 'focused' };
}

function buildObjective(module, index, outputs) {
  const needsInput = moduleNeedsInput(module);
  const outputRecord = outputs[module.module_id];
  const complete = needsInput ? Boolean(outputRecord?.complete) : true;
  const profile = getMissionProfile(module);

  return {
    id: module.module_id,
    index,
    module,
    title: getModuleTitle(module),
    needsInput,
    complete,
    profile,
  };
}

function MissionBoard({
  arenaState,
  activeObjective,
  completedRequired,
  objectiveRows,
  progressPercent,
  readyToSubmit,
  requiredModules,
  pressureState,
  phase,
  onJumpToModule,
}) {
  const unresolved = Math.max(0, requiredModules.length - completedRequired);
  const activeCopy = activeObjective
    ? `${activeObjective.profile.action}: ${activeObjective.title}`
    : 'All required lanes are locked. Commit the arena run.';
  const consequenceCopy = readyToSubmit
    ? 'The trail is ready to become input for the next arena move.'
    : `${unresolved} unresolved lane${unresolved === 1 ? '' : 's'} can still change the outcome.`;

  return (
    <div className="mission-board" aria-label="Mission control">
      <div className="mission-brief">
        <p className="eyebrow">Active situation / Run {arenaState.current_step}</p>
        <h2>{phase}</h2>
        <p>{activeCopy}</p>
      </div>

      <div className={`pressure-panel ${pressureState.tone}`}>
        <div className="pressure-copy">
          <span>Pressure</span>
          <strong>{pressureState.label}</strong>
        </div>
        <div className="pressure-track" aria-hidden="true">
          <span style={{ width: `${progressPercent}%` }} />
        </div>
        <p>{completedRequired}/{requiredModules.length} required objectives locked</p>
      </div>

      <div className="team-channel" aria-label="Team channel">
        <div>
          <span>Ops</span>
          <p>{activeObjective ? activeObjective.profile.action : 'Lock the record now.'}</p>
        </div>
        <div>
          <span>Consequence</span>
          <p>{consequenceCopy}</p>
        </div>
      </div>

      <div className="objective-rail" aria-label="Arena objective rail">
        {objectiveRows.map((objective) => {
          const isActive = activeObjective?.id === objective.id;
          const state = objective.complete ? 'locked' : isActive ? 'active' : 'queued';

          return (
            <button
              key={objective.id}
              className={`objective-node ${state}`}
              type="button"
              onClick={() => onJumpToModule(objective.id)}
              aria-current={isActive ? 'step' : undefined}
            >
              <span>{String(objective.index + 1).padStart(2, '0')}</span>
              <strong>{objective.profile.lane}</strong>
              <em>{objective.complete ? objective.profile.signal : isActive ? 'Now' : 'Queued'}</em>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ModuleRenderer({ module, outputRecord, onModuleOutput, onOpenFlow }) {
  const type = String(module.type || '').toLowerCase();
  const Component = moduleRegistry[type] || UnknownModule;
  const emitOutput = useCallback(
    (value, complete) => onModuleOutput(module.module_id, value, complete),
    [module.module_id, onModuleOutput]
  );

  return (
    <Component
      module={module}
      onOutput={emitOutput}
      onOpenFlow={onOpenFlow}
      savedOutput={outputRecord}
    />
  );
}

export function ArenaStep({ arenaState, step, isSubmitting, onSubmit }) {
  const modules = useMemo(() => normalizeStepModules(step), [step]);
  const [outputs, setOutputs] = useState({});
  const [activeFlowModule, setActiveFlowModule] = useState(null);
  const [submitState, setSubmitState] = useState('');
  const [deckIndex, setDeckIndex] = useState(0);
  const deckRef = useRef(null);
  const moduleRefs = useRef({});
  const deckScrollGuardRef = useRef(false);
  const deckScrollTimerRef = useRef(null);
  const submitInFlightRef = useRef(false);

  const handleModuleOutput = useCallback((moduleId, value, complete = true) => {
    setOutputs((current) => ({
      ...current,
      [moduleId]: { value, complete },
    }));
  }, []);

  const requiredModules = useMemo(
    () => modules.filter((module) => moduleNeedsInput(module)),
    [modules]
  );

  const missingRequired = useMemo(() => {
    return requiredModules.filter((module) => !outputs[module.module_id]?.complete);
  }, [outputs, requiredModules]);

  const readyToSubmit = missingRequired.length === 0;
  const completedRequired = requiredModules.length - missingRequired.length;
  const progressRatio = requiredModules.length ? completedRequired / requiredModules.length : 1;
  const progressPercent = Math.round(progressRatio * 100);
  const objectiveRows = useMemo(
    () => modules.map((module, index) => buildObjective(module, index, outputs)),
    [modules, outputs]
  );
  const activeObjective = useMemo(() => {
    return objectiveRows.find((objective) => objective.needsInput && !objective.complete) || null;
  }, [objectiveRows]);
  const selectedDeckIndex = objectiveRows.length ? Math.min(deckIndex, objectiveRows.length - 1) : 0;
  const selectedObjective = objectiveRows[selectedDeckIndex] || activeObjective;
  const phase = getMissionPhase(progressRatio, readyToSubmit);
  const pressureState = getPressureState(
    progressRatio,
    getCountdownRatio(arenaState.measurement_state),
    readyToSubmit
  );

  function getDeckScrollLeft(nextIndex) {
    const deck = deckRef.current;
    const targetObjective = objectiveRows[nextIndex];
    const targetNode = targetObjective ? moduleRefs.current[targetObjective.id] : null;
    if (!deck || !targetNode) return 0;
    return Math.max(0, targetNode.offsetLeft - deck.offsetLeft);
  }

  function scrollDeckToIndex(nextIndex, behavior = 'auto') {
    const deck = deckRef.current;
    if (!deck) return;
    const left = getDeckScrollLeft(nextIndex);
    deckScrollGuardRef.current = true;
    deck.scrollLeft = left;
    deck.scrollTo({
      left,
      behavior,
    });
    window.clearTimeout(deckScrollTimerRef.current);
    deckScrollTimerRef.current = window.setTimeout(() => {
      deckScrollGuardRef.current = false;
    }, 260);
  }

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      scrollDeckToIndex(selectedDeckIndex, 'auto');
    });
    return () => cancelAnimationFrame(frameId);
  }, [objectiveRows.length, selectedDeckIndex]);

  useEffect(() => {
    return () => window.clearTimeout(deckScrollTimerRef.current);
  }, []);

  function jumpToModule(moduleId) {
    const nextIndex = objectiveRows.findIndex((objective) => objective.id === moduleId);
    if (nextIndex >= 0) {
      setDeckIndex(nextIndex);
      scrollDeckToIndex(nextIndex);
    }
    deckRef.current?.closest('.interaction-deck')?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }

  function moveDeck(direction) {
    if (!objectiveRows.length) return;
    setDeckIndex((currentIndex) => {
      const nextIndex = Math.max(0, Math.min(objectiveRows.length - 1, currentIndex + direction));
      requestAnimationFrame(() => scrollDeckToIndex(nextIndex));
      return nextIndex;
    });
  }

  function handleDeckScroll() {
    if (deckScrollGuardRef.current) return;
    const deck = deckRef.current;
    if (!deck?.clientWidth) return;
    const children = Array.from(deck.children);
    const nextIndex = children.reduce((closestIndex, child, index) => {
      const currentLeft = Math.max(0, child.offsetLeft - deck.offsetLeft);
      const closestLeft = Math.max(0, children[closestIndex].offsetLeft - deck.offsetLeft);
      return Math.abs(currentLeft - deck.scrollLeft) < Math.abs(closestLeft - deck.scrollLeft)
        ? index
        : closestIndex;
    }, 0);
    if (nextIndex !== deckIndex && nextIndex >= 0 && nextIndex < objectiveRows.length) {
      setDeckIndex(nextIndex);
    }
  }

  async function handleSubmit() {
    if (!readyToSubmit || isSubmitting || submitInFlightRef.current) return;
    submitInFlightRef.current = true;
    setSubmitState('');

    const moduleOutputs = Object.entries(outputs).map(([moduleId, record]) =>
      outputToBackendRecord(moduleId, record)
    );

    try {
      const updated = await onSubmit(moduleOutputs);
      setSubmitState(updated ? 'submitted' : 'failed');
    } finally {
      window.setTimeout(() => {
        submitInFlightRef.current = false;
      }, 250);
    }
  }

  function handleFlowSave(value) {
    if (!activeFlowModule) return;
    handleModuleOutput(activeFlowModule.module_id, value, true);
    setActiveFlowModule(null);
  }

  if (activeFlowModule) {
    return (
      <FlowEditor
        module={activeFlowModule}
        payload={unwrapPayload(activeFlowModule.payload)}
        onCancel={() => setActiveFlowModule(null)}
        onSave={handleFlowSave}
      />
    );
  }

  return (
    <section className="arena-step" aria-labelledby="arena-step-title">
      <div className="step-command">
        <div>
          <p className="eyebrow">Arena run {step.step_number}</p>
          <h1 id="arena-step-title">
            Active <span className="gradient-text gradient-process">mission lab</span>
          </h1>
          <p>
            Face the situation, test the interaction candidates, then lock the arena output.
          </p>
        </div>
        <div className="step-status">
          <div>
            <span>Arena</span>
            <strong>{formatArenaLabel(arenaState.arena_instance_id)}</strong>
          </div>
          <div>
            <span>Required</span>
            <strong>{requiredModules.length}</strong>
          </div>
          <div>
            <span>Ready</span>
            <strong>{requiredModules.length - missingRequired.length}</strong>
          </div>
        </div>
      </div>

      {modules.length ? (
        <MissionBoard
          arenaState={arenaState}
          activeObjective={selectedObjective}
          completedRequired={completedRequired}
          objectiveRows={objectiveRows}
          progressPercent={progressPercent}
          readyToSubmit={readyToSubmit}
          requiredModules={requiredModules}
          pressureState={pressureState}
          phase={phase}
          onJumpToModule={jumpToModule}
        />
      ) : null}

      {modules.length ? (
        <div className="interaction-deck" aria-label="Interaction deck">
          <header className="interaction-deck-header">
            <div>
              <p className="eyebrow">Interaction Deck</p>
              <h2>{selectedObjective?.profile.lane || 'Interaction screen'}</h2>
              <p>{selectedObjective?.title || 'Choose an interaction from the rail.'}</p>
            </div>
            <div className="interaction-deck-controls">
              <span className="deck-counter">
                {selectedDeckIndex + 1}/{objectiveRows.length}
              </span>
              <button
                className="button button-void compact"
                type="button"
                onClick={() => moveDeck(-1)}
                disabled={selectedDeckIndex === 0}
              >
                <CaretLeft size={18} />
                <span>Previous</span>
              </button>
              <button
                className="button button-void compact"
                type="button"
                onClick={() => moveDeck(1)}
                disabled={selectedDeckIndex >= objectiveRows.length - 1}
              >
                <span>Next</span>
                <CaretRight size={18} />
              </button>
            </div>
          </header>
          <div className="interaction-deck-track" ref={deckRef} onScroll={handleDeckScroll}>
          {objectiveRows.map((objective) => {
            const selected = selectedObjective?.id === objective.id;
            const state = objective.complete ? 'locked' : selected ? 'active' : 'queued';

            return (
              <article
                key={objective.id}
                ref={(node) => {
                  moduleRefs.current[objective.id] = node;
                }}
                className={`objective-module interaction-screen ${state} ${selected ? 'selected' : ''}`}
                data-module-type={getModuleType(objective.module)}
                data-objective-state={state}
              >
                <div className="objective-module-status" aria-hidden="true">
                  <span>{objective.profile.lane}</span>
                  <strong>{state}</strong>
                </div>
                <ModuleRenderer
                  module={objective.module}
                  outputRecord={outputs[objective.id]}
                  onModuleOutput={handleModuleOutput}
                  onOpenFlow={setActiveFlowModule}
                />
              </article>
            );
          })}
          </div>
        </div>
      ) : (
        <div className="no-modules">
          <WarningCircle size={24} weight="regular" />
          <h2>No modules loaded</h2>
          <p>The current arena run exists, but Function Flow has not inserted module payloads yet.</p>
        </div>
      )}

      <div className="submit-dock" aria-label="Arena output submission">
        <div className="submit-readiness">
          {missingRequired.length ? (
            <>
              <WarningCircle size={18} weight="regular" />
              <span>
                Waiting for {missingRequired.map((module) => getModuleTitle(module)).join(', ')}
              </span>
            </>
          ) : (
            <>
              <CheckCircle size={18} weight="regular" />
              <span>All required arena outputs are ready</span>
            </>
          )}
        </div>
        {submitState ? (
          <span className={`submit-state ${submitState}`}>{submitState}</span>
        ) : null}
        <button
          className="button button-brand"
          type="button"
          onClick={handleSubmit}
          onPointerDown={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
          disabled={!readyToSubmit || isSubmitting}
        >
          <PaperPlaneTilt size={18} weight="bold" />
          <span>{isSubmitting ? 'Submitting...' : 'Submit arena output'}</span>
        </button>
      </div>
    </section>
  );
}
