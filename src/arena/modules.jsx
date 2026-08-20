import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowBendUpLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChartBar,
  Check,
  CirclesThreePlus,
  FlowArrow,
  ListNumbers,
  SlidersHorizontal,
  Stack,
  TextT,
} from '@phosphor-icons/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function unwrapPayload(payload) {
  if (!payload || typeof payload !== 'object') return {};
  if (
    payload.data &&
    typeof payload.data === 'object' &&
    Object.keys(payload).every((key) => key === 'type' || key === 'data')
  ) {
    return { type: payload.type, ...payload.data };
  }
  return payload;
}

function getModuleType(module) {
  return String(module?.type || '').toLowerCase();
}

export function moduleNeedsInput(module) {
  const type = getModuleType(module);
  const payload = unwrapPayload(module?.payload);

  if (type === 'text_output') return Boolean(payload.requires_acknowledgment);
  if (type === 'text') {
    return Boolean(
      payload.requires_acknowledgment || payload.placeholder || payload.min_length || payload.max_length
    );
  }

  return [
    'selection',
    'adjustable_bar',
    'drag_and_drop',
    'swipe',
    'voting',
    'manual_assignment',
    'visual_mission_board',
    'spatial_route_command',
    'system_circuit_console',
    'prompt_suggestion_popup',
    'crisis_interrupt',
    'pulse_lock',
    'stake_wager',
    'constraint_switchboard',
    'consequence_domino',
    'alternate_timeline',
    'bot_council',
    'text_input',
    'flow',
    'flow_input',
  ].includes(type);
}

export function getModuleTitle(module) {
  const payload = unwrapPayload(module?.payload);
  const type = getModuleType(module);
  return (
    payload.title ||
    payload.prompt ||
    payload.content ||
    type
      .split('_')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  );
}

function wordCount(value) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function makeOutput(module, featureType, actionData) {
  return {
    module_type: module.type,
    feature_type: featureType,
    action_data: actionData,
    captured_at: Date.now(),
  };
}

function getSavedActionData(module, savedOutput) {
  if (savedOutput?.value?.action_data) return savedOutput.value.action_data;
  if (module?.user_output?.action_data) return module.user_output.action_data;
  if (module?.user_output?.value?.action_data) return module.user_output.value.action_data;
  if (module?.user_output && typeof module.user_output === 'object') return module.user_output;
  return {};
}

function ModuleFrame({ module, icon, eyebrow, children, aside }) {
  return (
    <section className="module-frame" data-module-type={module.type}>
      <header className="module-header">
        <div>
          <p className="eyebrow">{eyebrow || module.type}</p>
          <h2>{getModuleTitle(module)}</h2>
        </div>
        <div className="module-icon" aria-hidden="true">
          {icon}
        </div>
      </header>
      {children}
      {aside ? <footer className="module-aside">{aside}</footer> : null}
    </section>
  );
}

export function TextModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const startedAt = useRef(Date.now());
  const [response, setResponse] = useState(savedAction.response || '');
  const [editCount, setEditCount] = useState(Number(savedAction.edit_count || 0));
  const [acknowledged, setAcknowledged] = useState(Boolean(savedAction.acknowledged));
  const isInput =
    getModuleType(module) === 'text_input' ||
    Boolean(payload.placeholder || payload.min_length || payload.max_length);
  const content = payload.content || payload.prompt || '';
  const minLength = Number(payload.min_length || 0);
  const maxLength = Number(payload.max_length || 500);
  const words = wordCount(response);
  const complete = isInput ? words >= minLength && response.length <= maxLength : acknowledged;

  useEffect(() => {
    if (!isInput) return;
    onOutput(
      makeOutput(module, 'text_input', {
        response,
        word_count: words,
        edit_count: editCount,
        time_to_submit_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [complete, editCount, isInput, module, onOutput, response, words]);

  function acknowledge() {
    setAcknowledged(true);
    onOutput(
      makeOutput(module, 'text_output', {
        acknowledged: true,
        content,
        time_to_acknowledge_ms: Date.now() - startedAt.current,
      }),
      true
    );
  }

  if (!isInput) {
    return (
      <ModuleFrame module={module} icon={<TextT size={22} weight="regular" />} eyebrow="AI text">
        <div className="text-output">
          <p>{content}</p>
          {payload.requires_acknowledgment ? (
            <button
              className="button button-void compact"
              type="button"
              onClick={acknowledge}
              disabled={acknowledged}
            >
              <Check size={18} weight="regular" />
              <span>{acknowledged ? 'Acknowledged' : 'Acknowledge'}</span>
            </button>
          ) : null}
        </div>
      </ModuleFrame>
    );
  }

  return (
    <ModuleFrame
      module={module}
      icon={<TextT size={22} weight="regular" />}
      eyebrow="Open response"
      aside={
        <>
          <span>{words} words</span>
          {minLength ? <span>Minimum {minLength}</span> : null}
          <span>{response.length}/{maxLength}</span>
        </>
      }
    >
      <textarea
        className="arena-textarea"
        value={response}
        maxLength={maxLength}
        placeholder={payload.placeholder || 'Type your answer'}
        onChange={(event) => {
          setResponse(event.target.value);
          setEditCount((count) => count + 1);
        }}
      />
    </ModuleFrame>
  );
}

export function SelectionModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const options = Array.isArray(payload.options) ? payload.options : [];
  const variant = payload.variant || 'single';
  const minSelect = Number(payload.min_select || (variant === 'single' ? 1 : 0));
  const maxSelect = Number(payload.max_select || (variant === 'single' ? 1 : options.length || 1));
  const startedAt = useRef(Date.now());
  const [selected, setSelected] = useState(Array.isArray(savedAction.selected_ids) ? savedAction.selected_ids : []);
  const isComplete = selected.length >= minSelect && selected.length <= maxSelect;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'selection', {
        selected_ids: selected,
        time_to_decide_ms: Date.now() - startedAt.current,
      }),
      isComplete
    );
  }, [isComplete, module, onOutput, selected]);

  function toggleOption(id) {
    setSelected((current) => {
      if (variant === 'single') return [id];
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= maxSelect) return current;
      return [...current, id];
    });
  }

  return (
    <ModuleFrame
      module={module}
      icon={variant === 'ranked' ? <ListNumbers size={22} /> : <Check size={22} />}
      eyebrow={`${variant} selection`}
      aside={
        <>
          <span>{selected.length} selected</span>
          {variant === 'ranked' ? <span>Click order sets rank</span> : null}
        </>
      }
    >
      <div className="option-grid">
        {options.map((option) => {
          const isSelected = selected.includes(option.id);
          const rank = selected.indexOf(option.id) + 1;

          return (
            <button
              key={option.id}
              className={`feature-option ${isSelected ? 'selected' : ''}`}
              type="button"
              onClick={() => toggleOption(option.id)}
            >
              <span className="option-marker">{variant === 'ranked' && isSelected ? rank : ''}</span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </ModuleFrame>
  );
}

export function AdjustableBarModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const bars = useMemo(() => {
    if (Array.isArray(payload.bars) && payload.bars.length) return payload.bars;
    return [
      {
        id: 'value',
        label: payload.label || payload.prompt || 'Value',
        default: payload.default || 50,
        min: payload.min || 0,
        max: payload.max || 100,
      },
    ];
  }, [payload]);

  const initialValues = useMemo(() => {
    return bars.reduce((acc, bar) => {
      acc[bar.id] = Number(bar.default ?? bar.min ?? 0);
      return acc;
    }, {});
  }, [bars]);

  const startedAt = useRef(Date.now());
  const [values, setValues] = useState(savedAction.values || initialValues);
  const [adjustmentCount, setAdjustmentCount] = useState(Number(savedAction.adjustment_count || 0));
  const total = Number(payload.total || 100);
  const mode = payload.mode || 'single';
  const unit = payload.unit || '';
  const sum = Object.values(values).reduce((acc, value) => acc + Number(value || 0), 0);
  const linked = mode === 'linked';
  const isComplete = !linked || Math.abs(sum - total) < 1;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'adjustable_bar', {
        values,
        adjustment_count: adjustmentCount,
        time_to_submit_ms: Date.now() - startedAt.current,
      }),
      isComplete
    );
  }, [adjustmentCount, isComplete, module, onOutput, values]);

  function updateBar(bar, nextValue) {
    setValues((current) => ({
      ...current,
      [bar.id]: clamp(Number(nextValue), Number(bar.min ?? 0), Number(bar.max ?? 100)),
    }));
    setAdjustmentCount((count) => count + 1);
  }

  function normalizeLinked() {
    if (!linked || bars.length === 0) return;
    const last = bars[bars.length - 1];
    const others = bars
      .slice(0, -1)
      .reduce((acc, bar) => acc + Number(values[bar.id] || 0), 0);

    setValues((current) => ({
      ...current,
      [last.id]: clamp(total - others, Number(last.min ?? 0), Number(last.max ?? 100)),
    }));
    setAdjustmentCount((count) => count + 1);
  }

  return (
    <ModuleFrame
      module={module}
      icon={<SlidersHorizontal size={22} />}
      eyebrow="Allocation"
      aside={
        <>
          {linked ? <span>{sum}{unit} / {total}{unit}</span> : null}
          {linked && !isComplete ? <span>{total - sum}{unit} remaining</span> : null}
        </>
      }
    >
      <div className="bar-stack">
        {bars.map((bar) => {
          const value = Number(values[bar.id] || 0);
          const min = Number(bar.min ?? 0);
          const max = Number(bar.max ?? 100);
          return (
            <label className="slider-row" key={bar.id}>
              <span>{bar.label}</span>
              <input
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={(event) => updateBar(bar, event.target.value)}
              />
              <strong>{value}{unit}</strong>
            </label>
          );
        })}
      </div>
      {linked ? (
        <button className="button button-void compact" type="button" onClick={normalizeLinked}>
          <SlidersHorizontal size={18} />
          <span>Balance total</span>
        </button>
      ) : null}
    </ModuleFrame>
  );
}

export function DragDropModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const items = Array.isArray(payload.items) ? payload.items : [];
  const zones = Array.isArray(payload.zones) ? payload.zones : [];
  const allowUnassigned = payload.allow_unassigned !== false;
  const startedAt = useRef(Date.now());
  const [assignments, setAssignments] = useState(savedAction.assignments || payload.default_assignments || []);
  const [dragItemId, setDragItemId] = useState(null);
  const [reassignmentCount, setReassignmentCount] = useState(Number(savedAction.reassignment_count || 0));

  const assignedIds = assignments.map((assignment) => assignment.item_id);
  const unassigned = items.filter((item) => !assignedIds.includes(item.id));
  const unassignedIds = unassigned.map((item) => item.id);
  const complete = allowUnassigned || unassigned.length === 0;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'drag_and_drop', {
        assignments,
        reassignment_count: reassignmentCount,
        unassigned_items: unassignedIds,
        time_to_submit_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [assignments, complete, module, onOutput, reassignmentCount, unassignedIds.join('|')]);

  function capacityLeft(zoneId, nextAssignments = assignments) {
    const zone = zones.find((candidate) => candidate.id === zoneId);
    if (!zone?.capacity) return Infinity;
    const used = nextAssignments.filter((assignment) => assignment.zone_id === zoneId).length;
    return zone.capacity - used;
  }

  function assignItem(itemId, zoneId) {
    setAssignments((current) => {
      const withoutItem = current.filter((assignment) => assignment.item_id !== itemId);
      if (zoneId && capacityLeft(zoneId, withoutItem) <= 0) return current;
      return zoneId ? [...withoutItem, { item_id: itemId, zone_id: zoneId }] : withoutItem;
    });
    setReassignmentCount((count) => count + 1);
  }

  function cycleItem(itemId) {
    const current = assignments.find((assignment) => assignment.item_id === itemId);
    const currentIndex = zones.findIndex((zone) => zone.id === current?.zone_id);
    const withoutItem = assignments.filter((assignment) => assignment.item_id !== itemId);

    for (let offset = 1; offset <= zones.length; offset += 1) {
      const nextZone = zones[(currentIndex + offset) % zones.length];
      if (nextZone && capacityLeft(nextZone.id, withoutItem) > 0) {
        assignItem(itemId, nextZone.id);
        return;
      }
    }

    if (allowUnassigned) assignItem(itemId, null);
  }

  function dropInto(zoneId) {
    if (!dragItemId) return;
    assignItem(dragItemId, zoneId);
    setDragItemId(null);
  }

  return (
    <ModuleFrame module={module} icon={<Stack size={22} />} eyebrow="Resource allocation">
      <div className="drag-layout">
        <div className="item-bank">
          <h3>Unassigned</h3>
          {unassigned.length ? (
            unassigned.map((item) => (
              <button
                className="drag-item"
                key={item.id}
                type="button"
                draggable
                onClick={() => cycleItem(item.id)}
                onDragStart={() => setDragItemId(item.id)}
              >
                {item.label}
              </button>
            ))
          ) : (
            <p className="muted">All items assigned.</p>
          )}
        </div>

        <div className="drop-zone-grid">
          {zones.map((zone) => {
            const zoneAssignments = assignments.filter((assignment) => assignment.zone_id === zone.id);
            return (
              <div
                className="drop-zone"
                key={zone.id}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => dropInto(zone.id)}
              >
                <div className="zone-head">
                  <h3>{zone.label}</h3>
                  {zone.capacity ? <span>{zoneAssignments.length}/{zone.capacity}</span> : null}
                </div>
                <div className="zone-items">
                  {zoneAssignments.map((assignment) => {
                    const item = items.find((candidate) => candidate.id === assignment.item_id);
                    return (
                      <button
                        key={assignment.item_id}
                        className="drag-item assigned"
                        type="button"
                        draggable
                        onClick={() => assignItem(assignment.item_id, null)}
                        onDragStart={() => setDragItemId(assignment.item_id)}
                      >
                        {item?.label || assignment.item_id}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ModuleFrame>
  );
}

export function SwipeModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const cards = Array.isArray(payload.cards) ? payload.cards : [];
  const directionMap = {
    left: 'discard',
    stay: 'keep',
    right: 'flag',
    ...(payload.direction_map || {}),
  };
  const [decisions, setDecisions] = useState(Array.isArray(savedAction.decisions) ? savedAction.decisions : []);
  const [timePerCard, setTimePerCard] = useState(
    Array.isArray(savedAction.time_per_card_ms) ? savedAction.time_per_card_ms : []
  );
  const [dragState, setDragState] = useState({ active: false, startX: 0, offsetX: 0 });
  const cardStartedAt = useRef(Date.now());
  const currentCard = cards[decisions.length];
  const complete = cards.length > 0 && decisions.length === cards.length;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'swipe', {
        decisions,
        time_per_card_ms: timePerCard,
      }),
      complete
    );
  }, [complete, decisions, module, onOutput, timePerCard]);

  function decide(direction) {
    if (!currentCard) return;
    const decidedAt = Date.now();
    setDecisions((current) => [
      ...current,
      {
        card_id: currentCard.id,
        direction,
        decision: directionMap[direction] || direction,
      },
    ]);
    setTimePerCard((current) => [...current, decidedAt - cardStartedAt.current]);
    cardStartedAt.current = decidedAt;
  }

  function startDrag(event) {
    if (!currentCard) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragState({ active: true, startX: event.clientX, offsetX: 0 });
  }

  function moveDrag(event) {
    if (!dragState.active) return;
    setDragState((current) => ({
      ...current,
      offsetX: event.clientX - current.startX,
    }));
  }

  function endDrag() {
    if (!dragState.active) return;
    const offset = dragState.offsetX;
    setDragState({ active: false, startX: 0, offsetX: 0 });

    if (offset >= 90) {
      decide('right');
      return;
    }

    if (offset <= -90) {
      decide('left');
    }
  }

  function undo() {
    setDecisions((current) => current.slice(0, -1));
    setTimePerCard((current) => current.slice(0, -1));
    cardStartedAt.current = Date.now();
  }

  return (
    <ModuleFrame
      module={module}
      icon={<CirclesThreePlus size={22} />}
      eyebrow="Elimination"
      aside={<span>{decisions.length}/{cards.length}</span>}
    >
      {currentCard ? (
        <div
          className={`swipe-card interactive ${dragState.offsetX > 40 ? 'drag-right' : ''} ${dragState.offsetX < -40 ? 'drag-left' : ''}`}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={() => setDragState({ active: false, startX: 0, offsetX: 0 })}
          style={{
            transform: `translateX(${dragState.offsetX}px) rotate(${dragState.offsetX / 28}deg)`,
          }}
        >
          <p className="eyebrow">Card {decisions.length + 1}</p>
          <h3>{currentCard.label}</h3>
          <p>{currentCard.description}</p>
        </div>
      ) : (
        <div className="swipe-card complete">
          <Check size={22} />
          <h3>All cards decided</h3>
        </div>
      )}
      <div className="swipe-actions">
        <button className="button button-void compact" type="button" onClick={() => decide('left')} disabled={!currentCard}>
          <ArrowLeft size={18} />
          <span>{directionMap.left || 'left'}</span>
        </button>
        <button className="button button-void compact" type="button" onClick={() => decide('stay')} disabled={!currentCard}>
          <Check size={18} />
          <span>{directionMap.stay || 'keep'}</span>
        </button>
        <button className="button button-void compact" type="button" onClick={() => decide('right')} disabled={!currentCard}>
          <ArrowRight size={18} />
          <span>{directionMap.right || 'right'}</span>
        </button>
        <button className="icon-button" type="button" onClick={undo} disabled={!decisions.length} aria-label="Undo last card">
          <ArrowBendUpLeft size={18} />
        </button>
      </div>
    </ModuleFrame>
  );
}

function mapPercent(item, axis) {
  const value = axis === 'x' ? item?.x : item?.y;
  if (typeof value === 'number') return value;
  return Number.parseFloat(String(value || '50').replace('%', '')) || 50;
}

function percentStyle(item, axis) {
  const value = axis === 'x' ? item?.x : item?.y;
  if (typeof value === 'number') return `${value}%`;
  return value || '50%';
}

function parseMetricNumber(value) {
  const parsed = Number.parseFloat(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function riskToScore(risk) {
  if (typeof risk === 'number') return risk;
  const normalized = String(risk || '').toLowerCase();
  if (normalized.includes('critical')) return 88;
  if (normalized.includes('high')) return 78;
  if (normalized.includes('medium')) return 48;
  if (normalized.includes('low')) return 22;
  return 40;
}

export function SpatialRouteCommandModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const locations = Array.isArray(payload.locations) ? payload.locations : [];
  const routes = Array.isArray(payload.routes) ? payload.routes : [];
  const units = Array.isArray(payload.units) ? payload.units : [];
  const dropZones = Array.isArray(payload.drop_zones) ? payload.drop_zones : [];
  const stances = Array.isArray(payload.stances) ? payload.stances : [];
  const viewModes = Array.isArray(payload.view_modes) && payload.view_modes.length
    ? payload.view_modes
    : [
        { id: 'navigation', label: 'Navigation', effect: 'Show distance, chain, and ETA pressure.' },
        { id: 'supply', label: 'Supply', effect: 'Prioritize fuel, depots, and logistics position.' },
        { id: 'risk', label: 'Risk', effect: 'Expose hazardous corridors and shield needs.' },
        { id: 'territory', label: 'Territory', effect: 'Read zones like a tactical board.' },
      ];
  const optimizers = Array.isArray(payload.optimizers) && payload.optimizers.length
    ? payload.optimizers
    : [
        { id: 'balanced', label: 'Balanced', effect: 'Balance ETA, fuel, and risk.' },
        { id: 'fastest', label: 'Fastest', effect: 'Minimize arrival time.' },
        { id: 'safest', label: 'Safest', effect: 'Reduce route risk.' },
      ];
  const startedAt = useRef(Date.now());
  const [selectedSegmentIds, setSelectedSegmentIds] = useState(
    Array.isArray(savedAction.selected_segment_ids) ? savedAction.selected_segment_ids : []
  );
  const [selectedRouteId, setSelectedRouteId] = useState(savedAction.selected_route_id || selectedSegmentIds.at(-1) || '');
  const [selectedUnitId, setSelectedUnitId] = useState(savedAction.selected_unit_id || units[0]?.id || '');
  const [deployedUnit, setDeployedUnit] = useState(savedAction.deployed_unit || null);
  const [selectedDropId, setSelectedDropId] = useState(savedAction.selected_drop_id || '');
  const [stanceId, setStanceId] = useState(savedAction.stance_id || stances[0]?.id || '');
  const [optimizerId, setOptimizerId] = useState(savedAction.optimizer_id || optimizers[0]?.id || 'balanced');
  const [launchVector, setLaunchVector] = useState(Number(savedAction.launch_vector ?? payload.launch_vector ?? 42));
  const [burnPower, setBurnPower] = useState(Number(savedAction.burn_power ?? 62));
  const [shieldBias, setShieldBias] = useState(Number(savedAction.shield_bias ?? 38));
  const [simulationRun, setSimulationRun] = useState(Boolean(savedAction.simulation_run));
  const [dragUnitId, setDragUnitId] = useState('');
  const [viewModeId, setViewModeId] = useState(savedAction.view_mode_id || viewModes[0]?.id || 'navigation');
  const [mapViewport, setMapViewport] = useState({
    x: Number(savedAction.map_viewport?.x ?? 0),
    y: Number(savedAction.map_viewport?.y ?? 0),
    zoom: Number(savedAction.map_viewport?.zoom ?? 1),
  });
  const [isPanning, setIsPanning] = useState(false);
  const [activeMapTool, setActiveMapTool] = useState(savedAction.active_map_tool || '');
  const [selectedMapItem, setSelectedMapItem] = useState(savedAction.selected_map_item || null);
  const [unitTarget, setUnitTarget] = useState(savedAction.unit_target || null);
  const panStartRef = useRef(null);
  const activeSegments = useMemo(
    () => selectedSegmentIds.map((id) => routes.find((route) => route.id === id)).filter(Boolean),
    [routes, selectedSegmentIds]
  );
  const selectedRoute = routes.find((route) => route.id === selectedRouteId);
  const selectedUnit = units.find((unit) => unit.id === selectedUnitId);
  const selectedDrop = dropZones.find((zone) => zone.id === selectedDropId);
  const activeStance = stances.find((stance) => stance.id === stanceId);
  const activeOptimizer = optimizers.find((optimizer) => optimizer.id === optimizerId);
  const activeViewMode = viewModes.find((mode) => mode.id === viewModeId);
  const selectedMapItemData = useMemo(() => {
    if (!selectedMapItem?.id) return null;
    if (selectedMapItem.type === 'location') return locations.find((location) => location.id === selectedMapItem.id);
    if (selectedMapItem.type === 'drop_zone') return dropZones.find((zone) => zone.id === selectedMapItem.id);
    if (selectedMapItem.type === 'route') return routes.find((route) => route.id === selectedMapItem.id);
    if (selectedMapItem.type === 'unit') return units.find((unit) => unit.id === selectedMapItem.id);
    return null;
  }, [dropZones, locations, routes, selectedMapItem, units]);
  const pathNodes = useMemo(() => {
    const nodes = [];
    activeSegments.forEach((segment, index) => {
      if (index === 0) nodes.push(segment.from);
      nodes.push(segment.to);
    });
    return nodes;
  }, [activeSegments]);
  const currentRouteEnd = activeSegments.at(-1)?.to || payload.origin_id;
  const compatibleRoutes = routes.filter((route) => route.from === currentRouteEnd);
  const routeToSelectedLocation =
    selectedMapItem?.type === 'location'
      ? routes.find((route) => route.from === currentRouteEnd && route.to === selectedMapItem.id)
      : null;
  const pathStatus = useMemo(
    () => ({
      started: activeSegments[0]?.from === payload.origin_id,
      connected: activeSegments.every((segment, index) => index === 0 || activeSegments[index - 1]?.to === segment.from),
      complete: Boolean(activeSegments.length && activeSegments[0]?.from === payload.origin_id && activeSegments.at(-1)?.to === payload.destination_id),
    }),
    [activeSegments, payload.destination_id, payload.origin_id]
  );
  const routeTotals = useMemo(() => {
    const distance = activeSegments.reduce((sum, route) => sum + parseMetricNumber(route.distance), 0);
    const fuel = activeSegments.reduce((sum, route) => sum + Number(route.fuel_cost || 0), 0);
    const eta = activeSegments.reduce((sum, route) => sum + Number(route.time_cost || route.eta || parseMetricNumber(route.distance) * 12 || 0), 0);
    const risk = activeSegments.length
      ? Math.round(activeSegments.reduce((sum, route) => sum + riskToScore(route.risk_score ?? route.risk), 0) / activeSegments.length)
      : 0;
    return {
      distance,
      fuel,
      eta,
      risk,
      vector_score: clamp(Math.round(100 - Math.abs(launchVector - burnPower) * 0.35 - Math.abs(shieldBias - risk) * 0.22), 0, 100),
      score: clamp(Math.round(100 - risk * 0.32 - fuel * 0.18 - eta * 0.12 + activeSegments.length * 2), 0, 100),
    };
  }, [activeSegments, burnPower, launchVector, shieldBias]);
  const complete = Boolean(pathStatus.complete && deployedUnit?.unit_id && selectedDropId && stanceId && simulationRun);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'spatial_route_command', {
        selected_route_id: selectedRouteId,
        selected_route_label: selectedRoute?.label || null,
        selected_segment_ids: selectedSegmentIds,
        route_path: pathNodes,
        path_status: pathStatus,
        view_mode_id: viewModeId,
        view_mode_label: activeViewMode?.label || null,
        map_viewport: mapViewport,
        active_map_tool: activeMapTool,
        selected_map_item: selectedMapItem,
        unit_target: unitTarget,
        optimizer_id: optimizerId,
        optimizer_label: activeOptimizer?.label || null,
        launch_vector: launchVector,
        burn_power: burnPower,
        shield_bias: shieldBias,
        simulation_run: simulationRun,
        route_totals: routeTotals,
        selected_unit_id: selectedUnitId,
        deployed_unit: deployedUnit,
        selected_drop_id: selectedDropId,
        selected_drop_label: selectedDrop?.label || null,
        stance_id: stanceId,
        stance_label: activeStance?.label || null,
        distance: selectedRoute?.distance || null,
        risk: selectedRoute?.risk || null,
        fuel_cost: selectedRoute?.fuel_cost || null,
        time_to_route_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [
    activeStance,
    complete,
    deployedUnit,
    module,
    onOutput,
    selectedDrop,
    selectedDropId,
    selectedRoute,
    selectedRouteId,
    selectedSegmentIds,
    selectedUnitId,
    activeMapTool,
    activeOptimizer,
    activeViewMode,
    burnPower,
    optimizerId,
    launchVector,
    mapViewport,
    pathNodes,
    pathStatus,
    routeTotals,
    selectedMapItem,
    shieldBias,
    simulationRun,
    stanceId,
    unitTarget,
    viewModeId,
  ]);

  function getLocation(locationId) {
    return locations.find((location) => location.id === locationId);
  }

  function deployUnit(unitId, dropZoneId) {
    const unit = units.find((candidate) => candidate.id === unitId);
    const zone = dropZones.find((candidate) => candidate.id === dropZoneId);
    if (!unit || !zone) return;

    setSelectedUnitId(unit.id);
    setSelectedDropId(zone.id);
    setDeployedUnit({
      unit_id: unit.id,
      unit_label: unit.label,
      zone_id: zone.id,
      zone_label: zone.label,
    });
    setUnitTarget({
      target_type: 'drop_zone',
      target_id: zone.id,
      target_label: zone.label,
      x: zone.x,
      y: zone.y,
      effect: zone.effect,
    });
  }

  function toggleRouteSegment(route) {
    setSelectedMapItem({ type: 'route', id: route.id });
    setSelectedRouteId(route.id);
    setSimulationRun(false);
    setSelectedSegmentIds((current) => {
      const existingIndex = current.indexOf(route.id);
      if (existingIndex >= 0) return current.slice(0, existingIndex);
      const currentEnd = current
        .map((id) => routes.find((candidate) => candidate.id === id))
        .filter(Boolean)
        .at(-1)?.to || payload.origin_id;
      if (!current.length) return route.from === payload.origin_id ? [route.id] : current;
      if (route.from === currentEnd) return [...current, route.id];
      if (route.from === payload.origin_id) return [route.id];
      return current;
    });
  }

  function resetRoutePlan() {
    setSelectedSegmentIds([]);
    setSelectedRouteId('');
    setSimulationRun(false);
  }

  function startUnitDrag(event, unitId) {
    setDragUnitId(unitId);
    event.dataTransfer?.setData('text/plain', unitId);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  function dropUnit(event, zoneId) {
    event.preventDefault();
    const unitId = event.dataTransfer?.getData('text/plain') || dragUnitId || selectedUnitId;
    deployUnit(unitId, zoneId);
    setDragUnitId('');
  }

  function commandUnitToTarget(targetType, targetId) {
    const target = targetType === 'drop_zone'
      ? dropZones.find((zone) => zone.id === targetId)
      : locations.find((location) => location.id === targetId);
    const unit = units.find((candidate) => candidate.id === selectedUnitId) || units[0];
    if (!target || !unit) return;

    setSelectedUnitId(unit.id);
    setUnitTarget({
      target_type: targetType,
      target_id: target.id,
      target_label: target.label,
      x: target.x,
      y: target.y,
      role: target.role,
      effect: target.effect,
    });
    setDeployedUnit({
      unit_id: unit.id,
      unit_label: unit.label,
      zone_id: targetType === 'drop_zone' ? target.id : null,
      zone_label: target.label,
      command_only: targetType !== 'drop_zone',
    });
    if (targetType === 'drop_zone') setSelectedDropId(target.id);
    else setSelectedDropId('');
  }

  function zoomMap(delta) {
    setMapViewport((current) => ({
      ...current,
      zoom: Number(clamp(current.zoom + delta, 0.75, 1.8).toFixed(2)),
    }));
  }

  function resetMapView() {
    setMapViewport({ x: 0, y: 0, zoom: 1 });
  }

  function startMapPan(event) {
    if (event.button !== 0 || event.target.closest?.('button, input, a')) return;
    event.preventDefault();
    setIsPanning(true);
    setSelectedMapItem(null);
    panStartRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      viewport: mapViewport,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function moveMapPan(event) {
    if (!panStartRef.current) return;
    const dx = event.clientX - panStartRef.current.clientX;
    const dy = event.clientY - panStartRef.current.clientY;
    setMapViewport({
      x: clamp(panStartRef.current.viewport.x + dx, -280, 280),
      y: clamp(panStartRef.current.viewport.y + dy, -220, 220),
      zoom: panStartRef.current.viewport.zoom,
    });
  }

  function endMapPan(event) {
    if (panStartRef.current) event.currentTarget.releasePointerCapture?.(event.pointerId);
    panStartRef.current = null;
    setIsPanning(false);
  }

  const origin = getLocation(payload.origin_id) || locations[0];
  const destination = getLocation(payload.destination_id) || locations[locations.length - 1];
  const deployedZone = dropZones.find((zone) => zone.id === deployedUnit?.zone_id);
  const unitPosition = unitTarget || deployedZone || origin || { x: '12%', y: '72%' };
  const routeRisk = routeTotals.risk >= 70 ? 'high' : routeTotals.risk >= 42 ? 'medium' : routeTotals.risk ? 'low' : 'pending';
  const currentLocationLabel = getLocation(currentRouteEnd)?.label || origin?.label || 'origin';
  const visibleRouteTags = routes.filter(
    (route) => selectedSegmentIds.includes(route.id) || route.from === currentRouteEnd
  );
  const spatialTask = !pathStatus.complete
    ? {
        label: 'Build the route',
        detail: `Choose the next highlighted corridor from ${currentLocationLabel}.`,
        tone: 'active',
      }
    : !selectedDropId
      ? {
          label: 'Place support',
          detail: 'Pick one support position for the selected unit.',
          tone: 'active',
        }
      : !simulationRun
        ? {
            label: 'Run dispatch',
            detail: 'The route and support position are ready. Run the ETA simulation.',
            tone: 'ready',
          }
        : {
            label: 'Route locked',
            detail: `${selectedUnit?.label || 'Unit'} is committed toward ${selectedDrop?.label || destination?.label}.`,
            tone: 'complete',
          };

  return (
    <ModuleFrame
      module={module}
      icon={<Stack size={22} />}
      eyebrow="Spatial Route Command"
      aside={
        <>
          <span>{complete ? 'route simulated' : 'route optimizer open'}</span>
          <span>{routeTotals.distance ? `${routeTotals.distance.toFixed(1)} AU` : 'no route'} path</span>
          <span>{routeTotals.eta || 0}h ETA</span>
          <span>{selectedDrop?.label || 'no drop zone'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="spatial-command-shell">
        <section
          className={`spatial-route-map view-${viewModeId} ${isPanning ? 'panning' : ''}`}
          aria-label="Spatial Route Command map"
          onPointerDown={startMapPan}
          onPointerMove={moveMapPan}
          onPointerUp={endMapPan}
          onPointerCancel={endMapPan}
        >
          <div className="visual-feature-label">Spatial Route Command</div>
          <div className="visual-feature-chip spatial-map-chip">{payload.map_label || 'Route Grid'}</div>
          <div className="spatial-map-topbar">
            <div className="spatial-view-tabs" aria-label="Map view modes">
              {viewModes.map((mode) => (
                <button
                  key={mode.id}
                  className={viewModeId === mode.id ? 'active' : ''}
                  type="button"
                  onClick={() => setViewModeId(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <div className="map-zoom-cluster" aria-label="Map camera controls">
              <button type="button" onClick={() => zoomMap(-0.12)} aria-label="Zoom out">-</button>
              <strong>{Math.round(mapViewport.zoom * 100)}%</strong>
              <button type="button" onClick={() => zoomMap(0.12)} aria-label="Zoom in">+</button>
              <button type="button" onClick={resetMapView}>Reset</button>
            </div>
            <div className="map-tool-cluster" aria-label="Map tools">
              <button
                className={activeMapTool === 'vector' ? 'active' : ''}
                type="button"
                onClick={() => setActiveMapTool((current) => (current === 'vector' ? '' : 'vector'))}
              >
                Vector
              </button>
              <button
                className={activeMapTool === 'units' ? 'active' : ''}
                type="button"
                onClick={() => setActiveMapTool((current) => (current === 'units' ? '' : 'units'))}
              >
              Units
              </button>
            </div>
          </div>
          <div className={`spatial-guidance-panel ${spatialTask.tone}`}>
            <span>{spatialTask.label}</span>
            <strong>{spatialTask.detail}</strong>
            <div className="spatial-primary-actions">
              {!pathStatus.complete
                ? compatibleRoutes.map((route) => (
                    <button key={route.id} type="button" onClick={() => toggleRouteSegment(route)}>
                      <strong>{route.label}</strong>
                      <em>{route.time_cost || route.eta || '--'}h / risk {route.risk}</em>
                    </button>
                  ))
                : null}
              {pathStatus.complete && !selectedDropId
                ? dropZones.map((zone) => (
                    <button key={zone.id} type="button" onClick={() => commandUnitToTarget('drop_zone', zone.id)}>
                      <strong>{zone.label}</strong>
                      <em>{zone.effect}</em>
                    </button>
                  ))
                : null}
              {pathStatus.complete && selectedDropId && !simulationRun ? (
                <button type="button" onClick={() => setSimulationRun(true)}>
                  <strong>Run ETA simulation</strong>
                  <em>{routeTotals.distance.toFixed(1)} AU / {routeTotals.eta}h / {routeTotals.fuel} fuel</em>
                </button>
              ) : null}
            </div>
          </div>
          {activeSegments.length ? (
            <div className="route-distance-hud">
              <span>{activeOptimizer?.label || 'Optimizer'}</span>
              <strong>{routeTotals.score}% route score</strong>
              <em>{routeTotals.distance.toFixed(1)} AU / {routeTotals.eta}h / {routeTotals.fuel} fuel</em>
            </div>
          ) : null}
          <div
            className="spatial-map-viewport"
            style={{
              transform: `translate(${mapViewport.x}px, ${mapViewport.y}px) scale(${mapViewport.zoom})`,
            }}
          >
            <div className={`route-pressure-ring ${routeRisk}`} aria-hidden="true" />
            {activeMapTool === 'vector' || simulationRun ? (
              <div
                className={`trajectory-vector ${simulationRun ? 'simulated' : ''}`}
                style={{
                  transform: `translate(-50%, -50%) rotate(${launchVector - 90}deg)`,
                  width: `${160 + burnPower * 1.6}px`,
                }}
                aria-hidden="true"
              >
                <span style={{ width: `${clamp(burnPower, 10, 100)}%` }} />
              </div>
            ) : null}
            <svg className="spatial-route-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {routes.map((route) => {
                const from = getLocation(route.from);
                const to = getLocation(route.to);
                if (!from || !to) return null;
                return (
                  <line
                    key={route.id}
                    className={`spatial-route-line ${route.tone || 'neutral'} ${selectedSegmentIds.includes(route.id) ? 'selected' : ''} ${route.from === currentRouteEnd ? 'compatible' : ''} ${route.from !== currentRouteEnd && !selectedSegmentIds.includes(route.id) ? 'inactive' : ''}`}
                    x1={mapPercent(from, 'x')}
                    y1={mapPercent(from, 'y')}
                    x2={mapPercent(to, 'x')}
                    y2={mapPercent(to, 'y')}
                    onClick={() => toggleRouteSegment(route)}
                  />
                );
              })}
            </svg>
            {visibleRouteTags.map((route) => {
              const from = getLocation(route.from);
              const to = getLocation(route.to);
              if (!from || !to) return null;
              return (
                <button
                  key={route.id}
                  className={`spatial-route-tag ${selectedSegmentIds.includes(route.id) ? 'selected' : ''}`}
                  style={{
                    left: `${(mapPercent(from, 'x') + mapPercent(to, 'x')) / 2}%`,
                    top: `${(mapPercent(from, 'y') + mapPercent(to, 'y')) / 2}%`,
                  }}
                  type="button"
                  onClick={() => toggleRouteSegment(route)}
                >
                  <strong>{route.label}</strong>
                  <span>{route.time_cost || route.eta || '--'}h</span>
                </button>
              );
            })}
            {locations.map((location) => (
              <button
                key={location.id}
                className={`spatial-location ${location.id === payload.origin_id ? 'origin' : ''} ${location.id === payload.destination_id ? 'destination' : ''} ${pathNodes.includes(location.id) ? 'visited' : ''} ${location.id === currentRouteEnd ? 'current-end' : ''} ${selectedMapItem?.type === 'location' && selectedMapItem.id === location.id ? 'selected' : ''}`}
                style={{ left: percentStyle(location, 'x'), top: percentStyle(location, 'y') }}
                type="button"
                onClick={() => {
                  const connectedRoute = routes.find((route) => route.from === location.id || route.to === location.id);
                  if (connectedRoute) setSelectedRouteId(connectedRoute.id);
                  setSelectedMapItem({ type: 'location', id: location.id });
                }}
              >
                <span>{location.role || 'Node'}</span>
                <strong>{location.label}</strong>
              </button>
            ))}
            {dropZones.map((zone) => (
              <button
                key={zone.id}
                className={`spatial-drop-zone ${selectedDropId === zone.id ? 'selected' : ''} ${dragUnitId ? 'drop-ready' : ''} ${selectedMapItem?.type === 'drop_zone' && selectedMapItem.id === zone.id ? 'focused' : ''}`}
                style={{ left: percentStyle(zone, 'x'), top: percentStyle(zone, 'y') }}
                type="button"
                onClick={() => {
                  setSelectedMapItem({ type: 'drop_zone', id: zone.id });
                  if (pathStatus.complete) deployUnit(selectedUnitId || units[0]?.id, zone.id);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => dropUnit(event, zone.id)}
              >
                <span>Drop Zone</span>
                <strong>{zone.label}</strong>
                <em>{zone.effect}</em>
              </button>
            ))}
            {selectedUnit ? (
              <div
                className={`spatial-unit-marker ${complete ? 'locked' : ''}`}
                style={{ left: percentStyle(unitPosition, 'x'), top: percentStyle(unitPosition, 'y') }}
              >
                <span>{selectedUnit.callsign || 'Unit'}</span>
                <strong>{selectedUnit.label}</strong>
              </div>
            ) : null}
          </div>
          {activeMapTool === 'vector' ? (
          <div className="spatial-vector-dock">
            <p className="eyebrow">Trajectory Vector</p>
            <div className="vector-control-grid">
              <label>
                Launch
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={launchVector}
                  onChange={(event) => {
                    setLaunchVector(Number(event.target.value));
                    setSimulationRun(false);
                  }}
                />
              </label>
              <label>
                Burn
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={burnPower}
                  onChange={(event) => {
                    setBurnPower(Number(event.target.value));
                    setSimulationRun(false);
                  }}
                />
              </label>
              <label>
                Shield
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={shieldBias}
                  onChange={(event) => {
                    setShieldBias(Number(event.target.value));
                    setSimulationRun(false);
                  }}
                />
              </label>
            </div>
            <div className="vector-readout">
              <span>Alignment</span>
              <strong>{routeTotals.vector_score}%</strong>
            </div>
          </div>
          ) : null}
          {activeMapTool === 'units' ? (
          <div className="spatial-unit-hangar">
            <span>Unit Hangar</span>
            <div>
              {units.map((unit) => (
                <button
                  key={unit.id}
                  className={`${selectedUnitId === unit.id ? 'selected' : ''} ${dragUnitId === unit.id ? 'dragging' : ''}`}
                  type="button"
                  draggable
                  onClick={() => {
                    setSelectedUnitId(unit.id);
                    setSelectedMapItem({ type: 'unit', id: unit.id });
                  }}
                  onDragStart={(event) => startUnitDrag(event, unit.id)}
                  onDragEnd={() => setDragUnitId('')}
                >
                  <strong>{unit.callsign || unit.label}</strong>
                  <em>{unit.capacity}</em>
                </button>
              ))}
            </div>
          </div>
          ) : null}
          {selectedMapItemData ? (
            <div className="spatial-context-popover">
              <p className="eyebrow">
                {selectedMapItem.type === 'drop_zone'
                  ? 'Placement Command'
                  : selectedMapItem.type === 'route'
                    ? 'Route Command'
                    : selectedMapItem.type === 'unit'
                      ? 'Unit Command'
                      : 'Position Command'}
              </p>
              <strong>{selectedMapItemData.label}</strong>
              <span>
                {selectedMapItemData.effect ||
                  selectedMapItemData.capacity ||
                  selectedMapItemData.detail ||
                  selectedMapItemData.role ||
                  'Select an action for this map object.'}
              </span>
              <div className="spatial-context-actions">
                {selectedMapItem.type === 'location' ? (
                  <>
                    <button type="button" onClick={() => commandUnitToTarget('location', selectedMapItemData.id)}>
                      Move unit here
                    </button>
                    <button
                      type="button"
                      disabled={!routeToSelectedLocation}
                      onClick={() => routeToSelectedLocation && toggleRouteSegment(routeToSelectedLocation)}
                    >
                      Route next
                    </button>
                  </>
                ) : null}
                {selectedMapItem.type === 'drop_zone' ? (
                  <button type="button" onClick={() => commandUnitToTarget('drop_zone', selectedMapItemData.id)}>
                    Deploy selected unit
                  </button>
                ) : null}
                {selectedMapItem.type === 'route' ? (
                  <button type="button" onClick={() => toggleRouteSegment(selectedMapItemData)}>
                    Toggle segment
                  </button>
                ) : null}
                {selectedMapItem.type === 'unit' ? (
                  <button type="button" onClick={() => setSelectedUnitId(selectedMapItemData.id)}>
                    Set active unit
                  </button>
                ) : null}
              </div>
              {compatibleRoutes.length ? (
                <div className="spatial-next-routes">
                  <span>Next from {getLocation(currentRouteEnd)?.label || 'origin'}</span>
                  {compatibleRoutes.map((route) => (
                    <button key={route.id} type="button" onClick={() => toggleRouteSegment(route)}>
                      {route.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className={`route-plan-strip ${pathStatus.complete ? 'complete' : ''}`}>
            <span>{pathStatus.complete ? 'Destination connected' : `Next from ${getLocation(currentRouteEnd)?.label || 'origin'}`}</span>
            <strong>
              {activeSegments.length
                ? activeSegments.map((segment) => segment.label).join(' -> ')
                : 'Build a route chain'}
            </strong>
          </div>
        </section>

        <aside className="spatial-control-panel spatial-side-console">
          <section className="visual-control-card">
            <p className="eyebrow">Mission Readout</p>
            <div className="route-total-grid">
              <span><strong>{routeTotals.distance.toFixed(1)}</strong> AU</span>
              <span><strong>{routeTotals.eta}</strong> hours</span>
              <span><strong>{routeTotals.fuel}</strong> fuel</span>
              <span><strong>{routeTotals.risk}</strong> risk</span>
            </div>
            <button className="button button-void compact" type="button" onClick={resetRoutePlan}>
              <ArrowBendUpLeft size={18} />
              <span>Reset route chain</span>
            </button>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Optimization Target</p>
            <div className="optimizer-grid">
              {optimizers.map((optimizer) => (
                <button
                  key={optimizer.id}
                  className={optimizerId === optimizer.id ? 'selected' : ''}
                  type="button"
                  onClick={() => {
                    setOptimizerId(optimizer.id);
                    setSimulationRun(false);
                  }}
                >
                  <strong>{optimizer.label}</strong>
                  <span>{optimizer.effect}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Command Stance</p>
            <div className="stance-grid">
              {stances.map((stance) => (
                <button
                  key={stance.id}
                  className={stanceId === stance.id ? 'selected' : ''}
                  type="button"
                  onClick={() => setStanceId(stance.id)}
                >
                  <strong>{stance.label}</strong>
                  <span>{stance.effect}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Route Simulation</p>
            <div className="route-total-grid">
              <span><strong>{routeTotals.distance.toFixed(1)}</strong> AU</span>
              <span><strong>{routeTotals.eta}</strong> hours</span>
              <span><strong>{routeTotals.fuel}</strong> fuel</span>
              <span><strong>{routeTotals.risk}</strong> risk</span>
            </div>
            <button
              className={`button button-void compact ${simulationRun ? 'active' : ''}`}
              type="button"
              onClick={() => setSimulationRun(true)}
              disabled={!pathStatus.complete}
            >
              <ChartBar size={18} />
              <span>{simulationRun ? 'Simulation complete' : 'Run ETA simulation'}</span>
            </button>
          </section>

          <section className={`route-outcome ${complete ? 'complete' : ''}`}>
            <span>{complete ? 'Optimized logistics path locked' : 'Build full path, simulate, deploy unit, set stance'}</span>
            <strong>{selectedDrop?.label || destination?.label || 'Destination pending'}</strong>
          </section>
        </aside>
      </div>
    </ModuleFrame>
  );
}

export function SystemCircuitConsoleModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const components = Array.isArray(payload.components) ? payload.components : [];
  const traces = Array.isArray(payload.traces) ? payload.traces : [];
  const safeguards = Array.isArray(payload.safeguards) ? payload.safeguards : [];
  const testPackets = Array.isArray(payload.test_packets) ? payload.test_packets : [];
  const assertions = Array.isArray(payload.assertions) ? payload.assertions : [];
  const logicSwitches = Array.isArray(payload.logic_switches) && payload.logic_switches.length
    ? payload.logic_switches
    : [
        { id: 'dedupe', label: 'Dedupe Gate', effect: 'Suppress repeated packet commits.' },
        { id: 'atomic', label: 'Atomic Lock', effect: 'Commit and lock as one operation.' },
        { id: 'retry', label: 'Retry Guard', effect: 'Reject stale retry packets.' },
      ];
  const requiredTraceIds = traces.filter((trace) => trace.required).map((trace) => trace.id);
  const requiredPathLength = Number(payload.required_path_length || 4);
  const minAssertions = Math.min(assertions.length, Number(payload.min_assertions || Math.min(2, assertions.length)));
  const minLogicSwitches = Math.min(logicSwitches.length, Number(payload.min_logic_switches || 2));
  const startedAt = useRef(Date.now());
  const [activeTraceIds, setActiveTraceIds] = useState(
    Array.isArray(savedAction.active_trace_ids) ? savedAction.active_trace_ids : []
  );
  const [signalPath, setSignalPath] = useState(Array.isArray(savedAction.signal_path) ? savedAction.signal_path : []);
  const [activeSafeguards, setActiveSafeguards] = useState(
    Array.isArray(savedAction.active_safeguards) ? savedAction.active_safeguards : []
  );
  const defaultComponentModes = useMemo(
    () =>
      components.reduce((acc, component) => {
        acc[component.id] = component.default_mode || component.modes?.[0]?.id || 'default';
        return acc;
      }, {}),
    [components]
  );
  const [componentModes, setComponentModes] = useState(savedAction.component_modes || defaultComponentModes);
  const [activeAssertionIds, setActiveAssertionIds] = useState(
    Array.isArray(savedAction.active_assertion_ids) ? savedAction.active_assertion_ids : []
  );
  const [selectedPacketId, setSelectedPacketId] = useState(savedAction.selected_packet_id || testPackets[0]?.id || '');
  const [activeLogicSwitchIds, setActiveLogicSwitchIds] = useState(
    Array.isArray(savedAction.active_logic_switch_ids) ? savedAction.active_logic_switch_ids : []
  );
  const [clockPhase, setClockPhase] = useState(Number(savedAction.clock_phase ?? 50));
  const [simulationRun, setSimulationRun] = useState(Boolean(savedAction.simulation_run));
  const [selectedComponentId, setSelectedComponentId] = useState(savedAction.selected_component_id || components[0]?.id || '');
  const selectedComponent = components.find((component) => component.id === selectedComponentId);
  const requiredTracesReady = requiredTraceIds.every((traceId) => activeTraceIds.includes(traceId));
  const activePacket = testPackets.find((packet) => packet.id === selectedPacketId);
  const configuredModes = Object.values(componentModes).filter(Boolean).length;
  const assertionScore = assertions.length ? Math.round((activeAssertionIds.length / assertions.length) * 100) : 100;
  const modeBonus = components.reduce((sum, component) => {
    const mode = component.modes?.find((candidate) => candidate.id === componentModes[component.id]);
    return sum + Number(mode?.stability_bonus || 0) - Number(mode?.latency_penalty || 0);
  }, 0);
  const stabilityScore = clamp(
    34 +
      activeTraceIds.length * 7 +
      activeSafeguards.length * 8 +
      Math.min(signalPath.length, requiredPathLength) * 5 +
      activeAssertionIds.length * 5 +
      activeLogicSwitchIds.length * 6 +
      Math.round((100 - Math.abs(clockPhase - 58)) * 0.06) +
      modeBonus +
      (simulationRun ? 8 : 0),
    0,
    100
  );
  const complete = Boolean(
    requiredTracesReady &&
      activeSafeguards.length &&
      signalPath.length >= requiredPathLength &&
      activeAssertionIds.length >= minAssertions &&
      activeLogicSwitchIds.length >= minLogicSwitches &&
      simulationRun
  );
  const requiredSignalPath = useMemo(() => {
    const requiredTraces = traces.filter((trace) => trace.required);
    if (!requiredTraces.length) return components.slice(0, requiredPathLength).map((component) => component.id);
    const path = [requiredTraces[0].from];
    requiredTraces.forEach((trace) => {
      if (!path.includes(trace.to)) path.push(trace.to);
    });
    return path;
  }, [components, requiredPathLength, traces]);
  const nextBlockOptions = useMemo(() => {
    const lastComponentId = signalPath.at(-1);
    if (!lastComponentId) return components.slice(0, 3);
    const directNext = traces
      .filter((trace) => trace.from === lastComponentId)
      .map((trace) => getComponent(trace.to))
      .filter(Boolean);
    return directNext.length ? directNext : components.filter((component) => !signalPath.includes(component.id)).slice(0, 3);
  }, [components, signalPath, traces]);
  const circuitTask = signalPath.length < requiredPathLength
    ? {
        label: 'Build packet program',
        detail: 'Add component blocks in the order the packet should travel.',
        tone: 'active',
      }
    : !requiredTracesReady
      ? {
          label: 'Wire required traces',
          detail: 'Connect the minimum required machine paths for this packet.',
          tone: 'active',
        }
      : activeLogicSwitchIds.length < minLogicSwitches || !activeSafeguards.length
        ? {
            label: 'Add safety behavior',
            detail: 'Enable the guards that prevent duplicate or stale commits.',
            tone: 'ready',
          }
        : activeAssertionIds.length < minAssertions
          ? {
              label: 'Choose proof checks',
              detail: 'Pick assertions that define the technical behavior you expect.',
              tone: 'ready',
            }
          : !simulationRun
            ? {
                label: 'Run packet test',
                detail: 'The program is ready. Fire the packet through the machine.',
                tone: 'ready',
              }
            : {
                label: 'Packet verified',
                detail: 'The technical path passed this preview simulation.',
                tone: 'complete',
              };

  useEffect(() => {
    onOutput(
      makeOutput(module, 'system_circuit_console', {
        active_trace_ids: activeTraceIds,
        signal_path: signalPath,
        active_safeguards: activeSafeguards,
        component_modes: componentModes,
        active_assertion_ids: activeAssertionIds,
        active_logic_switch_ids: activeLogicSwitchIds,
        clock_phase: clockPhase,
        selected_packet_id: selectedPacketId,
        selected_packet_label: activePacket?.label || null,
        simulation_run: simulationRun,
        assertion_score: assertionScore,
        selected_component_id: selectedComponentId,
        selected_component_label: selectedComponent?.label || null,
        stability_score: stabilityScore,
        time_to_patch_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [
    activeAssertionIds,
    activeLogicSwitchIds,
    activePacket,
    activeSafeguards,
    activeTraceIds,
    assertionScore,
    clockPhase,
    complete,
    componentModes,
    module,
    onOutput,
    selectedPacketId,
    selectedComponent,
    selectedComponentId,
    signalPath,
    simulationRun,
    stabilityScore,
  ]);

  function getComponent(componentId) {
    return components.find((component) => component.id === componentId);
  }

  function toggleTrace(traceId) {
    setSimulationRun(false);
    setActiveTraceIds((current) =>
      current.includes(traceId) ? current.filter((id) => id !== traceId) : [...current, traceId]
    );
  }

  function toggleSafeguard(safeguardId) {
    setSimulationRun(false);
    setActiveSafeguards((current) =>
      current.includes(safeguardId) ? current.filter((id) => id !== safeguardId) : [...current, safeguardId]
    );
  }

  function selectComponent(componentId) {
    setSimulationRun(false);
    setSelectedComponentId(componentId);
    setSignalPath((current) => {
      const next = current.filter((id) => id !== componentId);
      return [...next, componentId].slice(-6);
    });
  }

  function setComponentMode(componentId, modeId) {
    setSimulationRun(false);
    setComponentModes((current) => ({
      ...current,
      [componentId]: modeId,
    }));
  }

  function toggleAssertion(assertionId) {
    setSimulationRun(false);
    setActiveAssertionIds((current) =>
      current.includes(assertionId) ? current.filter((id) => id !== assertionId) : [...current, assertionId]
    );
  }

  function toggleLogicSwitch(switchId) {
    setSimulationRun(false);
    setActiveLogicSwitchIds((current) =>
      current.includes(switchId) ? current.filter((id) => id !== switchId) : [...current, switchId]
    );
  }

  function autoAssemblePacketPath() {
    const fallbackPath = components.slice(0, requiredPathLength).map((component) => component.id);
    const nextPath = requiredSignalPath.length >= requiredPathLength ? requiredSignalPath : fallbackPath;
    setSignalPath(nextPath.slice(0, Math.max(requiredPathLength, Math.min(nextPath.length, components.length))));
    setSelectedComponentId(nextPath.at(-1) || components[0]?.id || '');
    setSimulationRun(false);
  }

  function autoWireRequiredTraces() {
    setActiveTraceIds((current) => Array.from(new Set([...current, ...requiredTraceIds])));
    setSimulationRun(false);
  }

  function applySafetyPreset() {
    setActiveLogicSwitchIds((current) =>
      Array.from(new Set([...current, ...logicSwitches.slice(0, minLogicSwitches).map((logicSwitch) => logicSwitch.id)]))
    );
    setActiveSafeguards((current) =>
      Array.from(new Set([...current, ...safeguards.slice(0, Math.max(1, Math.min(2, safeguards.length))).map((safeguard) => safeguard.id)]))
    );
    setSimulationRun(false);
  }

  function applyAssertionPreset() {
    setActiveAssertionIds((current) =>
      Array.from(new Set([...current, ...assertions.slice(0, minAssertions).map((assertion) => assertion.id)]))
    );
    setSimulationRun(false);
  }

  function removeSignalPathIndex(indexToRemove) {
    setSignalPath((current) => current.filter((_, index) => index !== indexToRemove));
    setSimulationRun(false);
  }

  return (
    <ModuleFrame
      module={module}
      icon={<FlowArrow size={22} />}
      eyebrow="System Circuit Console"
      aside={
        <>
          <span>{complete ? 'simulation passed' : 'logic patch open'}</span>
          <span>{activeTraceIds.length}/{traces.length} traces</span>
          <span>{activeAssertionIds.length}/{minAssertions} assertions</span>
          <span>{activeLogicSwitchIds.length}/{minLogicSwitches} switches</span>
          <span>{stabilityScore}% stability</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="circuit-console-shell">
        <section className={`circuit-board circuit-machine ${simulationRun ? 'simulation-on' : ''}`} aria-label="System Circuit Console machine">
          <div className="visual-feature-label">System Circuit Console</div>
          <div className="visual-feature-chip circuit-map-chip">Architecture Machine Console</div>
          <div className="circuit-machine-header">
            <div>
              <span>Active packet</span>
              <strong>{activePacket?.label || 'No packet'}</strong>
              <em>{activePacket?.detail || 'Choose a test packet and route it through the machine.'}</em>
            </div>
            <div className={`machine-stability ${complete ? 'complete' : ''}`}>
              <span>Stability</span>
              <strong>{stabilityScore}%</strong>
              <em>{assertionScore}% assertions</em>
            </div>
          </div>
          {payload.fault ? (
            <div className="fault-banner machine-fault">
              <span>Diagnostic Fault</span>
              <strong>{payload.fault}</strong>
            </div>
          ) : null}
          <div className={`circuit-guidance-panel ${circuitTask.tone}`}>
            <span>{circuitTask.label}</span>
            <strong>{circuitTask.detail}</strong>
            <div className="circuit-primary-actions">
              {signalPath.length < requiredPathLength ? (
                <>
                  {nextBlockOptions.map((component) => (
                    <button key={component.id} type="button" onClick={() => selectComponent(component.id)}>
                      <strong>Add {component.label}</strong>
                      <em>{component.signal}</em>
                    </button>
                  ))}
                  <button type="button" onClick={autoAssemblePacketPath}>
                    <strong>Auto assemble safe path</strong>
                    <em>{requiredSignalPath.map((componentId) => getComponent(componentId)?.label || componentId).join(' -> ')}</em>
                  </button>
                </>
              ) : null}
              {signalPath.length >= requiredPathLength && !requiredTracesReady ? (
                <button type="button" onClick={autoWireRequiredTraces}>
                  <strong>Wire required traces</strong>
                  <em>{requiredTraceIds.length} required couplers</em>
                </button>
              ) : null}
              {requiredTracesReady && (activeLogicSwitchIds.length < minLogicSwitches || !activeSafeguards.length) ? (
                <button type="button" onClick={applySafetyPreset}>
                  <strong>Apply retry-safety kit</strong>
                  <em>{minLogicSwitches} switches + safeguard belt</em>
                </button>
              ) : null}
              {requiredTracesReady && activeLogicSwitchIds.length >= minLogicSwitches && activeSafeguards.length && activeAssertionIds.length < minAssertions ? (
                <button type="button" onClick={applyAssertionPreset}>
                  <strong>Load proof checks</strong>
                  <em>{minAssertions} assertions</em>
                </button>
              ) : null}
              {requiredTracesReady && activeLogicSwitchIds.length >= minLogicSwitches && activeSafeguards.length && activeAssertionIds.length >= minAssertions && !simulationRun ? (
                <button type="button" onClick={() => setSimulationRun(true)}>
                  <strong>Run test packet</strong>
                  <em>{activePacket?.label || 'Packet'} through {signalPath.length} blocks</em>
                </button>
              ) : null}
            </div>
          </div>
          <div className="packet-selector-rail">
            <span>Packet injector</span>
            <div>
              {testPackets.map((packet) => (
                <button
                  key={packet.id}
                  className={selectedPacketId === packet.id ? 'selected' : ''}
                  type="button"
                  onClick={() => {
                    setSelectedPacketId(packet.id);
                    setSimulationRun(false);
                  }}
                >
                  <strong>{packet.label}</strong>
                  <em>{packet.detail}</em>
                </button>
              ))}
            </div>
          </div>
          <div className="packet-program-row">
            <span>Packet Program</span>
            <div>
              {signalPath.length ? (
                signalPath.map((componentId, index) => {
                  const component = getComponent(componentId);
                  return (
                    <button key={`${componentId}-${index}`} type="button" onClick={() => removeSignalPathIndex(index)}>
                      <strong>{index + 1}. {component?.label || componentId}</strong>
                      <em>Click to remove</em>
                    </button>
                  );
                })
              ) : (
                <em>No blocks yet. Add a component block above.</em>
              )}
            </div>
          </div>
          <div className="component-rack" aria-label="Architecture component rack">
            {components.map((component, index) => {
              const visited = signalPath.includes(component.id);
              const activeMode = component.modes?.find((mode) => mode.id === componentModes[component.id]);
              return (
                <button
                  key={component.id}
                  className={`component-bay ${selectedComponentId === component.id ? 'selected' : ''} ${visited ? 'visited' : ''}`}
                  type="button"
                  onClick={() => selectComponent(component.id)}
                >
                  <span>{String(index + 1).padStart(2, '0')} / {component.role}</span>
                  <strong>{component.label}</strong>
                  <em>{component.signal}</em>
                  <small>{signalPath.includes(component.id) ? 'in program' : `+ ${activeMode?.label || componentModes[component.id]}`}</small>
                </button>
              );
            })}
          </div>
          {selectedComponent ? (
            <div className="circuit-context-popover">
              <p className="eyebrow">Component Toolhead</p>
              <strong>{selectedComponent.label}</strong>
              <span>{selectedComponent.signal}</span>
              <div className="circuit-mode-grid compact">
                {(selectedComponent.modes || []).map((mode) => (
                  <button
                    key={mode.id}
                    className={componentModes[selectedComponent.id] === mode.id ? 'active' : ''}
                    type="button"
                    onClick={() => setComponentMode(selectedComponent.id, mode.id)}
                  >
                    <strong>{mode.label}</strong>
                    <span>{mode.effect}</span>
                  </button>
                ))}
              </div>
              <button
                className="button button-void compact"
                type="button"
                onClick={() => {
                  setSignalPath([]);
                  setSimulationRun(false);
                }}
              >
                <ArrowBendUpLeft size={18} />
                <span>Clear packet path</span>
              </button>
            </div>
          ) : null}
          {signalPath.length >= requiredPathLength ? (
          <div className="patch-bay">
            <span>Patch Bay</span>
            <div>
              {traces.map((trace) => (
                <button
                  key={trace.id}
                  className={`trace-coupler ${activeTraceIds.includes(trace.id) ? 'active' : ''} ${trace.required ? 'required' : ''}`}
                  type="button"
                  onClick={() => toggleTrace(trace.id)}
                >
                  <strong>{trace.label}</strong>
                  <em>{trace.detail}</em>
                </button>
              ))}
            </div>
          </div>
          ) : null}
          {requiredTracesReady ? (
          <div className="logic-lever-row">
            <span>Logic Switchboard</span>
            <div>
              {logicSwitches.map((logicSwitch) => (
                <button
                  key={logicSwitch.id}
                  className={`logic-lever ${activeLogicSwitchIds.includes(logicSwitch.id) ? 'active' : ''}`}
                  type="button"
                  onClick={() => toggleLogicSwitch(logicSwitch.id)}
                >
                  <i aria-hidden="true" />
                  <strong>{logicSwitch.label}</strong>
                  <em>{logicSwitch.effect}</em>
                </button>
              ))}
            </div>
            <label className="clock-dial">
              <span>Packet clock phase</span>
              <input
                type="range"
                min="0"
                max="100"
                value={clockPhase}
                onChange={(event) => {
                  setClockPhase(Number(event.target.value));
                  setSimulationRun(false);
                }}
              />
              <strong>{clockPhase}%</strong>
            </label>
          </div>
          ) : null}
          {requiredTracesReady ? (
          <div className="safeguard-belt">
            <span>Safeguard Belt</span>
            <div>
              {safeguards.map((safeguard) => (
                <button
                  key={safeguard.id}
                  className={activeSafeguards.includes(safeguard.id) ? 'active' : ''}
                  type="button"
                  onClick={() => toggleSafeguard(safeguard.id)}
                >
                  <strong>{safeguard.label}</strong>
                  <em>{safeguard.effect}</em>
                </button>
              ))}
            </div>
          </div>
          ) : null}
          {requiredTracesReady && activeLogicSwitchIds.length >= minLogicSwitches && activeSafeguards.length ? (
          <div className="assertion-console">
            <span>Logic Assertions</span>
            <div>
              {assertions.map((assertion) => (
                <button
                  key={assertion.id}
                  className={activeAssertionIds.includes(assertion.id) ? 'active' : ''}
                  type="button"
                  onClick={() => toggleAssertion(assertion.id)}
                >
                  <strong>{assertion.label}</strong>
                  <em>{assertion.check}</em>
                </button>
              ))}
            </div>
          </div>
          ) : null}
          <div className="signal-path-strip">
            <span>Packet Path</span>
            <strong>
              {signalPath.length
                ? signalPath.map((componentId) => getComponent(componentId)?.label || componentId).join(' -> ')
                : 'Click component bays to move the packet.'}
            </strong>
          </div>
        </section>

        <aside className="circuit-control-panel circuit-side-console">
          <section className="visual-control-card">
            <p className="eyebrow">Machine Status</p>
            <div className="route-total-grid">
              <span><strong>{activeTraceIds.length}</strong> traces</span>
              <span><strong>{signalPath.length}</strong> hops</span>
              <span><strong>{activeLogicSwitchIds.length}</strong> switches</span>
              <span><strong>{activeSafeguards.length}</strong> guards</span>
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Signal Path</p>
            <div className="signal-path-row">
              {signalPath.length ? (
                signalPath.map((componentId, index) => {
                  const component = getComponent(componentId);
                  return (
                    <span key={`${componentId}-${index}`}>
                      {index + 1}. {component?.label || componentId}
                    </span>
                  );
                })
              ) : (
                <span>Click components on the board to move the packet.</span>
              )}
            </div>
          </section>

          <section className={`circuit-simulation-panel ${simulationRun ? 'complete' : ''}`}>
            <div>
              <span>Simulation</span>
              <strong>{simulationRun ? 'Packet passed' : 'Not run'}</strong>
              <em>{configuredModes}/{components.length} modes, {activeLogicSwitchIds.length}/{minLogicSwitches} switches</em>
            </div>
            <button
              className={`button button-void compact ${simulationRun ? 'active' : ''}`}
              type="button"
              onClick={() => setSimulationRun(true)}
              disabled={
                !requiredTracesReady ||
                signalPath.length < requiredPathLength ||
                activeAssertionIds.length < minAssertions ||
                activeLogicSwitchIds.length < minLogicSwitches
              }
            >
              <ChartBar size={18} />
              <span>{simulationRun ? 'Simulation complete' : 'Run test packet'}</span>
            </button>
          </section>

          <section className={`route-outcome ${complete ? 'complete' : ''}`}>
            <span>{complete ? 'Technical logic path verified' : 'Patch traces, set switches, assert behavior, run simulation'}</span>
            <strong>{selectedComponent?.label || 'No component selected'}</strong>
          </section>
        </aside>
      </div>
    </ModuleFrame>
  );
}

export function VisualMissionBoardModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const views = Array.isArray(payload.views) ? payload.views : [];
  const teammates = Array.isArray(payload.teammates) ? payload.teammates : [];
  const pings = Array.isArray(payload.pings) ? payload.pings : [];
  const deployables = Array.isArray(payload.deployables) ? payload.deployables : [];
  const zones = Array.isArray(payload.zones) ? payload.zones : [];
  const links = Array.isArray(payload.links) ? payload.links : [];
  const unknownZones = Array.isArray(payload.unknown_zones) ? payload.unknown_zones : [];
  const boardTokens = Array.isArray(payload.board_tokens) ? payload.board_tokens : [];
  const crisisOptions = Array.isArray(payload.crisis_options) ? payload.crisis_options : [];
  const votes = Array.isArray(payload.team_votes) ? payload.team_votes : [];
  const startedAt = useRef(Date.now());
  const [activeView, setActiveView] = useState(savedAction.active_view || views[0]?.id || 'strategy');
  const [selectedPingId, setSelectedPingId] = useState(savedAction.selected_ping_id || pings[0]?.id || '');
  const [activeTeammateId, setActiveTeammateId] = useState(savedAction.active_teammate_id || teammates[0]?.id || '');
  const [deployments, setDeployments] = useState(Array.isArray(savedAction.deployments) ? savedAction.deployments : []);
  const [revealedZones, setRevealedZones] = useState(Array.isArray(savedAction.revealed_zones) ? savedAction.revealed_zones : []);
  const [selectedTokenId, setSelectedTokenId] = useState(savedAction.selected_token_id || boardTokens[0]?.id || '');
  const [selectedZoneId, setSelectedZoneId] = useState(savedAction.selected_zone_id || zones[0]?.id || '');
  const [dragTokenId, setDragTokenId] = useState('');
  const [scanAngle, setScanAngle] = useState(Number(savedAction.scan_angle ?? payload.scan_angle ?? 45));
  const [focusDepth, setFocusDepth] = useState(Number(savedAction.focus_depth ?? 55));
  const [lockedSignals, setLockedSignals] = useState(
    Array.isArray(savedAction.locked_signals) ? savedAction.locked_signals : []
  );
  const [teamSync, setTeamSync] = useState(Boolean(savedAction.team_sync));
  const [crisisResponse, setCrisisResponse] = useState(savedAction.crisis_response || '');
  const [consequenceRunning, setConsequenceRunning] = useState(Boolean(savedAction.consequence_running));
  const [replayOpen, setReplayOpen] = useState(Boolean(savedAction.replay_open));
  const selectedPing = pings.find((ping) => ping.id === selectedPingId);
  const activeTeammate = teammates.find((teammate) => teammate.id === activeTeammateId);
  const selectedToken = boardTokens.find((token) => token.id === selectedTokenId);
  const selectedZone = zones.find((zone) => zone.id === selectedZoneId);
  const requiredSignals = Number(payload.required_locked_signals || 2);
  const complete = Boolean(
    selectedPingId &&
      crisisResponse &&
      replayOpen &&
      consequenceRunning &&
      teamSync &&
      lockedSignals.length >= requiredSignals
  );

  useEffect(() => {
    onOutput(
      makeOutput(module, 'visual_mission_board', {
        active_view: activeView,
        selected_ping_id: selectedPingId,
        active_teammate_id: activeTeammateId,
        selected_token_id: selectedTokenId,
        selected_zone_id: selectedZoneId,
        deployments,
        revealed_zones: revealedZones,
        scan_angle: scanAngle,
        focus_depth: focusDepth,
        locked_signals: lockedSignals,
        team_sync: teamSync,
        crisis_response: crisisResponse,
        consequence_running: consequenceRunning,
        replay_open: replayOpen,
        feature_names: [
          'Visual Mission Board',
          'Command Scanner',
          'Mission Map',
          'AI Teammate Ring',
          'Live Tactical Pings',
          'Object Deployment',
          'Visual Consequence Animation',
          'Pressure Layer',
          'Team Vote Conflict Overlay',
          'Shared Board Tokens',
          'Visual Unknown Zones',
          'Post-Commit Replay Layer',
          'Crisis Drop-In Panel',
          'Role View Mode',
        ],
        time_to_operate_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [
    activeTeammateId,
    activeView,
    complete,
    consequenceRunning,
    crisisResponse,
    deployments,
    focusDepth,
    lockedSignals,
    module,
    onOutput,
    replayOpen,
    revealedZones,
    scanAngle,
    selectedPingId,
    selectedTokenId,
    selectedZoneId,
    teamSync,
  ]);

  function zonePercent(zone, axis) {
    const value = axis === 'x' ? zone?.x : zone?.y;
    if (typeof value === 'number') return value;
    return Number.parseFloat(String(value || '50').replace('%', '')) || 50;
  }

  function getZone(zoneId) {
    return zones.find((zone) => zone.id === zoneId);
  }

  function canDeployToZone(token, zoneId) {
    return !token?.zones?.length || token.zones.includes(zoneId);
  }

  function deployTokenToZone(tokenId, zoneId) {
    const token = deployables.find((candidate) => candidate.id === tokenId);
    if (!token || !canDeployToZone(token, zoneId)) return;

    setSelectedZoneId(zoneId);
    setDeployments((current) => {
      const nextDeployment = {
        token_id: token.id,
        zone_id: zoneId,
        label: token.label,
      };
      const alreadyPlaced = current.some((deployment) => deployment.token_id === token.id);
      return alreadyPlaced
        ? current.map((deployment) => (deployment.token_id === token.id ? nextDeployment : deployment))
        : [...current, nextDeployment];
    });
  }

  function startTokenDrag(event, tokenId) {
    setDragTokenId(tokenId);
    event.dataTransfer?.setData('text/plain', tokenId);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  }

  function dropToken(event, zoneId) {
    event.preventDefault();
    const tokenId = event.dataTransfer?.getData('text/plain') || dragTokenId;
    deployTokenToZone(tokenId, zoneId);
    setDragTokenId('');
  }

  function cycleDeployment(token) {
    setDeployments((current) => {
      const targetZones = token.zones?.length ? token.zones : zones.map((zone) => zone.id);
      const currentDeployment = current.find((deployment) => deployment.token_id === token.id);
      if (!currentDeployment) {
        return [
          ...current,
          {
            token_id: token.id,
            zone_id: targetZones[0],
            label: token.label,
          },
        ];
      }

      const currentIndex = targetZones.indexOf(currentDeployment.zone_id);
      const nextZone = targetZones[(currentIndex + 1) % targetZones.length];
      return current.map((deployment) =>
        deployment.token_id === token.id ? { ...deployment, zone_id: nextZone } : deployment
      );
    });
  }

  function toggleUnknownZone(zoneId) {
    setRevealedZones((current) =>
      current.includes(zoneId) ? current.filter((id) => id !== zoneId) : [...current, zoneId]
    );
  }

  function lockScannerSignal() {
    const signalPool = [
      ...pings.map((ping) => ({ id: ping.id, label: ping.label, source: 'ping' })),
      ...unknownZones.map((zone) => ({ id: zone.id, label: zone.revealed_label || zone.label, source: 'unknown' })),
      ...zones.map((zone) => ({ id: zone.id, label: zone.label, source: 'zone' })),
    ];
    if (!signalPool.length) return;
    const index = Math.abs(Math.round((scanAngle + focusDepth) / 37)) % signalPool.length;
    const signal = signalPool[index];
    setLockedSignals((current) => {
      if (current.some((item) => item.id === signal.id)) return current;
      return [
        ...current,
        {
          ...signal,
          angle: scanAngle,
          focus_depth: focusDepth,
          lock_order: current.length + 1,
        },
      ].slice(-4);
    });
  }

  return (
    <ModuleFrame
      module={module}
      icon={<FlowArrow size={22} />}
      eyebrow="Visual Mission Board"
      aside={
        <>
          <span>{complete ? 'visual run locked' : 'visual run open'}</span>
          <span>{lockedSignals.length}/{requiredSignals} signals</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="visual-board-shell">
        <section className={`visual-map ${activeView} ${consequenceRunning ? 'consequence-on' : ''}`}>
          <div className="visual-feature-label">Visual Mission Board</div>
          <div className="mission-grid" aria-label="Mission Map">
            <div className="visual-feature-chip mission-map-name">Mission Map</div>
            <div
              className="command-scan-beam"
              style={{
                transform: `translate(-50%, -50%) rotate(${scanAngle}deg)`,
                opacity: 0.3 + focusDepth / 180,
              }}
              aria-hidden="true"
            />
            <div className="pressure-orbit" aria-hidden="true" />
            <div className="mission-core-glow" aria-hidden="true" />
            {links.length ? (
              <svg className="mission-link-layer" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <marker id="mission-arrow" markerHeight="6" markerWidth="6" orient="auto" refX="5" refY="3">
                    <path d="M0,0 L6,3 L0,6 Z" />
                  </marker>
                </defs>
                {links.map((link) => {
                  const fromZone = getZone(link.from);
                  const toZone = getZone(link.to);
                  if (!fromZone || !toZone) return null;
                  return (
                    <line
                      key={link.id || `${link.from}-${link.to}`}
                      className={`mission-link ${link.tone || 'neutral'}`}
                      x1={zonePercent(fromZone, 'x')}
                      y1={zonePercent(fromZone, 'y')}
                      x2={zonePercent(toZone, 'x')}
                      y2={zonePercent(toZone, 'y')}
                      markerEnd="url(#mission-arrow)"
                    />
                  );
                })}
              </svg>
            ) : null}
            <div className="pressure-layer">
              <span>Pressure Layer</span>
              <strong>{payload.pressure_label || '07:17'}</strong>
            </div>
            {zones.map((zone) => {
              const placed = deployments.filter((deployment) => deployment.zone_id === zone.id);
              const draggedToken = deployables.find((token) => token.id === dragTokenId);
              const canDrop = dragTokenId ? canDeployToZone(draggedToken, zone.id) : false;
              return (
                <button
                  key={zone.id}
                  className={`mission-zone ${selectedZoneId === zone.id ? 'selected' : ''} ${canDrop ? 'drop-ready' : ''}`}
                  style={{ left: zone.x, top: zone.y }}
                  type="button"
                  onClick={() => setSelectedZoneId(zone.id)}
                  onDragOver={(event) => {
                    if (canDrop) event.preventDefault();
                  }}
                  onDrop={(event) => dropToken(event, zone.id)}
                >
                  <span>{zone.role || 'Mission Zone'}</span>
                  <strong>{zone.label}</strong>
                  <em>{zone.description || 'Drop a deployment token here.'}</em>
                  {placed.length ? (
                    <div className="zone-deployment-stack">
                      {placed.map((deployment) => (
                        <small key={deployment.token_id}>{deployment.label}</small>
                      ))}
                    </div>
                  ) : null}
                </button>
              );
            })}
            {pings.map((ping) => (
              <button
                key={ping.id}
                className={`tactical-ping ${selectedPingId === ping.id ? 'selected' : ''} ${ping.tone || 'neutral'}`}
                style={{ left: ping.x, top: ping.y }}
                type="button"
                onClick={() => setSelectedPingId(ping.id)}
                aria-label={`Live Tactical Pings: ${ping.label}`}
              >
                <span />
                <strong>{ping.short_label || ping.label}</strong>
              </button>
            ))}
            {unknownZones.map((zone) => {
              const revealed = revealedZones.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  className={`unknown-zone ${revealed ? 'revealed' : ''}`}
                  style={{ left: zone.x, top: zone.y }}
                  type="button"
                  onClick={() => toggleUnknownZone(zone.id)}
                >
                  <span>Visual Unknown Zones</span>
                  <strong>{revealed ? zone.revealed_label : zone.label}</strong>
                </button>
              );
            })}
            {replayOpen ? (
              <div className="replay-branch">
                <span>Post-Commit Replay Layer</span>
                <strong>{payload.replay_label || 'What-if branch open'}</strong>
              </div>
            ) : null}
            <div className="teammate-ring" aria-label="AI Teammate Ring">
              {teammates.map((teammate) => (
                <button
                  key={teammate.id}
                  className={`teammate-avatar ${activeTeammateId === teammate.id ? 'active' : ''}`}
                  style={{ left: teammate.x, top: teammate.y }}
                  type="button"
                  onClick={() => setActiveTeammateId(teammate.id)}
                >
                  <span>{teammate.initials}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="visual-control-panel">
          <section className="visual-control-card scanner-console">
            <p className="eyebrow">Command Scanner</p>
            <div className="scanner-readout">
              <strong>{lockedSignals.length}/{requiredSignals} signals locked</strong>
              <span>{teamSync ? 'Team sync online' : 'Team sync waiting'}</span>
            </div>
            <label>
              Sweep angle
              <input
                type="range"
                min="0"
                max="359"
                value={scanAngle}
                onChange={(event) => setScanAngle(Number(event.target.value))}
              />
            </label>
            <label>
              Focus depth
              <input
                type="range"
                min="10"
                max="100"
                value={focusDepth}
                onChange={(event) => setFocusDepth(Number(event.target.value))}
              />
            </label>
            <div className="scanner-action-row">
              <button className="button button-void compact" type="button" onClick={lockScannerSignal}>
                <ChartBar size={18} />
                <span>Capture signal</span>
              </button>
              <button
                className={`button button-void compact ${teamSync ? 'active' : ''}`}
                type="button"
                onClick={() => setTeamSync((value) => !value)}
              >
                <CirclesThreePlus size={18} />
                <span>{teamSync ? 'Team synced' : 'Sync team'}</span>
              </button>
            </div>
            <div className="locked-signal-list">
              {lockedSignals.length ? (
                lockedSignals.map((signal) => (
                  <span key={`${signal.id}-${signal.lock_order}`}>
                    {signal.lock_order}. {signal.label}
                  </span>
                ))
              ) : (
                <span>Move the scanner and capture a signal.</span>
              )}
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Role View Mode</p>
            <div className="visual-mode-tabs">
              {views.map((view) => (
                <button
                  key={view.id}
                  className={activeView === view.id ? 'selected' : ''}
                  type="button"
                  onClick={() => setActiveView(view.id)}
                >
                  {view.label}
                </button>
              ))}
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">AI Teammate Ring</p>
            <strong>{activeTeammate?.name || 'No teammate selected'}</strong>
            <span>{activeTeammate?.signal || 'Choose a teammate avatar on the board.'}</span>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Live Tactical Pings</p>
            <strong>{selectedPing?.label || 'No ping selected'}</strong>
            <span>{selectedPing?.detail || 'Click a ping marker on the mission map.'}</span>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Object Deployment</p>
            <span>Drag a token into a mission zone, or click it to cycle valid zones.</span>
            <div className="deployment-actions">
              {deployables.map((token) => {
                const deployed = deployments.find((deployment) => deployment.token_id === token.id);
                const zone = zones.find((candidate) => candidate.id === deployed?.zone_id);
                return (
                  <button
                    key={token.id}
                    className={`${deployed ? 'selected' : ''} ${dragTokenId === token.id ? 'dragging' : ''}`}
                    type="button"
                    draggable
                    onDragStart={(event) => startTokenDrag(event, token.id)}
                    onDragEnd={() => setDragTokenId('')}
                    onClick={() => cycleDeployment(token)}
                  >
                    <strong>{token.label}</strong>
                    <span>{deployed ? `In ${zone?.label || deployed.zone_id}` : token.action}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Team Vote Conflict Overlay</p>
            <div className="team-vote-list">
              {votes.map((vote) => (
                <div key={vote.id}>
                  <span>{vote.name}</span>
                  <strong>{vote.vote}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Shared Board Tokens</p>
            <div className="shared-token-row">
              {boardTokens.map((token) => (
                <button
                  key={token.id}
                  className={selectedTokenId === token.id ? 'selected' : ''}
                  type="button"
                  onClick={() => setSelectedTokenId(token.id)}
                >
                  {token.label}
                </button>
              ))}
            </div>
            <span>{selectedToken?.detail || 'Pick a token to inspect the shared board state.'}</span>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Selected Mission Zone</p>
            <strong>{selectedZone?.label || 'No zone selected'}</strong>
            <span>{selectedZone?.description || 'Click a zone in the map to inspect it.'}</span>
          </section>

          <section className="visual-control-card">
            <p className="eyebrow">Crisis Drop-In Panel</p>
            <strong>{payload.crisis_title || 'New condition dropped'}</strong>
            <div className="crisis-drop-actions">
              {crisisOptions.map((option) => (
                <button
                  key={option.id}
                  className={crisisResponse === option.id ? 'selected' : ''}
                  type="button"
                  onClick={() => setCrisisResponse(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </section>

          <section className="visual-control-card visual-action-row">
            <button
              className={`button button-void compact ${consequenceRunning ? 'active' : ''}`}
              type="button"
              onClick={() => setConsequenceRunning((value) => !value)}
            >
              <ChartBar size={18} />
              <span>Visual Consequence Animation</span>
            </button>
            <button
              className={`button button-void compact ${replayOpen ? 'active' : ''}`}
              type="button"
              onClick={() => setReplayOpen((value) => !value)}
            >
              <FlowArrow size={18} />
              <span>Post-Commit Replay Layer</span>
            </button>
          </section>
        </aside>
      </div>
    </ModuleFrame>
  );
}

export function PromptSuggestionPopupModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const suggestions = Array.isArray(payload.suggestions) ? payload.suggestions : [];
  const targets = Array.isArray(payload.targets) ? payload.targets : [];
  const startedAt = useRef(Date.now());
  const [selectedId, setSelectedId] = useState(savedAction.selected_suggestion_id || suggestions[0]?.id || '');
  const [popupOpen, setPopupOpen] = useState(savedAction.popup_open ?? true);
  const [applied, setApplied] = useState(Boolean(savedAction.applied));
  const [dismissed, setDismissed] = useState(Boolean(savedAction.dismissed));
  const [openCount, setOpenCount] = useState(Number(savedAction.open_count || 1));
  const selected = suggestions.find((suggestion) => suggestion.id === selectedId);
  const activeTargetId = selected?.target_id || payload.default_target_id || targets[0]?.id || '';
  const activeTarget = targets.find((target) => target.id === activeTargetId);
  const status = applied ? 'applied' : dismissed ? 'dismissed' : selectedId ? 'selected' : 'open';
  const complete = applied || dismissed;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'prompt_suggestion_popup', {
        selected_suggestion_id: selectedId,
        selected_label: selected?.label || null,
        target_id: activeTargetId || null,
        target_label: activeTarget?.label || null,
        action_prompt: selected?.prompt || null,
        status,
        popup_open: popupOpen,
        applied,
        dismissed,
        open_count: openCount,
        time_to_decide_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [
    activeTarget,
    activeTargetId,
    applied,
    complete,
    dismissed,
    module,
    onOutput,
    openCount,
    popupOpen,
    selected,
    selectedId,
    status,
  ]);

  function chooseSuggestion(suggestionId) {
    setSelectedId(suggestionId);
    setApplied(false);
    setDismissed(false);
    setPopupOpen(true);
  }

  function reopenPopup() {
    setPopupOpen(true);
    setApplied(false);
    setDismissed(false);
    setOpenCount((count) => count + 1);
  }

  function dismissPopup() {
    setApplied(false);
    setDismissed(true);
    setPopupOpen(false);
  }

  function applySuggestion() {
    if (!selectedId) return;
    setApplied(true);
    setDismissed(false);
    setPopupOpen(false);
  }

  return (
    <ModuleFrame
      module={module}
      icon={<CirclesThreePlus size={22} />}
      eyebrow="Prompt Suggestion Popup"
      aside={
        <>
          <span>{status}</span>
          <span>{popupOpen ? 'popup visible' : 'popup closed'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className={`suggestion-stage ${popupOpen && !complete ? 'popup-visible' : ''}`}>
        <section className="suggestion-arena-surface" aria-label="Suggestion arena surface">
          <div className="suggestion-surface-header">
            <div>
              <span>{payload.surface_kicker || 'Active Mission Screen'}</span>
              <strong>{payload.surface_title || 'Pressure lane is still open'}</strong>
            </div>
            <button className="button button-void compact" type="button" onClick={reopenPopup}>
              <CirclesThreePlus size={18} />
              <span>Show suggestion</span>
            </button>
          </div>
          <div className="suggestion-target-grid">
            {targets.map((target) => (
              <button
                key={target.id}
                className={`suggestion-target ${activeTargetId === target.id ? 'active' : ''}`}
                type="button"
                onClick={reopenPopup}
              >
                <span>{target.kicker || 'Target'}</span>
                <strong>{target.label}</strong>
                <em>{target.detail}</em>
              </button>
            ))}
          </div>
          <div className="suggestion-context-strip">
            <span>{payload.context_label || 'Current pressure'}</span>
            <strong>{activeTarget?.label || 'No target selected'}</strong>
            <em>{selected?.effect || activeTarget?.detail || 'Click the popup suggestion to direct the next action.'}</em>
          </div>
        </section>

        {popupOpen && !complete ? (
          <aside className={`prompt-suggestion-popover ${selected?.tone || 'neutral'}`} aria-label="Prompt Suggestion Popup">
            <div className="suggestion-popover-header">
              <span>{payload.popup_kicker || 'AI Suggestion'}</span>
              <button className="suggestion-close-button" type="button" onClick={dismissPopup} aria-label="Dismiss suggestion">
                x
              </button>
            </div>
            <strong>{selected?.label || payload.popup_title || 'Choose suggested action'}</strong>
            <p>{selected?.prompt || payload.popup_body || 'Pick one suggestion to steer the current arena move.'}</p>
            <div className="suggestion-option-list">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  className={`suggestion-option ${selectedId === suggestion.id ? 'selected' : ''} ${suggestion.tone || 'neutral'}`}
                  type="button"
                  onClick={() => chooseSuggestion(suggestion.id)}
                >
                  <span>{suggestion.kicker || 'Suggestion'}</span>
                  <strong>{suggestion.label}</strong>
                  <em>{suggestion.effect}</em>
                </button>
              ))}
            </div>
            <div className="suggestion-command-row">
              <button className="button button-brand compact" type="button" onClick={applySuggestion} disabled={!selectedId}>
                <Check size={18} />
                <span>Apply suggestion</span>
              </button>
              <button className="button button-void compact" type="button" onClick={dismissPopup}>
                <ArrowRight size={18} />
                <span>Dismiss</span>
              </button>
            </div>
          </aside>
        ) : (
          <aside className={`suggestion-result-card ${applied ? 'applied' : 'dismissed'}`}>
            <span>{applied ? 'Suggestion applied' : 'Suggestion dismissed'}</span>
            <strong>{applied ? selected?.label : 'No suggestion used'}</strong>
            <p>{applied ? selected?.effect : payload.dismissed_text || 'The user keeps control and continues without this prompt suggestion.'}</p>
            <button className="button button-void compact" type="button" onClick={reopenPopup}>
              <CirclesThreePlus size={18} />
              <span>Open again</span>
            </button>
          </aside>
        )}
      </div>
    </ModuleFrame>
  );
}

export function CrisisInterruptModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const responses = Array.isArray(payload.responses) ? payload.responses : [];
  const startedAt = useRef(Date.now());
  const [selectedId, setSelectedId] = useState(savedAction.selected_id || '');
  const selected = responses.find((response) => response.id === selectedId);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'crisis_interrupt', {
        selected_id: selectedId,
        response_label: selected?.label || null,
        consequence: selected?.consequence || null,
        pressure_tone: selected?.tone || 'pending',
        time_to_decide_ms: Date.now() - startedAt.current,
      }),
      Boolean(selectedId)
    );
  }, [module, onOutput, selected, selectedId]);

  return (
    <ModuleFrame
      module={module}
      icon={<ArrowUp size={22} />}
      eyebrow="Crisis interrupt"
      aside={
        <>
          <span>{selected ? 'response locked' : 'awaiting response'}</span>
          <span>{payload.pressure || 'live pressure'}</span>
        </>
      }
    >
      <div className="lab-crisis-banner">
        <strong>{payload.event || 'New interrupt detected'}</strong>
        <span>{payload.context || 'The arena state changed before the team was ready.'}</span>
      </div>
      <div className="lab-choice-grid">
        {responses.map((response) => (
          <button
            key={response.id}
            className={`lab-choice ${selectedId === response.id ? 'selected' : ''}`}
            type="button"
            onClick={() => setSelectedId(response.id)}
          >
            <strong>{response.label}</strong>
            <span>{response.consequence}</span>
          </button>
        ))}
      </div>
      {selected ? <p className={`lab-feedback ${selected.tone || 'neutral'}`}>{selected.consequence}</p> : null}
    </ModuleFrame>
  );
}

export function PulseLockModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const lanes = Array.isArray(payload.lanes) ? payload.lanes : [];
  const requiredLocks = Math.min(lanes.length, Number(payload.required_locks || lanes.length || 0));
  const startedAt = useRef(Date.now());
  const [locks, setLocks] = useState(Array.isArray(savedAction.locks) ? savedAction.locks : []);
  const lockedIds = useMemo(() => locks.map((lock) => lock.id), [locks]);
  const syncScore = locks.length
    ? Math.round(locks.reduce((sum, lock) => sum + Number(lock.sync_score || 0), 0) / locks.length)
    : 0;
  const complete = requiredLocks > 0 && locks.length >= requiredLocks;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'pulse_lock', {
        locks,
        locked_ids: lockedIds,
        required_locks: requiredLocks,
        sync_score: syncScore,
        pressure_state: complete ? 'synced' : 'drifting',
        time_to_sync_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [complete, lockedIds, locks, module, onOutput, requiredLocks, syncScore]);

  function lockPulse(lane, index) {
    setLocks((current) => {
      if (current.some((lock) => lock.id === lane.id)) return current;
      const targetWindow = clamp(Number(lane.target_window ?? 64), 8, 92);
      const phase = Math.round((Date.now() / 37 + index * 23) % 100);
      const drift = Math.abs(phase - targetWindow);
      const syncScoreValue = clamp(Math.round(100 - drift * 1.2), 42, 99);

      return [
        ...current,
        {
          id: lane.id,
          label: lane.label,
          phase,
          target_window: targetWindow,
          sync_score: syncScoreValue,
          sync_label: syncScoreValue >= 80 ? 'clean lock' : syncScoreValue >= 62 ? 'rough lock' : 'late lock',
          lock_order: current.length + 1,
        },
      ];
    });
  }

  return (
    <ModuleFrame
      module={module}
      icon={<ArrowUp size={22} />}
      eyebrow="Pulse lock"
      aside={
        <>
          <span>{locks.length}/{requiredLocks} locked</span>
          <span>{complete ? 'sync stable' : 'pressure moving'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="pulse-lock-stack">
        {lanes.map((lane, index) => {
          const locked = locks.find((lock) => lock.id === lane.id);
          const targetWindow = clamp(Number(lane.target_window ?? 64), 8, 92);
          const speed = clamp(Number(lane.speed_seconds || 2.8 - index * 0.22), 1.6, 4);

          return (
            <div key={lane.id} className={`pulse-lane ${locked ? 'locked' : ''}`}>
              <div className="pulse-lane-header">
                <div>
                  <strong>{lane.label}</strong>
                  <span>{lane.description || 'Lock this pulse before the rhythm drifts.'}</span>
                </div>
                <span className="pulse-status">{locked ? locked.sync_label : lane.pressure || 'moving'}</span>
              </div>
              <div className="pulse-track" aria-hidden="true">
                <span className="pulse-target" style={{ left: `${targetWindow}%` }} />
                <span
                  className="pulse-runner"
                  style={{
                    animationDelay: `${index * -0.42}s`,
                    animationDuration: `${speed}s`,
                  }}
                />
              </div>
              <button
                className="button button-void compact pulse-lock-button"
                type="button"
                onClick={() => lockPulse(lane, index)}
                disabled={Boolean(locked)}
              >
                <Check size={18} />
                <span>{locked ? `Score ${locked.sync_score}` : `Lock ${lane.label}`}</span>
              </button>
            </div>
          );
        })}
      </div>
      <div className={`pulse-scoreboard ${complete ? 'complete' : ''}`}>
        <strong>{syncScore || '--'}</strong>
        <span>{complete ? payload.complete_text || 'Mission rhythm is stable enough to commit.' : payload.pending_text || 'Lock every active pulse to stabilize the commit window.'}</span>
      </div>
    </ModuleFrame>
  );
}

export function StakeWagerModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const levels = Array.isArray(payload.levels) ? payload.levels : [];
  const initialLevel = savedAction.selected_level || levels[0]?.id || '';
  const startedAt = useRef(Date.now());
  const [selectedLevel, setSelectedLevel] = useState(initialLevel);
  const [locked, setLocked] = useState(Boolean(savedAction.locked));
  const selected = levels.find((level) => level.id === selectedLevel);
  const confidence = Number(selected?.confidence || 0);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'stake_wager', {
        selected_level: selectedLevel,
        confidence,
        risk: selected?.risk || null,
        reward: selected?.reward || null,
        locked,
        time_to_lock_ms: Date.now() - startedAt.current,
      }),
      locked
    );
  }, [confidence, locked, module, onOutput, selected, selectedLevel]);

  function chooseLevel(levelId) {
    setSelectedLevel(levelId);
    setLocked(false);
  }

  return (
    <ModuleFrame
      module={module}
      icon={<SlidersHorizontal size={22} />}
      eyebrow="Stake wager"
      aside={
        <>
          <span>{confidence}% confidence</span>
          <span>{locked ? 'stake locked' : 'unlocked'}</span>
        </>
      }
    >
      <div className="stake-meter" aria-hidden="true">
        <span style={{ width: `${confidence}%` }} />
      </div>
      <div className="stake-levels">
        {levels.map((level) => (
          <button
            key={level.id}
            className={`stake-level ${selectedLevel === level.id ? 'selected' : ''}`}
            type="button"
            onClick={() => chooseLevel(level.id)}
          >
            <strong>{level.label}</strong>
            <span>{level.risk}</span>
          </button>
        ))}
      </div>
      <div className="stake-summary">
        <span>{selected?.reward || payload.default_reward || 'Reward depends on the next decision.'}</span>
        <button className="button button-void compact" type="button" onClick={() => setLocked(true)} disabled={!selectedLevel || locked}>
          <Check size={18} />
          <span>{locked ? 'Stake locked' : 'Lock stake'}</span>
        </button>
      </div>
    </ModuleFrame>
  );
}

export function ConstraintSwitchboardModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const constraints = Array.isArray(payload.constraints) ? payload.constraints : [];
  const startedAt = useRef(Date.now());
  const [activeIds, setActiveIds] = useState(
    Array.isArray(savedAction.active_constraints) ? savedAction.active_constraints : constraints.filter((item) => item.default_active).map((item) => item.id)
  );
  const activeConstraints = constraints.filter((constraint) => activeIds.includes(constraint.id));
  const pressureScore = activeConstraints.reduce((sum, constraint) => sum + Number(constraint.pressure || 0), 0);
  const visibleTradeoffs = activeConstraints.map((constraint) => constraint.tradeoff).filter(Boolean);
  const visibleTradeoffText = visibleTradeoffs.join(' + ');
  const complete = activeIds.length > 0;

  useEffect(() => {
    onOutput(
      makeOutput(module, 'constraint_switchboard', {
        active_constraints: activeIds,
        pressure_score: pressureScore,
        visible_tradeoffs: visibleTradeoffs,
        time_to_configure_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [activeIds, complete, module, onOutput, pressureScore, visibleTradeoffText]);

  function toggleConstraint(constraintId) {
    setActiveIds((current) =>
      current.includes(constraintId)
        ? current.filter((item) => item !== constraintId)
        : [...current, constraintId]
    );
  }

  return (
    <ModuleFrame
      module={module}
      icon={<SlidersHorizontal size={22} />}
      eyebrow="Constraint switchboard"
      aside={
        <>
          <span>{activeIds.length} constraints active</span>
          <span>pressure {pressureScore}</span>
        </>
      }
    >
      <div className="switchboard-grid">
        {constraints.map((constraint) => {
          const active = activeIds.includes(constraint.id);
          return (
            <button
              key={constraint.id}
              className={`switch-toggle ${active ? 'active' : ''}`}
              type="button"
              onClick={() => toggleConstraint(constraint.id)}
            >
              <strong>{constraint.label}</strong>
              <span>{active ? constraint.tradeoff : 'Inactive'}</span>
            </button>
          );
        })}
      </div>
      <div className={`lab-feedback ${complete ? 'warning' : 'neutral'}`}>
        {complete ? visibleTradeoffText : 'Activate at least one constraint.'}
      </div>
    </ModuleFrame>
  );
}

export function ConsequenceDominoModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const dominoes = Array.isArray(payload.dominoes) ? payload.dominoes : [];
  const startedAt = useRef(Date.now());
  const [order, setOrder] = useState(Array.isArray(savedAction.ordered_ids) ? savedAction.ordered_ids : []);
  const expectedOrder = useMemo(
    () => (Array.isArray(payload.expected_order) ? payload.expected_order : dominoes.map((item) => item.id)),
    [dominoes, payload.expected_order]
  );
  const complete = dominoes.length > 0 && order.length === dominoes.length;
  const available = dominoes.filter((domino) => !order.includes(domino.id));
  const ordered = order.map((id) => dominoes.find((domino) => domino.id === id)).filter(Boolean);
  const matchCount = order.reduce((count, id, index) => count + (expectedOrder[index] === id ? 1 : 0), 0);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'consequence_domino', {
        ordered_ids: order,
        expected_order: expectedOrder,
        match_count: matchCount,
        time_to_sequence_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [complete, expectedOrder, matchCount, module, onOutput, order]);

  function chooseDomino(dominoId) {
    setOrder((current) => (current.includes(dominoId) ? current : [...current, dominoId]));
  }

  return (
    <ModuleFrame
      module={module}
      icon={<Stack size={22} />}
      eyebrow="Consequence domino"
      aside={
        <>
          <span>{order.length}/{dominoes.length} placed</span>
          <span>{complete ? `${matchCount} aligned` : 'chain open'}</span>
        </>
      }
    >
      <div className="domino-chain">
        {ordered.length ? (
          ordered.map((domino, index) => (
            <button key={domino.id} className="domino-item placed" type="button" onClick={() => setOrder(order.filter((id) => id !== domino.id))}>
              <span>{index + 1}</span>
              <strong>{domino.label}</strong>
            </button>
          ))
        ) : (
          <p className="muted">Build the consequence chain.</p>
        )}
      </div>
      <div className="domino-bank">
        {available.map((domino) => (
          <button key={domino.id} className="domino-item" type="button" onClick={() => chooseDomino(domino.id)}>
            <strong>{domino.label}</strong>
            <span>{domino.effect}</span>
          </button>
        ))}
      </div>
      {order.length ? (
        <button className="button button-void compact" type="button" onClick={() => setOrder([])}>
          <ArrowBendUpLeft size={18} />
          <span>Reset chain</span>
        </button>
      ) : null}
    </ModuleFrame>
  );
}

function TimelineTrail({ steps = [] }) {
  return (
    <div className="timeline-trail">
      {steps.map((step, index) => (
        <div className="timeline-step" key={`${step}-${index}`}>
          <span>{String(index + 1).padStart(2, '0')}</span>
          <strong>{step}</strong>
        </div>
      ))}
    </div>
  );
}

export function AlternateTimelineModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const actualPath = payload.actual_path || {};
  const alternates = Array.isArray(payload.alternates) ? payload.alternates : [];
  const startedAt = useRef(Date.now());
  const [selectedId, setSelectedId] = useState(savedAction.selected_timeline_id || '');
  const [learningSignal, setLearningSignal] = useState(savedAction.learning_signal || '');
  const selected = alternates.find((timeline) => timeline.id === selectedId);
  const learningSignals = selected?.learning_signals || payload.learning_signals || [];
  const complete = Boolean(selectedId && learningSignal);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'alternate_timeline', {
        actual_path_id: actualPath.id || null,
        selected_timeline_id: selectedId,
        selected_label: selected?.label || null,
        learning_signal: learningSignal,
        inspected_impacts: selected?.impacts || [],
        time_to_compare_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [actualPath.id, complete, learningSignal, module, onOutput, selected, selectedId]);

  function chooseTimeline(timelineId) {
    setSelectedId(timelineId);
    setLearningSignal('');
  }

  return (
    <ModuleFrame
      module={module}
      icon={<FlowArrow size={22} />}
      eyebrow="Alternate timeline"
      aside={
        <>
          <span>{selected ? 'what-if open' : 'choose replay'}</span>
          <span>{complete ? 'learning locked' : 'reflection pending'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="timeline-compare-grid">
        <section className="timeline-card actual">
          <p className="eyebrow">{actualPath.kicker || 'Your path'}</p>
          <h3>{actualPath.label || 'Committed decision'}</h3>
          <TimelineTrail steps={actualPath.steps || []} />
          <p>{actualPath.summary || 'This is the path the user already committed.'}</p>
        </section>
        <section className={`timeline-card alternate ${selected ? 'selected' : ''}`}>
          <p className="eyebrow">What-if path</p>
          {selected ? (
            <>
              <h3>{selected.label}</h3>
              <TimelineTrail steps={selected.steps || []} />
              <p>{selected.summary}</p>
            </>
          ) : (
            <div className="timeline-empty">
              <strong>Replay locked</strong>
              <span>Pick one road not taken to reveal its consequence chain.</span>
            </div>
          )}
        </section>
      </div>
      <div className="timeline-option-grid">
        {alternates.map((timeline) => (
          <button
            key={timeline.id}
            className={`timeline-option ${selectedId === timeline.id ? 'selected' : ''}`}
            type="button"
            onClick={() => chooseTimeline(timeline.id)}
          >
            <span>{timeline.kicker || 'Replay'}</span>
            <strong>{timeline.label}</strong>
            <em>{timeline.preview}</em>
          </button>
        ))}
      </div>
      {selected ? (
        <>
          <div className="timeline-impact-grid">
            {(selected.impacts || []).map((impact) => (
              <div className={`timeline-impact ${impact.tone || 'neutral'}`} key={impact.id || impact.label}>
                <span>{impact.label}</span>
                <strong>{impact.value}</strong>
              </div>
            ))}
          </div>
          <div className="reflection-tags">
            {learningSignals.map((signal) => (
              <button
                key={signal.id}
                className={`reflection-tag ${learningSignal === signal.id ? 'selected' : ''}`}
                type="button"
                onClick={() => setLearningSignal(signal.id)}
              >
                {signal.label}
              </button>
            ))}
          </div>
          <p className={`lab-feedback ${complete ? 'positive' : 'warning'}`}>
            {complete ? selected.lesson : 'Choose the learning signal that best explains the tradeoff.'}
          </p>
        </>
      ) : null}
    </ModuleFrame>
  );
}

export function BotCouncilModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const advisors = Array.isArray(payload.advisors) ? payload.advisors : [];
  const startedAt = useRef(Date.now());
  const [decision, setDecision] = useState(savedAction.decision || '');
  const selectedAdvisor = advisors.find((advisor) => advisor.id === decision);
  const complete = Boolean(decision);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'bot_council', {
        decision,
        selected_label: selectedAdvisor?.name || (decision === 'reject_all' ? 'Reject all' : null),
        council_size: advisors.length,
        time_to_choose_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [advisors.length, complete, decision, module, onOutput, selectedAdvisor]);

  return (
    <ModuleFrame
      module={module}
      icon={<CirclesThreePlus size={22} />}
      eyebrow="Bot council"
      aside={
        <>
          <span>{advisors.length} signals</span>
          <span>{complete ? 'stance locked' : 'council arguing'}</span>
        </>
      }
    >
      <div className="council-grid">
        {advisors.map((advisor) => (
          <button
            key={advisor.id}
            className={`council-card ${decision === advisor.id ? 'selected' : ''}`}
            type="button"
            onClick={() => setDecision(advisor.id)}
          >
            <span>{advisor.role}</span>
            <strong>{advisor.name}</strong>
            <p>{advisor.argument}</p>
          </button>
        ))}
      </div>
      <button
        className={`button button-void compact ${decision === 'reject_all' ? 'active' : ''}`}
        type="button"
        onClick={() => setDecision('reject_all')}
      >
        <ArrowRight size={18} />
        <span>Reject council</span>
      </button>
      {complete ? (
        <p className="lab-feedback positive">
          {selectedAdvisor ? `${selectedAdvisor.name} becomes the current signal.` : 'The team rejects every recommendation and owns the risk.'}
        </p>
      ) : null}
    </ModuleFrame>
  );
}

export function ImplicationModule({ module }) {
  const payload = unwrapPayload(module.payload);
  const type = getModuleType(module);
  const impacts = Array.isArray(payload.impacts) ? payload.impacts : [];
  const featureLabel = type === 'fast_implication' ? 'Fast Implication' : 'Implication';

  return (
    <ModuleFrame
      module={module}
      icon={<ChartBar size={22} />}
      eyebrow={featureLabel}
      aside={
        <>
          <span>{type === 'fast_implication' ? 'hint before commit' : 'consequence already active'}</span>
          <span>{impacts.length} signals</span>
        </>
      }
    >
      <div className={`output-signal-panel ${type === 'fast_implication' ? 'fast' : 'confirmed'}`}>
        <p className="eyebrow">{payload.kicker || featureLabel}</p>
        <strong>{payload.statement || payload.summary || 'Consequence signal is visible.'}</strong>
        {payload.detail ? <span>{payload.detail}</span> : null}
      </div>
      {impacts.length ? (
        <div className="output-impact-grid">
          {impacts.map((impact) => (
            <div className={`output-impact ${impact.tone || 'neutral'}`} key={impact.id || impact.label}>
              <span>{impact.label}</span>
              <strong>{impact.value}</strong>
              {impact.detail ? <em>{impact.detail}</em> : null}
            </div>
          ))}
        </div>
      ) : null}
    </ModuleFrame>
  );
}

export function AutoAssignmentModule({ module }) {
  const payload = unwrapPayload(module.payload);
  const assignments = Array.isArray(payload.assignments) ? payload.assignments : [];

  return (
    <ModuleFrame
      module={module}
      icon={<CirclesThreePlus size={22} />}
      eyebrow="Auto Assignment"
      aside={
        <>
          <span>{assignments.length} generated assignments</span>
          <span>{payload.strategy || 'system distribution'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="assignment-lane-grid">
        {assignments.map((assignment) => (
          <section className="assignment-lane" key={assignment.id || `${assignment.role}-${assignment.assignee}`}>
            <span>{assignment.role}</span>
            <strong>{assignment.assignee}</strong>
            <p>{assignment.reason}</p>
            {assignment.load ? <em>{assignment.load}</em> : null}
          </section>
        ))}
      </div>
      {payload.consequence ? <p className="lab-feedback positive">{payload.consequence}</p> : null}
    </ModuleFrame>
  );
}

export function VotingModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const options = Array.isArray(payload.options) ? payload.options : [];
  const teamSignals = Array.isArray(payload.team_signals) ? payload.team_signals : [];
  const startedAt = useRef(Date.now());
  const [selectedId, setSelectedId] = useState(savedAction.selected_option_id || '');
  const selected = options.find((option) => option.id === selectedId);

  useEffect(() => {
    onOutput(
      makeOutput(module, 'voting', {
        selected_option_id: selectedId,
        selected_label: selected?.label || null,
        team_signals: teamSignals,
        time_to_vote_ms: Date.now() - startedAt.current,
      }),
      Boolean(selectedId)
    );
  }, [module, onOutput, selected, selectedId, teamSignals]);

  return (
    <ModuleFrame
      module={module}
      icon={<Check size={22} />}
      eyebrow="Voting"
      aside={
        <>
          <span>{teamSignals.length} team signals</span>
          <span>{selected ? 'vote captured' : 'vote open'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="vote-signal-strip">
        {teamSignals.map((signal) => (
          <span key={signal.id || signal.name}>
            <strong>{signal.name}</strong>
            {signal.vote}
          </span>
        ))}
      </div>
      <div className="lab-choice-grid">
        {options.map((option) => (
          <button
            key={option.id}
            className={`lab-choice ${selectedId === option.id ? 'selected' : ''}`}
            type="button"
            onClick={() => setSelectedId(option.id)}
          >
            <strong>{option.label}</strong>
            <span>{option.description || option.effect}</span>
          </button>
        ))}
      </div>
      {selected ? <p className="lab-feedback positive">{selected.feedback || `Team vote locked on ${selected.label}.`}</p> : null}
    </ModuleFrame>
  );
}

export function ManualAssignmentModule({ module, onOutput, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const savedAction = getSavedActionData(module, savedOutput);
  const roles = Array.isArray(payload.roles) ? payload.roles : [];
  const targets = Array.isArray(payload.targets) ? payload.targets : [];
  const startedAt = useRef(Date.now());
  const initialAssignments = useMemo(() => {
    return roles.reduce((acc, role) => {
      const saved = Array.isArray(savedAction.assignments)
        ? savedAction.assignments.find((assignment) => assignment.role_id === role.id)
        : null;
      acc[role.id] = saved?.target_id || role.default_target_id || '';
      return acc;
    }, {});
  }, [roles, savedAction.assignments]);
  const [assignments, setAssignments] = useState(initialAssignments);
  const complete = roles.length > 0 && roles.every((role) => assignments[role.id]);
  const assignmentList = useMemo(
    () =>
      roles.map((role) => ({
        role_id: role.id,
        role_label: role.label,
        target_id: assignments[role.id] || null,
        target_label: targets.find((target) => target.id === assignments[role.id])?.label || null,
      })),
    [assignments, roles, targets]
  );

  useEffect(() => {
    onOutput(
      makeOutput(module, 'manual_assignment', {
        assignments: assignmentList,
        time_to_assign_ms: Date.now() - startedAt.current,
      }),
      complete
    );
  }, [assignmentList, complete, module, onOutput]);

  function assignRole(roleId, targetId) {
    setAssignments((current) => ({
      ...current,
      [roleId]: targetId,
    }));
  }

  return (
    <ModuleFrame
      module={module}
      icon={<CirclesThreePlus size={22} />}
      eyebrow="Manual Assignment"
      aside={
        <>
          <span>{assignmentList.filter((assignment) => assignment.target_id).length}/{roles.length} assigned</span>
          <span>{complete ? 'handoff locked' : 'handoff open'}</span>
        </>
      }
    >
      {payload.prompt ? <p className="muted">{payload.prompt}</p> : null}
      <div className="manual-assignment-grid">
        {roles.map((role) => (
          <section className="manual-assignment-row" key={role.id}>
            <div>
              <strong>{role.label}</strong>
              <span>{role.description}</span>
            </div>
            <div className="manual-target-grid">
              {targets.map((target) => (
                <button
                  key={target.id}
                  className={`reflection-tag ${assignments[role.id] === target.id ? 'selected' : ''}`}
                  type="button"
                  onClick={() => assignRole(role.id, target.id)}
                >
                  {target.label}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className={`lab-feedback ${complete ? 'positive' : 'warning'}`}>
        {complete ? payload.complete_text || 'Manual handoff is ready.' : payload.pending_text || 'Assign every role before commit.'}
      </p>
    </ModuleFrame>
  );
}

function renderMetric(payload) {
  const data = payload.data || payload;
  const value = data.value ?? data.metric?.value ?? '-';
  const label = data.label || data.metric?.label || payload.title || 'Metric';
  const unit = data.unit || data.metric?.unit || '';

  return (
    <div className="metric-card">
      <strong>{value}{unit}</strong>
      <span>{label}</span>
    </div>
  );
}

function renderDelta(payload) {
  const data = payload.data || {};
  const sentiment = data.delta?.sentiment || 'neutral';

  return (
    <div className={`delta-grid ${sentiment}`}>
      <div>
        <span>{data.before?.label || 'Before'}</span>
        <strong>{data.before?.value ?? '-'}{data.before?.unit || ''}</strong>
      </div>
      <div>
        <span>{data.after?.label || 'After'}</span>
        <strong>{data.after?.value ?? '-'}{data.after?.unit || ''}</strong>
      </div>
      <div>
        <span>Delta</span>
        <strong>{data.delta?.value ?? '-'}{data.after?.unit || data.before?.unit || ''}</strong>
      </div>
    </div>
  );
}

function chartRows(payload) {
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.rows)) return payload.rows;
  if (Array.isArray(payload.values)) return payload.values;
  return [];
}

function renderChart(payload, type) {
  const rows = chartRows(payload);
  const first = rows[0] || {};
  const keys = Object.keys(first);
  const labelKey = payload.label_key || keys[0] || 'label';
  const valueKey = payload.value_key || keys.find((key) => key !== labelKey) || 'value';

  return (
    <div className="chart-shell">
      <ResponsiveContainer width="100%" height={220}>
        {type === 'line_chart' ? (
          <LineChart data={rows}>
            <CartesianGrid stroke="#333849" vertical={false} />
            <XAxis dataKey={labelKey} stroke="#9DA3B4" tickLine={false} axisLine={false} />
            <YAxis stroke="#9DA3B4" tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: '#1C2030', border: '1px solid #333849', color: '#E8E4D9' }} />
            <Line type="monotone" dataKey={valueKey} stroke="#9DA3B4" strokeWidth={2} dot={false} />
          </LineChart>
        ) : (
          <BarChart data={rows}>
            <CartesianGrid stroke="#333849" vertical={false} />
            <XAxis dataKey={labelKey} stroke="#9DA3B4" tickLine={false} axisLine={false} />
            <YAxis stroke="#9DA3B4" tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: '#1C2030', border: '1px solid #333849', color: '#E8E4D9' }} />
            <Bar dataKey={valueKey} fill="#9DA3B4" radius={[4, 4, 0, 0]} />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

function renderTable(payload) {
  const rows = chartRows(payload);
  const columns = payload.columns || Object.keys(rows[0] || {});

  return (
    <div className="table-shell">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${index}-${columns.join('-')}`}>
              {columns.map((column) => (
                <td key={column}>{row[column]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DataModule({ module }) {
  const payload = unwrapPayload(module.payload);
  const vizType = payload.viz_type || payload.type || 'metric_card';
  let content = renderMetric(payload);

  if (vizType === 'delta_card') content = renderDelta(payload);
  if (vizType === 'table') content = renderTable(payload);
  if (vizType === 'bar_chart' || vizType === 'line_chart') content = renderChart(payload, vizType);

  return (
    <ModuleFrame module={module} icon={<ChartBar size={22} />} eyebrow={vizType.replaceAll('_', ' ')}>
      {content}
    </ModuleFrame>
  );
}

export function FlowEntryModule({ module, onOpenFlow, savedOutput }) {
  const payload = unwrapPayload(module.payload);
  const canvas = payload.canvas_state || payload;
  const nodes = Array.isArray(canvas.nodes) ? canvas.nodes : [];
  const edges = Array.isArray(canvas.edges) ? canvas.edges : [];
  const savedCanvas = savedOutput?.value?.action_data?.canvas_state;

  return (
    <ModuleFrame
      module={module}
      icon={<FlowArrow size={22} />}
      eyebrow={payload.scaffold_type ? `Flow ${payload.scaffold_type}` : 'Flow'}
      aside={
        <>
          <span>{nodes.length} nodes</span>
          <span>{edges.length} edges</span>
        </>
      }
    >
      <div className="flow-entry">
        <p>{payload.prompt || 'Open the flow editor to build or adjust the diagram.'}</p>
        {savedCanvas ? (
          <div className="saved-canvas-state">
            <Check size={18} />
            <span>Canvas saved with {savedCanvas.nodes?.length || 0} nodes</span>
          </div>
        ) : null}
        <button className="button button-void compact" type="button" onClick={() => onOpenFlow(module)}>
          <FlowArrow size={18} />
          <span>{getModuleType(module) === 'flow_output' ? 'View diagram' : 'Open diagram'}</span>
        </button>
      </div>
    </ModuleFrame>
  );
}

export function UnknownModule({ module }) {
  const payload = unwrapPayload(module.payload);

  return (
    <ModuleFrame module={module} icon={<PlugsIcon />} eyebrow="Unregistered module">
      <pre className="payload-preview">{JSON.stringify(payload, null, 2)}</pre>
    </ModuleFrame>
  );
}

function PlugsIcon() {
  return <FlowArrow size={22} weight="regular" />;
}

export const moduleRegistry = {
  text: TextModule,
  text_input: TextModule,
  text_output: TextModule,
  selection: SelectionModule,
  adjustable_bar: AdjustableBarModule,
  drag_and_drop: DragDropModule,
  swipe: SwipeModule,
  visual_mission_board: VisualMissionBoardModule,
  spatial_route_command: SpatialRouteCommandModule,
  system_circuit_console: SystemCircuitConsoleModule,
  prompt_suggestion_popup: PromptSuggestionPopupModule,
  crisis_interrupt: CrisisInterruptModule,
  pulse_lock: PulseLockModule,
  stake_wager: StakeWagerModule,
  constraint_switchboard: ConstraintSwitchboardModule,
  consequence_domino: ConsequenceDominoModule,
  alternate_timeline: AlternateTimelineModule,
  bot_council: BotCouncilModule,
  implication: ImplicationModule,
  fast_implication: ImplicationModule,
  auto_assignment: AutoAssignmentModule,
  voting: VotingModule,
  manual_assignment: ManualAssignmentModule,
  data: DataModule,
  flow: FlowEntryModule,
  flow_input: FlowEntryModule,
  flow_output: FlowEntryModule,
};
