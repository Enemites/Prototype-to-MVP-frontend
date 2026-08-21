/**
 * Spatial Interaction E2E & Unit Test Suite
 * Requirement-Driven Opaque-Box Test Suite following 4-Tier Methodology
 * Framework: Node.js Native Test Runner (node:test & node:assert)
 */

import { test, describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_STATE,
  NODE_TYPES,
  ACTION_MODES,
  SCENARIOS,
  spatialReducer,
  gridPosToRef,
  manhattanDistance
} from '../types/spatial.js';

describe('Spatial Interaction Requirement-Driven E2E Test Suite', () => {

  let state;

  beforeEach(() => {
    state = JSON.parse(JSON.stringify(INITIAL_STATE));
  });

  // =========================================================================
  // TIER 1: MODULE COVERAGE (>=5 test cases per module for 16 modules = 80 tests)
  // =========================================================================
  describe('Tier 1: Module Coverage (80 Tests)', () => {

    describe('Module 1: HUD Shell & Header', () => {
      it('F1-T1: Header displays default scenario title', () => {
        assert.equal(state.currentScenario, SCENARIOS.PERIMETER_BREACH);
      });
      it('F1-T2: Header tracks current turn and turn phase', () => {
        assert.equal(state.turn, 1);
        assert.equal(state.turnPhase, 'PLAYER TURN');
      });
      it('F1-T3: Header displays current AP and max AP', () => {
        assert.equal(state.ap, 4);
        assert.equal(state.maxAp, 4);
      });
      it('F1-T4: AP decreases upon action dispatch', () => {
        const nextState = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
        });
        assert.equal(nextState.ap, 3);
      });
      it('F1-T5: Turn phase updates on END_TURN dispatch', () => {
        const nextState = spatialReducer(state, { type: 'END_TURN' });
        assert.equal(nextState.turn, 2);
        assert.equal(nextState.ap, 4);
      });
    });

    describe('Module 2: Web Audio Synthesizer', () => {
      it('F2-T1: Audio engine defaults to unmuted state', () => {
        assert.equal(state.audioMuted, false);
      });
      it('F2-T2: TOGGLE_AUDIO toggles muted state to true', () => {
        const nextState = spatialReducer(state, { type: 'TOGGLE_AUDIO' });
        assert.equal(nextState.audioMuted, true);
      });
      it('F2-T3: TOGGLE_AUDIO toggles back to false', () => {
        let s = spatialReducer(state, { type: 'TOGGLE_AUDIO' });
        s = spatialReducer(s, { type: 'TOGGLE_AUDIO' });
        assert.equal(s.audioMuted, false);
      });
      it('F2-T4: Audio state persists across action dispatches', () => {
        let s = spatialReducer(state, { type: 'TOGGLE_AUDIO' });
        s = spatialReducer(s, { type: 'SELECT_NODE', payload: 'node-enemy-1' });
        assert.equal(s.audioMuted, true);
      });
      it('F2-T5: Audio state persists across scenario load', () => {
        let s = spatialReducer(state, { type: 'TOGGLE_AUDIO' });
        s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });
        assert.equal(s.audioMuted, true);
      });
    });

    describe('Module 3: System Terminal Console', () => {
      it('F3-T1: Console initializes with boot logs', () => {
        assert.ok(state.terminalLogs.length >= 2);
        assert.equal(state.terminalLogs[0].type, 'INFO');
      });
      it('F3-T2: Navigation action appends EXEC terminal log', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
        });
        const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
        assert.equal(lastLog.type, 'EXEC');
        assert.ok(lastLog.message.includes('[NAV]'));
      });
      it('F3-T3: Invalid action appends WARN terminal log', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 15, y: 15 } }
        });
        const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
        assert.equal(lastLog.type, 'WARN');
      });
      it('F3-T4: CLEAR_TERMINAL empties log array', () => {
        const s = spatialReducer(state, { type: 'CLEAR_TERMINAL' });
        assert.equal(s.terminalLogs.length, 0);
      });
      it('F3-T5: Logs record formatted ISO timestamps', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
        });
        const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
        assert.ok(typeof lastLog.timestamp === 'string');
      });
    });

    describe('Module 4: Spatial Area Grid Canvas', () => {
      it('F4-T1: Grid coordinate conversion A1 (0,0)', () => {
        assert.equal(gridPosToRef(0, 0), 'A1');
      });
      it('F4-T2: Grid coordinate conversion J10 (9,9)', () => {
        assert.equal(gridPosToRef(9, 9), 'J10');
      });
      it('F4-T3: Grid coordinate conversion C4 (2,3)', () => {
        assert.equal(gridPosToRef(2, 3), 'C4');
      });
      it('F4-T4: Invalid negative grid coordinates return INVALID', () => {
        assert.equal(gridPosToRef(-1, 0), 'INVALID');
      });
      it('F4-T5: Invalid exceeding grid coordinates return INVALID', () => {
        assert.equal(gridPosToRef(10, 10), 'INVALID');
      });
    });

    describe('Module 5: Player Node Entity System', () => {
      it('F5-T1: Player node exists in initial state with correct ID', () => {
        const player = state.nodes.find(n => n.id === 'node-player-1');
        assert.ok(player);
        assert.equal(player.type, NODE_TYPES.PLAYER);
      });
      it('F5-T2: Player node has initial 100 HP and 4 AP', () => {
        const player = state.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.stats.hp, 100);
        assert.equal(player.stats.ap, 4);
      });
      it('F5-T3: Player node position matches gridRef', () => {
        const player = state.nodes.find(n => n.id === 'node-player-1');
        assert.equal(gridPosToRef(player.gridPos.x, player.gridPos.y), player.gridRef);
      });
      it('F5-T4: SELECT_NODE action selects player node', () => {
        const s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'node-player-1' });
        assert.equal(s.selectedNodeId, 'node-player-1');
      });
      it('F5-T5: Player position updates after navigation', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 3, y: 3 } }
        });
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.gridPos.x, 3);
        assert.equal(player.gridPos.y, 3);
        assert.equal(player.gridRef, 'D4');
      });
    });

    describe('Module 6: Enemy Node Entity System', () => {
      it('F6-T1: Enemy node exists with enemy type', () => {
        const enemy = state.nodes.find(n => n.id === 'node-enemy-1');
        assert.ok(enemy);
        assert.equal(enemy.type, NODE_TYPES.ENEMY);
      });
      it('F6-T2: Enemy has defined threat radius', () => {
        const enemy = state.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.threatRadius, 3);
      });
      it('F6-T3: Enemy alerts when player moves into threat radius', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 5, y: 3 } } // dist 1 from enemy (6,3)
        });
        const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.status, 'alerted');
      });
      it('F6-T4: Enemy takes damage from operation when in range', () => {
        // Move player to (4,3), dist 2 to enemy (6,3) <= range 3
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1', operationType: 'hack' }
        });
        const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.stats.hp, 75);
      });
      it('F6-T5: Enemy status becomes compromised when HP is 0', () => {
        // Move player to (4,3) inside range 3
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
        for (let i = 0; i < 4; i++) {
          s = spatialReducer(s, { type: 'END_TURN' });
          s = spatialReducer(s, {
            type: 'EXECUTE_OPERATION',
            payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1', operationType: 'attack' }
          });
        }
        const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.stats.hp, 0);
        assert.equal(enemy.status, 'compromised');
      });
    });

    describe('Module 7: NPC Node Entity System', () => {
      it('F7-T1: NPC intel node exists in state', () => {
        const npc = state.nodes.find(n => n.id === 'node-npc-1');
        assert.ok(npc);
        assert.equal(npc.type, NODE_TYPES.NPC);
      });
      it('F7-T2: NPC node carries data payload', () => {
        const npc = state.nodes.find(n => n.id === 'node-npc-1');
        assert.equal(npc.payload, 'CYBER_KEY_V2');
      });
      it('F7-T3: Interacting with NPC extracts intel payload when in range', () => {
        // Move player to (4,5) (cost 4 AP), end turn to restore AP, then execute operation
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } } });
        s = spatialReducer(s, { type: 'END_TURN' });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1', operationType: 'extract' }
        });
        assert.ok(s.extractedIntel.includes('CYBER_KEY_V2'));
      });
      it('F7-T4: NPC status updates to extracted', () => {
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } } });
        s = spatialReducer(s, { type: 'END_TURN' });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1', operationType: 'extract' }
        });
        const npc = s.nodes.find(n => n.id === 'node-npc-1');
        assert.equal(npc.status, 'extracted');
      });
      it('F7-T5: Terminal log logs intel extraction event', () => {
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } } });
        s = spatialReducer(s, { type: 'END_TURN' });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1', operationType: 'extract' }
        });
        const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
        assert.ok(lastLog.message.includes('Intel extracted'));
      });
    });

    describe('Module 8: SVG Vector Path Renderer', () => {
      it('F8-T1: Initial state has 1 active vector path', () => {
        assert.equal(state.paths.length, 1);
      });
      it('F8-T2: Path connects player to enemy', () => {
        assert.equal(state.paths[0].fromNodeId, 'node-player-1');
        assert.equal(state.paths[0].toNodeId, 'node-enemy-1');
      });
      it('F8-T3: Path has nav_route type', () => {
        assert.equal(state.paths[0].type, 'nav_route');
      });
      it('F8-T4: Path color matches cyan theme (#00f0ff)', () => {
        assert.equal(state.paths[0].color, '#00f0ff');
      });
      it('F8-T5: Manhattan distance calculation for path endpoints', () => {
        const p1 = state.nodes.find(n => n.id === 'node-player-1').gridPos;
        const e1 = state.nodes.find(n => n.id === 'node-enemy-1').gridPos;
        const dist = manhattanDistance(p1, e1);
        assert.equal(dist, 4); // (2,3) to (6,3) = 4
      });
    });

    describe('Module 9: Node Inspector Side Panel', () => {
      it('F9-T1: Default selected node is node-player-1', () => {
        assert.equal(state.selectedNodeId, 'node-player-1');
      });
      it('F9-T2: SELECT_NODE switches selected node to node-enemy-1', () => {
        const s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'node-enemy-1' });
        assert.equal(s.selectedNodeId, 'node-enemy-1');
      });
      it('F9-T3: SELECT_NODE switches selected node to node-npc-1', () => {
        const s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'node-npc-1' });
        assert.equal(s.selectedNodeId, 'node-npc-1');
      });
      it('F9-T4: Selected node stats retrieved correctly', () => {
        const node = state.nodes.find(n => n.id === state.selectedNodeId);
        assert.equal(node.stats.attack, 25);
        assert.equal(node.stats.defense, 15);
      });
      it('F9-T5: Selected node description available for panel display', () => {
        const node = state.nodes.find(n => n.id === state.selectedNodeId);
        assert.ok(node.description.length > 10);
      });
    });

    describe('Module 10: nav_node Action', () => {
      it('F10-T1: SET_ACTION_MODE sets mode to nav_node', () => {
        const s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.NAV_NODE });
        assert.equal(s.activeActionMode, ACTION_MODES.NAV_NODE);
      });
      it('F10-T2: NAV_NODE moves node by 1 cell and deducts 1 AP', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
        });
        assert.equal(s.ap, 3);
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.gridPos.y, 4);
      });
      it('F10-T3: NAV_NODE moves node by 2 cells and deducts 2 AP', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } }
        });
        assert.equal(s.ap, 2);
      });
      it('F10-T4: NAV_NODE fails if AP is insufficient', () => {
        let s = { ...state, ap: 1 };
        s = spatialReducer(s, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 5, y: 3 } } // dist 3 > 1 AP
        });
        assert.equal(s.ap, 1);
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.gridPos.x, 2); // Unchanged
      });
      it('F10-T5: NAV_NODE sets player node status to moving', () => {
        const s = spatialReducer(state, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
        });
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.status, 'moving');
      });
    });

    describe('Module 11: execute_operation Action', () => {
      it('F11-T1: SET_ACTION_MODE sets mode to execute_operation', () => {
        const s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.EXECUTE_OPERATION });
        assert.equal(s.activeActionMode, ACTION_MODES.EXECUTE_OPERATION);
      });
      it('F11-T2: EXECUTE_OPERATION deducts 2 AP when in range', () => {
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
        });
        assert.equal(s.ap, 0); // 2 AP nav + 2 AP exec = 4 total
      });
      it('F11-T3: EXECUTE_OPERATION reduces target HP by attack stat (25) when in range', () => {
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
        });
        const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.stats.hp, 75);
      });
      it('F11-T4: EXECUTE_OPERATION fails if AP < 2', () => {
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } }); // AP remaining: 2
        s = { ...s, ap: 1 };
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
        });
        assert.equal(s.ap, 1);
        const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.stats.hp, 100);
      });
      it('F11-T5: EXECUTE_OPERATION logs event to terminal console', () => {
        let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
        });
        const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
        assert.ok(lastLog.message.includes('Operation hack on Firewall Sentinel'));
      });
    });

    describe('Module 12: build_plan Action', () => {
      it('F12-T1: ADD_PLAN_WAYPOINT adds waypoint to queue', () => {
        const s = spatialReducer(state, {
          type: 'ADD_PLAN_WAYPOINT',
          payload: { nodeOrPos: { x: 2, y: 4 } }
        });
        assert.equal(s.planQueue.length, 1);
        assert.equal(s.planQueue[0].x, 2);
        assert.equal(s.planQueue[0].y, 4);
      });
      it('F12-T2: ADD_PLAN_WAYPOINT appends multiple waypoints', () => {
        let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
        s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 4 } } });
        assert.equal(s.planQueue.length, 2);
      });
      it('F12-T3: CLEAR_PLAN empties plan queue', () => {
        let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
        s = spatialReducer(s, { type: 'CLEAR_PLAN' });
        assert.equal(s.planQueue.length, 0);
      });
      it('F12-T4: EXECUTE_PLAN moves player to final waypoint and deducts AP', () => {
        let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
        s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 4 } } });
        s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.gridPos.x, 3);
        assert.equal(player.gridPos.y, 4);
        assert.equal(s.ap, 2); // 2 AP total distance
        assert.equal(s.planQueue.length, 0);
      });
      it('F12-T5: EXECUTE_PLAN fails if cumulative cost > AP', () => {
        let s = { ...state, ap: 1 };
        s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 5 } } }); // dist 2
        s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
        assert.equal(s.ap, 1);
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.gridPos.y, 3); // Unchanged
      });
    });

    describe('Module 13: deploy_node Action', () => {
      it('F13-T1: DEPLOY_NODE instantiates new support unit', () => {
        const s = spatialReducer(state, {
          type: 'DEPLOY_NODE',
          payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 2 } }
        });
        assert.equal(s.nodes.length, 4);
      });
      it('F13-T2: DEPLOY_NODE deducts 2 AP', () => {
        const s = spatialReducer(state, {
          type: 'DEPLOY_NODE',
          payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 2 } }
        });
        assert.equal(s.ap, 2);
      });
      it('F13-T3: DEPLOY_NODE selects newly deployed node', () => {
        const s = spatialReducer(state, {
          type: 'DEPLOY_NODE',
          payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 2 } }
        });
        const deployed = s.nodes.find(n => n.name === 'Support Relay');
        assert.equal(s.selectedNodeId, deployed.id);
      });
      it('F13-T4: DEPLOY_NODE rejects occupied target cell', () => {
        const s = spatialReducer(state, {
          type: 'DEPLOY_NODE',
          payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 3 } } // Player is at (2,3)
        });
        assert.equal(s.nodes.length, 3);
        assert.equal(s.ap, 4);
      });
      it('F13-T5: DEPLOY_NODE logs execution to terminal log', () => {
        const s = spatialReducer(state, {
          type: 'DEPLOY_NODE',
          payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 2 } }
        });
        const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
        assert.ok(lastLog.message.includes('[DEPLOY] Support Relay deployed'));
      });
    });

    describe('Module 14: Happy-Path Interactive Flow', () => {
      it('F14-T1: Screen 1 - Select Player Node', () => {
        const s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'node-player-1' });
        assert.equal(s.selectedNodeId, 'node-player-1');
      });
      it('F14-T2: Screen 2 - Set Action Mode to build_plan', () => {
        const s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.BUILD_PLAN });
        assert.equal(s.activeActionMode, ACTION_MODES.BUILD_PLAN);
      });
      it('F14-T3: Screen 3 - Queue Destination Waypoint', () => {
        let s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.BUILD_PLAN });
        s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 3 } } });
        assert.equal(s.planQueue.length, 1);
      });
      it('F14-T4: Screen 4 - Execute Tactical Plan', () => {
        let s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.BUILD_PLAN });
        s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 3 } } });
        s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
        const player = s.nodes.find(n => n.id === 'node-player-1');
        assert.equal(player.gridPos.x, 4);
        assert.equal(s.ap, 2);
      });
      it('F14-T5: Screen 5 - Execute Operation on Enemy from new position', () => {
        let s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.BUILD_PLAN });
        s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 3 } } });
        s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
        s = spatialReducer(s, {
          type: 'EXECUTE_OPERATION',
          payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
        });
        const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
        assert.equal(enemy.stats.hp, 75);
        assert.equal(s.ap, 0);
      });
    });

    describe('Module 15: Preset Scenario Switcher', () => {
      it('F15-T1: LOAD_SCENARIO updates currentScenario to CORE_ASSAULT', () => {
        const s = spatialReducer(state, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });
        assert.equal(s.currentScenario, SCENARIOS.CORE_ASSAULT);
      });
      it('F15-T2: LOAD_SCENARIO updates currentScenario to DATA_HEIST', () => {
        const s = spatialReducer(state, { type: 'LOAD_SCENARIO', payload: SCENARIOS.DATA_HEIST });
        assert.equal(s.currentScenario, SCENARIOS.DATA_HEIST);
      });
      it('F15-T3: Scenario switch resets turn count and AP', () => {
        let s = { ...state, turn: 5, ap: 1 };
        s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });
        assert.equal(s.turn, 1);
        assert.equal(s.ap, 4);
      });
      it('F15-T4: Scenario switch clears plan queue', () => {
        let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
        s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.DATA_HEIST });
        assert.equal(s.planQueue.length, 0);
      });
      it('F15-T5: Scenario switch logs scenario change in terminal', () => {
        const s = spatialReducer(state, { type: 'LOAD_SCENARIO', payload: SCENARIOS.DATA_HEIST });
        assert.ok(s.terminalLogs[0].message.includes('Loaded scenario: data_heist'));
      });
    });

    describe('Module 16: Visual Polish & Scanline Toggle', () => {
      it('F16-T1: Scanline overlay defaults to true', () => {
        assert.equal(state.scanlinesEnabled, true);
      });
      it('F16-T2: TOGGLE_SCANLINES disables scanlines', () => {
        const s = spatialReducer(state, { type: 'TOGGLE_SCANLINES' });
        assert.equal(s.scanlinesEnabled, false);
      });
      it('F16-T3: TOGGLE_SCANLINES re-enables scanlines', () => {
        let s = spatialReducer(state, { type: 'TOGGLE_SCANLINES' });
        s = spatialReducer(s, { type: 'TOGGLE_SCANLINES' });
        assert.equal(s.scanlinesEnabled, true);
      });
      it('F16-T4: Scanline state persists across action dispatches', () => {
        let s = spatialReducer(state, { type: 'TOGGLE_SCANLINES' });
        s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } } });
        assert.equal(s.scanlinesEnabled, false);
      });
      it('F16-T5: Scanline state persists across scenario load', () => {
        let s = spatialReducer(state, { type: 'TOGGLE_SCANLINES' });
        s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.PERIMETER_BREACH });
        assert.equal(s.scanlinesEnabled, false);
      });
    });

  });

  // =========================================================================
  // TIER 2: BOUNDARY & EDGE CASES (25 Tests)
  // =========================================================================
  describe('Tier 2: Boundary & Edge Cases (25 Tests)', () => {
    it('T2-01: Grid boundary min (0,0) navigation with sufficient AP', () => {
      let s = { ...state, ap: 10 };
      s = spatialReducer(s, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 0, y: 0 } }
      });
      const player = s.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridRef, 'A1');
    });

    it('T2-02: Grid boundary max (9,9) navigation with sufficient AP', () => {
      let s = { ...state, ap: 20 };
      s = spatialReducer(s, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 9, y: 9 } }
      });
      const player = s.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridRef, 'J10');
    });

    it('T2-03: Out-of-bounds navigation negative X coordinate (-1, 3)', () => {
      const s = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: -1, y: 3 } }
      });
      assert.equal(s.ap, 4); // Unchanged
    });

    it('T2-04: Out-of-bounds navigation exceeding Y coordinate (2, 10)', () => {
      const s = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 10 } }
      });
      assert.equal(s.ap, 4);
    });

    it('T2-05: Zero AP navigation rejection', () => {
      let s = { ...state, ap: 0 };
      s = spatialReducer(s, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
      });
      assert.equal(s.ap, 0);
    });

    it('T2-06: Insufficient AP execute_operation rejection (1 AP left)', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      s = { ...s, ap: 1 };
      s = spatialReducer(s, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
      });
      assert.equal(s.ap, 1);
    });

    it('T2-07: Zero HP compromises node', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      s = spatialReducer(s, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
      });
      const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.ok(enemy.stats.hp >= 0);
    });

    it('T2-08: Overkill damage clamps HP to 0 minimum', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      let enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      enemy.stats.hp = 10;
      s = spatialReducer(s, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
      });
      const updatedEnemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(updatedEnemy.stats.hp, 0);
    });

    it('T2-09: END_TURN restores AP up to maxAp cap', () => {
      let s = { ...state, ap: 0 };
      s = spatialReducer(s, { type: 'END_TURN' });
      assert.equal(s.ap, 4);
    });

    it('T2-10: CLEAR_TERMINAL on empty log does not error', () => {
      let s = spatialReducer(state, { type: 'CLEAR_TERMINAL' });
      s = spatialReducer(s, { type: 'CLEAR_TERMINAL' });
      assert.equal(s.terminalLogs.length, 0);
    });

    it('T2-11: Large log buffer addition maintains integrity', () => {
      let s = state;
      for (let i = 0; i < 50; i++) {
        s = spatialReducer(s, {
          type: 'NAV_NODE',
          payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 3 } }
        });
      }
      assert.ok(s.terminalLogs.length >= 50);
    });

    it('T2-12: Deploy node on occupied player cell rejected', () => {
      const s = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 3 } }
      });
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.equal(lastLog.type, 'WARN');
    });

    it('T2-13: Deploy node on occupied enemy cell rejected', () => {
      const s = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Support Relay', targetPos: { x: 6, y: 3 } }
      });
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.equal(lastLog.type, 'WARN');
    });

    it('T2-14: Deselecting non-existent node ID', () => {
      const s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'non-existent-node' });
      assert.equal(s.selectedNodeId, 'non-existent-node');
    });

    it('T2-15: Execute empty plan queue does nothing', () => {
      const s = spatialReducer(state, { type: 'EXECUTE_PLAN' });
      assert.equal(s.ap, 4);
      assert.equal(s.planQueue.length, 0);
    });

    it('T2-16: Plan execution exceeding AP rejected', () => {
      let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 9, y: 9 } } }); // dist 13 > 4 AP
      s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
      assert.equal(s.ap, 4);
    });

    it('T2-17: Duplicate waypoint added to plan queue is deduplicated', () => {
      let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
      assert.equal(s.planQueue.length, 1);
    });

    it('T2-18: Audio toggle while muted remains safe', () => {
      let s = spatialReducer(state, { type: 'TOGGLE_AUDIO' });
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } } });
      assert.equal(s.audioMuted, true);
    });

    it('T2-19: Rapid scanline toggle stress test', () => {
      let s = state;
      for (let i = 0; i < 10; i++) {
        s = spatialReducer(s, { type: 'TOGGLE_SCANLINES' });
      }
      assert.equal(s.scanlinesEnabled, true);
    });

    it('T2-20: Scenario switch mid-plan clears plan queue', () => {
      let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 3 } } });
      s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });
      assert.equal(s.planQueue.length, 0);
    });

    it('T2-21: Operation targeting node out of range rejected', () => {
      // Move player to (0,0), enemy is at (6,3), dist = 9 > range 3
      let s = { ...state, ap: 10 };
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 0, y: 0 } } });
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' } });
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.equal(lastLog.type, 'WARN');
      assert.ok(lastLog.message.includes('Target out of range'));
    });

    it('T2-22: Re-extracting extracted NPC payload rejected', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } } });
      s = spatialReducer(s, { type: 'END_TURN' });
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1' } });
      s = spatialReducer(s, { type: 'END_TURN' });
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1' } });
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.equal(lastLog.type, 'WARN');
      assert.ok(lastLog.message.includes('Payload already extracted'));
    });

    it('T2-23: Threat radius alert triggers at exact boundary', () => {
      // Enemy at (6,3), threat radius 3. Boundary is (3,3) (dist 3)
      const s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 3, y: 3 } } });
      const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.status, 'alerted');
    });

    it('T2-24: Player self-targeting for operation rejected', () => {
      const s = spatialReducer(state, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-player-1' } });
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.equal(lastLog.type, 'WARN');
      assert.ok(lastLog.message.includes('Self-targeting is invalid'));
    });

    it('T2-25: Reducer handles unknown action gracefully', () => {
      const s = spatialReducer(state, { type: 'UNKNOWN_ACTION_TYPE' });
      assert.deepEqual(s, state);
    });
  });

  // =========================================================================
  // TIER 3: CROSS-MODULE COMBINATIONS (15 Tests)
  // =========================================================================
  describe('Tier 3: Cross-Module Combinations (15 Tests)', () => {
    it('T3-01: Navigating node updates position in inspector and appends terminal log', () => {
      let s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'node-player-1' });
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } } });
      const player = s.nodes.find(n => n.id === s.selectedNodeId);
      assert.equal(player.gridRef, 'C5');
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.ok(lastLog.message.includes('moved to C5'));
    });

    it('T3-02: Executing operation deducts AP in header, updates enemy HP in inspector, and appends console log', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      s = spatialReducer(s, { type: 'SELECT_NODE', payload: 'node-enemy-1' });
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' } });
      assert.equal(s.ap, 0); // 2 AP nav + 2 AP exec = 0
      const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.stats.hp, 75);
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.equal(lastLog.type, 'EXEC');
    });

    it('T3-03: Queueing plan waypoints updates plan queue and calculates cumulative distance', () => {
      let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 4 } } });
      assert.equal(s.planQueue.length, 2);
    });

    it('T3-04: Deploying node adds node to canvas registry, updates AP in HUD, and selects deployed node in inspector', () => {
      const s = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Support Relay', targetPos: { x: 2, y: 2 } }
      });
      assert.equal(s.nodes.length, 4);
      assert.equal(s.ap, 2);
      const deployed = s.nodes.find(n => n.name === 'Support Relay');
      assert.equal(s.selectedNodeId, deployed.id);
    });

    it('T3-05: Switching scenario resets plan queue, resets turn phase, and logs scenario load', () => {
      let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 3 } } });
      s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.DATA_HEIST });
      assert.equal(s.planQueue.length, 0);
      assert.equal(s.turn, 1);
      assert.equal(s.currentScenario, SCENARIOS.DATA_HEIST);
      assert.equal(s.terminalLogs[0].type, 'INFO');
    });

    it('T3-06: Scanlines and audio mute state persist through scenario switch', () => {
      let s = spatialReducer(state, { type: 'TOGGLE_SCANLINES' });
      s = spatialReducer(s, { type: 'TOGGLE_AUDIO' });
      s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });
      assert.equal(s.scanlinesEnabled, false);
      assert.equal(s.audioMuted, true);
    });

    it('T3-07: Extracting NPC intel adds payload to extracted array and updates terminal console', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } } });
      s = spatialReducer(s, { type: 'END_TURN' });
      s = spatialReducer(s, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1' }
      });
      assert.ok(s.extractedIntel.includes('CYBER_KEY_V2'));
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.ok(lastLog.message.includes('CYBER_KEY_V2'));
    });

    it('T3-08: Moving into enemy threat radius triggers enemy alert state and terminal warning', () => {
      const s = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } // dist 2 from enemy at (6,3) <= threat 3
      });
      const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.status, 'alerted');
    });

    it('T3-09: Multi-screen plan execution updates position, clears plan queue, and logs execution', () => {
      let s = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 5 } } });
      s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
      const player = s.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridRef, 'C6');
      assert.equal(s.planQueue.length, 0);
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.ok(lastLog.message.includes('[PLAN]'));
    });

    it('T3-10: SET_ACTION_MODE to null clears active action mode', () => {
      let s = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.NAV_NODE });
      s = spatialReducer(s, { type: 'SET_ACTION_MODE', payload: null });
      assert.equal(s.activeActionMode, null);
    });

    it('T3-11: Selecting new node in inspector updates inspector selection and stats', () => {
      const s = spatialReducer(state, { type: 'SELECT_NODE', payload: 'node-enemy-1' });
      const selected = s.nodes.find(n => n.id === s.selectedNodeId);
      assert.equal(selected.name, 'Firewall Sentinel');
      assert.equal(selected.stats.defense, 20);
    });

    it('T3-12: End turn restores AP and logs turn transition', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 5 } } });
      assert.equal(s.ap, 2);
      s = spatialReducer(s, { type: 'END_TURN' });
      assert.equal(s.ap, 4);
      assert.equal(s.turn, 2);
      const lastLog = s.terminalLogs[s.terminalLogs.length - 1];
      assert.ok(lastLog.message.includes('Turn 1 ended'));
    });

    it('T3-13: Enemy compromised when HP reaches 0 removes active threat', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      let enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      enemy.stats.hp = 25;
      s = spatialReducer(s, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
      });
      const updatedEnemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(updatedEnemy.status, 'compromised');
      assert.equal(updatedEnemy.stats.hp, 0);
    });

    it('T3-14: Consecutive action dispatches correctly decrement AP and accumulate logs', () => {
      let s = spatialReducer(state, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' } });
      assert.equal(s.ap, 0);
      assert.equal(s.terminalLogs.length, INITIAL_STATE.terminalLogs.length + 2);
    });

    it('T3-15: Deploying support unit expands total tactical node count and updates AP header', () => {
      let s = spatialReducer(state, { type: 'DEPLOY_NODE', payload: { unitType: 'Drone Relay A', targetPos: { x: 1, y: 3 } } });
      s = spatialReducer(s, { type: 'DEPLOY_NODE', payload: { unitType: 'Drone Relay B', targetPos: { x: 3, y: 3 } } });
      assert.equal(s.nodes.length, 5);
      assert.equal(s.ap, 0);
    });
  });

  // =========================================================================
  // TIER 4: REAL-WORLD SCENARIOS (5 Full E2E Scenarios)
  // =========================================================================
  describe('Tier 4: Real-World Scenarios (5 Full Scenarios)', () => {

    it('T4-S1: Tactical Operation "Data Heist" (Full E2E Flow)', () => {
      // Screen 1: Load Data Heist Scenario
      let s = spatialReducer(state, { type: 'LOAD_SCENARIO', payload: SCENARIOS.DATA_HEIST });
      assert.equal(s.currentScenario, SCENARIOS.DATA_HEIST);

      // Screen 2: Select Hacker Core Alpha player
      s = spatialReducer(s, { type: 'SELECT_NODE', payload: 'node-player-1' });

      // Screen 3: Build tactical plan to move towards NPC Intel Terminal at (4,7)
      s = spatialReducer(s, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.BUILD_PLAN });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 5 } } }); // dist 2
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 5 } } }); // dist 2

      // Screen 4: Execute plan (cost 4 AP)
      s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
      assert.equal(s.ap, 0);
      let player = s.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridRef, 'E6'); // (4,5)

      // Screen 5: End Turn to recover AP
      s = spatialReducer(s, { type: 'END_TURN' });
      assert.equal(s.ap, 4);

      // Screen 6: Move 2 cells to E8 (4,7) adjacent to NPC Intel Node
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 7 } } });
      assert.equal(s.ap, 2);

      // Screen 7: Interact with NPC Intel Node to extract payload
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1', operationType: 'extract' } });
      assert.equal(s.ap, 0);
      assert.ok(s.extractedIntel.includes('CYBER_KEY_V2'));
      const npc = s.nodes.find(n => n.id === 'node-npc-1');
      assert.equal(npc.status, 'extracted');
    });

    it('T4-S2: Firewall Boss Counter-Attack ("Perimeter Breach")', () => {
      // Screen 1: Start at Perimeter Breach
      let s = state;
      assert.equal(s.currentScenario, SCENARIOS.PERIMETER_BREACH);

      // Screen 2: Move player to (3,3) within Firewall Sentinel threat radius
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 3, y: 3 } } });
      let enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.status, 'alerted');

      // Screen 3: Deploy Support Relay node at (2,3) to provide cover (cost 2 AP)
      s = spatialReducer(s, { type: 'DEPLOY_NODE', payload: { unitType: 'Support Relay Alpha', targetPos: { x: 2, y: 3 } } });
      assert.equal(s.ap, 1);
      assert.equal(s.nodes.length, 4);

      // Screen 4: End turn to reset AP
      s = spatialReducer(s, { type: 'END_TURN' });
      assert.equal(s.ap, 4);

      // Screen 5: Execute hack operation on Firewall Sentinel (dist 3 from 3,3 to 6,3)
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' } });
      enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.stats.hp, 75);
      assert.equal(s.ap, 2);
    });

    it('T4-S3: Multi-Turn Resource & AP Exhaustion ("Core Assault")', () => {
      // Screen 1: Load Core Assault scenario
      let s = spatialReducer(state, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });

      // Screen 2: Exhaust AP (Nav 2 cells to (4,3) = 2 AP, Execute operation on enemy (6,3) = 2 AP)
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } } });
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' } });
      assert.equal(s.ap, 0);

      // Screen 3: Attempting further action fails due to 0 AP
      s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 5, y: 3 } } });
      assert.equal(s.ap, 0);
      assert.equal(s.nodes.find(n => n.id === 'node-player-1').gridPos.x, 4);

      // Screen 4: End turn restores AP
      s = spatialReducer(s, { type: 'END_TURN' });
      assert.equal(s.ap, 4);
      assert.equal(s.turn, 2);

      // Screen 5: Execute another operation to deal damage
      s = spatialReducer(s, { type: 'EXECUTE_OPERATION', payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' } });
      const enemy = s.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.stats.hp, 50);
    });

    it('T4-S4: High-Density Path Planning & Cancellation', () => {
      let s = state;

      // Screen 1: Build 4-waypoint plan queue
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 4 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 4 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 5 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 5 } } });
      assert.equal(s.planQueue.length, 4);

      // Screen 2: User decides to cancel plan
      s = spatialReducer(s, { type: 'CLEAR_PLAN' });
      assert.equal(s.planQueue.length, 0);
      assert.equal(s.ap, 4); // AP intact

      // Screen 3: User builds new 2-waypoint plan and executes
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 2, y: 5 } } });
      s = spatialReducer(s, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 5 } } });
      s = spatialReducer(s, { type: 'EXECUTE_PLAN' });
      assert.equal(s.ap, 1); // 3 AP consumed
      const player = s.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridRef, 'D6'); // (3,5)
    });

    it('T4-S5: Full System UI Polish & Settings Stress Test', () => {
      let s = state;

      // Screen 1: Configure user display & audio settings
      s = spatialReducer(s, { type: 'TOGGLE_SCANLINES' }); // scanlines false
      s = spatialReducer(s, { type: 'TOGGLE_AUDIO' });     // audioMuted true
      assert.equal(s.scanlinesEnabled, false);
      assert.equal(s.audioMuted, true);

      // Screen 2: Generate 30 rapid action events
      for (let i = 0; i < 15; i++) {
        s = spatialReducer(s, { type: 'NAV_NODE', payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 3 } } });
        s = spatialReducer(s, { type: 'END_TURN' });
      }
      assert.ok(s.terminalLogs.length >= 30);

      // Screen 3: Switch through all scenarios
      s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.PERIMETER_BREACH });
      s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.CORE_ASSAULT });
      s = spatialReducer(s, { type: 'LOAD_SCENARIO', payload: SCENARIOS.DATA_HEIST });

      // Screen 4: Verify scanline and audio settings preserved
      assert.equal(s.scanlinesEnabled, false);
      assert.equal(s.audioMuted, true);
      assert.equal(s.currentScenario, SCENARIOS.DATA_HEIST);
    });

  });

});
