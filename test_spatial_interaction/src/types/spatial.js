// Spatial Interaction Types, Constants, Data Structures & State Machine Reducer

export const NODE_TYPES = {
  PLAYER: 'player',
  ENEMY: 'enemy',
  NPC: 'npc'
};

export const LOG_LEVELS = {
  INFO: 'INFO',
  WARN: 'WARN',
  ALERT: 'ALERT',
  SUCCESS: 'SUCCESS',
  EXEC: 'EXEC'
};

export const ACTION_MODES = {
  NAV_NODE: 'nav_node',
  EXECUTE_OPERATION: 'execute_operation',
  BUILD_PLAN: 'build_plan',
  DEPLOY_NODE: 'deploy_node'
};

export const GRID_SIZE = 10;

export const SCENARIOS = {
  PERIMETER_BREACH: 'perimeter_breach',
  CORE_ASSAULT: 'core_assault',
  DATA_HEIST: 'data_heist'
};

export function gridPosToRef(x, y) {
  if (typeof x !== 'number' || typeof y !== 'number') return 'INVALID';
  if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return 'INVALID';
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  return `${letters[x]}${y + 1}`;
}

export function posToGridRef(x, y) {
  return gridPosToRef(x, y);
}

export function gridRefToPos(ref) {
  if (!ref || ref.length < 2) return { x: 0, y: 0 };
  const colChar = ref[0].toUpperCase();
  const rowStr = ref.slice(1);
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const x = Math.max(0, letters.indexOf(colChar));
  const y = Math.max(0, parseInt(rowStr, 10) - 1);
  return { x, y };
}

export function manhattanDistance(posA, posB) {
  if (!posA || !posB) return 0;
  return Math.abs(posA.x - posB.x) + Math.abs(posA.y - posB.y);
}

export const INITIAL_STATE = {
  currentScenario: SCENARIOS.PERIMETER_BREACH,
  turn: 1,
  turnPhase: 'PLAYER TURN',
  ap: 4,
  maxAp: 4,
  audioMuted: false,
  scanlinesEnabled: true,
  selectedNodeId: 'node-player-1',
  activeActionMode: null,
  planQueue: [],
  extractedIntel: [],
  terminalLogs: [
    {
      id: 'log-1',
      timestamp: new Date().toISOString(),
      type: 'INFO',
      message: 'System initialization complete. Sector 7 operational.'
    },
    {
      id: 'log-2',
      timestamp: new Date().toISOString(),
      type: 'INFO',
      message: 'Hacker Core Alpha connected on cell C4. AP capacity set to 4/4.'
    }
  ],
  nodes: [
    {
      id: 'node-player-1',
      name: 'Hacker Core Alpha',
      type: NODE_TYPES.PLAYER,
      subType: 'Command Unit',
      gridPos: { x: 2, y: 3 },
      gridRef: 'C4',
      stats: { hp: 100, maxHp: 100, ap: 4, maxAp: 4, attack: 25, defense: 15, range: 3 },
      status: 'idle',
      color: '#00f0ff',
      icon: 'Shield',
      description: 'Primary hacker unit responsible for counter-operation execution.'
    },
    {
      id: 'node-enemy-1',
      name: 'Firewall Sentinel',
      type: NODE_TYPES.ENEMY,
      subType: 'Defense Node',
      gridPos: { x: 6, y: 3 },
      gridRef: 'G4',
      threatRadius: 3,
      stats: { hp: 100, maxHp: 100, ap: 2, maxAp: 2, attack: 40, defense: 20, range: 4 },
      status: 'idle',
      color: '#ff0055',
      icon: 'Zap',
      description: 'Heavy firewall defense node.'
    },
    {
      id: 'node-npc-1',
      name: 'Intel Terminal',
      type: NODE_TYPES.NPC,
      subType: 'Intel Vault',
      gridPos: { x: 4, y: 6 },
      gridRef: 'E7',
      payload: 'CYBER_KEY_V2',
      stats: { hp: 50, maxHp: 50, ap: 0, maxAp: 0, attack: 0, defense: 5, range: 0 },
      status: 'idle',
      color: '#39ff14',
      icon: 'Database',
      description: 'Encrypted telemetry server containing sector access codes.'
    }
  ],
  paths: [
    {
      id: 'path-1',
      fromNodeId: 'node-player-1',
      toNodeId: 'node-enemy-1',
      type: 'nav_route',
      status: 'active',
      color: '#00f0ff'
    }
  ]
};

export function spatialReducer(state, action) {
  if (!action || !action.type) return state;

  switch (action.type) {
    case 'SELECT_NODE':
      return {
        ...state,
        selectedNodeId: action.payload
      };

    case 'SET_ACTION_MODE':
      return {
        ...state,
        activeActionMode: action.payload
      };

    case 'TOGGLE_AUDIO':
      return {
        ...state,
        audioMuted: !state.audioMuted
      };

    case 'TOGGLE_SCANLINES':
      return {
        ...state,
        scanlinesEnabled: !state.scanlinesEnabled
      };

    case 'CLEAR_TERMINAL':
      return {
        ...state,
        terminalLogs: []
      };

    case 'END_TURN': {
      const nextTurn = state.turn + 1;
      const endTurnLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        type: 'INFO',
        message: `Turn ${state.turn} ended. AP restored to max.`
      };
      return {
        ...state,
        turn: nextTurn,
        ap: state.maxAp,
        terminalLogs: [...state.terminalLogs, endTurnLog]
      };
    }

    case 'LOAD_SCENARIO': {
      const scenario = action.payload;
      const scenarioLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        type: 'INFO',
        message: `Loaded scenario: ${scenario}`
      };
      return {
        ...state,
        currentScenario: scenario,
        turn: 1,
        ap: state.maxAp,
        planQueue: [],
        terminalLogs: [scenarioLog, ...state.terminalLogs]
      };
    }

    case 'NAV_NODE': {
      const { nodeId, targetPos } = action.payload || {};
      const targetNodeId = nodeId || 'node-player-1';
      if (!targetPos) return state;

      if (targetPos.x < 0 || targetPos.x >= GRID_SIZE || targetPos.y < 0 || targetPos.y >= GRID_SIZE) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: '[NAV] Invalid target position (out of bounds)'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const nodeIndex = state.nodes.findIndex(n => n.id === targetNodeId);
      if (nodeIndex === -1) return state;
      const node = state.nodes[nodeIndex];

      const dist = manhattanDistance(node.gridPos, targetPos);
      if (dist <= 0) {
        const execLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'EXEC',
          message: `[NAV] ${node.name} moved to ${node.gridRef}`
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, execLog]
        };
      }

      if (state.ap < dist) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: '[NAV] Insufficient AP for navigation'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const newRef = gridPosToRef(targetPos.x, targetPos.y);

      const updatedNodes = state.nodes.map((n, idx) => {
        if (idx === nodeIndex) {
          return {
            ...n,
            gridPos: { ...targetPos },
            gridRef: newRef,
            status: 'moving'
          };
        }
        return n;
      });

      const finalNodes = updatedNodes.map(n => {
        if (n.type === NODE_TYPES.ENEMY && n.status !== 'compromised') {
          const enemyDist = manhattanDistance(targetPos, n.gridPos);
          if (enemyDist <= (n.threatRadius || 3)) {
            return { ...n, status: 'alerted' };
          }
        }
        return n;
      });

      const execLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        type: 'EXEC',
        message: `[NAV] ${node.name} moved to ${newRef}`
      };

      return {
        ...state,
        ap: state.ap - dist,
        nodes: finalNodes,
        terminalLogs: [...state.terminalLogs, execLog]
      };
    }

    case 'EXECUTE_OPERATION': {
      const { sourceNodeId, targetNodeId, operationType } = action.payload || {};
      const srcId = sourceNodeId || 'node-player-1';

      if (srcId === targetNodeId) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: 'Self-targeting is invalid'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const srcNode = state.nodes.find(n => n.id === srcId);
      const tgtNode = state.nodes.find(n => n.id === targetNodeId);

      if (!srcNode || !tgtNode) return state;

      const dist = manhattanDistance(srcNode.gridPos, tgtNode.gridPos);
      const range = srcNode.stats.range || 3;

      if (dist > range) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: 'Target out of range'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      if (tgtNode.type === NODE_TYPES.NPC) {
        if (tgtNode.status === 'extracted' || state.extractedIntel.includes(tgtNode.payload)) {
          const warnLog = {
            id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            timestamp: new Date().toISOString(),
            type: 'WARN',
            message: 'Payload already extracted'
          };
          return {
            ...state,
            terminalLogs: [...state.terminalLogs, warnLog]
          };
        }

        if (state.ap < 2) {
          const warnLog = {
            id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            timestamp: new Date().toISOString(),
            type: 'WARN',
            message: 'Insufficient AP for operation'
          };
          return {
            ...state,
            terminalLogs: [...state.terminalLogs, warnLog]
          };
        }

        const payload = tgtNode.payload || 'CYBER_KEY_V2';
        const updatedNodes = state.nodes.map(n =>
          n.id === targetNodeId ? { ...n, status: 'extracted' } : n
        );
        const execLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'EXEC',
          message: `Intel extracted: ${payload}`
        };

        return {
          ...state,
          ap: state.ap - 2,
          extractedIntel: [...state.extractedIntel, payload],
          nodes: updatedNodes,
          terminalLogs: [...state.terminalLogs, execLog]
        };
      }

      if (state.ap < 2) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: 'Insufficient AP for operation'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const damage = srcNode.stats.attack || 25;
      const newHp = Math.max(0, tgtNode.stats.hp - damage);
      const newStatus = newHp === 0 ? 'compromised' : tgtNode.status;

      const updatedNodes = state.nodes.map(n =>
        n.id === targetNodeId ? { ...n, stats: { ...n.stats, hp: newHp }, status: newStatus } : n
      );

      const opName = operationType || 'hack';
      const execLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        type: 'EXEC',
        message: `Operation ${opName} on ${tgtNode.name}`
      };

      return {
        ...state,
        ap: state.ap - 2,
        nodes: updatedNodes,
        terminalLogs: [...state.terminalLogs, execLog]
      };
    }

    case 'ADD_PLAN_WAYPOINT': {
      const { nodeOrPos } = action.payload || {};
      const pos = nodeOrPos.gridPos || nodeOrPos;
      if (!pos) return state;

      const exists = state.planQueue.some(wp => wp.x === pos.x && wp.y === pos.y);
      if (exists) return state;

      return {
        ...state,
        planQueue: [...state.planQueue, { x: pos.x, y: pos.y }]
      };
    }

    case 'CLEAR_PLAN':
      return {
        ...state,
        planQueue: []
      };

    case 'EXECUTE_PLAN': {
      if (state.planQueue.length === 0) return state;

      const playerNode = state.nodes.find(n => n.id === 'node-player-1');
      if (!playerNode) return state;

      let currentPos = playerNode.gridPos;
      let totalCost = 0;
      for (const wp of state.planQueue) {
        totalCost += manhattanDistance(currentPos, wp);
        currentPos = wp;
      }

      if (state.ap < totalCost) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: '[PLAN] Insufficient AP to execute plan'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const finalPos = state.planQueue[state.planQueue.length - 1];
      const finalRef = gridPosToRef(finalPos.x, finalPos.y);

      const updatedNodes = state.nodes.map(n =>
        n.id === 'node-player-1'
          ? { ...n, gridPos: { ...finalPos }, gridRef: finalRef, status: 'moving' }
          : n
      );

      const execLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        type: 'EXEC',
        message: `[PLAN] Executed plan route to ${finalRef}`
      };

      return {
        ...state,
        ap: state.ap - totalCost,
        nodes: updatedNodes,
        planQueue: [],
        terminalLogs: [...state.terminalLogs, execLog]
      };
    }

    case 'DEPLOY_NODE': {
      const { unitType, targetPos } = action.payload || {};
      if (!targetPos) return state;

      if (targetPos.x < 0 || targetPos.x >= GRID_SIZE || targetPos.y < 0 || targetPos.y >= GRID_SIZE) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: '[DEPLOY] Out of bounds target position'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const isOccupied = state.nodes.some(n => n.gridPos.x === targetPos.x && n.gridPos.y === targetPos.y);
      if (isOccupied) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: '[DEPLOY] Target cell occupied'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      if (state.ap < 2) {
        const warnLog = {
          id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          timestamp: new Date().toISOString(),
          type: 'WARN',
          message: '[DEPLOY] Insufficient AP for deploy'
        };
        return {
          ...state,
          terminalLogs: [...state.terminalLogs, warnLog]
        };
      }

      const uName = unitType || 'Support Relay';
      const newId = `node-deploy-${state.nodes.length + 1}`;
      const gridRef = gridPosToRef(targetPos.x, targetPos.y);

      const newNode = {
        id: newId,
        name: uName,
        type: NODE_TYPES.PLAYER,
        subType: 'Support Unit',
        gridPos: { ...targetPos },
        gridRef,
        stats: { hp: 50, maxHp: 50, ap: 2, maxAp: 2, attack: 10, defense: 10, range: 2 },
        status: 'idle',
        color: '#00f0ff',
        icon: 'Shield',
        description: 'Deployed support unit.'
      };

      const execLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        timestamp: new Date().toISOString(),
        type: 'EXEC',
        message: `[DEPLOY] ${uName} deployed on cell ${gridRef}`
      };

      return {
        ...state,
        ap: state.ap - 2,
        nodes: [...state.nodes, newNode],
        selectedNodeId: newId,
        terminalLogs: [...state.terminalLogs, execLog]
      };
    }

    default:
      return state;
  }
}
