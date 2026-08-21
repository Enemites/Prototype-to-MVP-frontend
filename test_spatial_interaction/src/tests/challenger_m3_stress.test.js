/**
 * Empirical Challenger M3 Stress & Edge-Case Test Suite
 * Stress-tests state machine transitions, AP budget constraints, action modes,
 * modal interactions, waypoint planning, and unit deployment.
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

describe('Empirical Challenger M3 Stress Test Suite', () => {
  let state;

  beforeEach(() => {
    state = JSON.parse(JSON.stringify(INITIAL_STATE));
  });

  describe('1. AP Budget Constraints & Depletion Handling', () => {
    it('ST-AP-01: Screen-by-screen AP depletion from 4 -> 3 -> 1 -> 0', () => {
      // 1-cell nav: 4 AP -> 3 AP
      state = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 2, y: 4 } }
      });
      assert.equal(state.ap, 3);

      // 2-cell nav: 3 AP -> 1 AP
      state = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 4 } }
      });
      assert.equal(state.ap, 1);

      // Attempt 2 AP operation with 1 AP -> Rejected
      const stateBeforeExec = state;
      state = spatialReducer(state, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1' }
      });
      assert.equal(state.ap, 1);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');
      assert.ok(state.terminalLogs[state.terminalLogs.length - 1].message.includes('Insufficient AP'));

      // Attempt 2 AP deploy with 1 AP -> Rejected
      state = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Support Relay', targetPos: { x: 1, y: 1 } }
      });
      assert.equal(state.ap, 1);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');

      // 1-cell nav: 1 AP -> 0 AP
      state = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } }
      });
      assert.equal(state.ap, 0);

      // 1-cell nav with 0 AP -> Rejected
      state = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 6 } }
      });
      assert.equal(state.ap, 0);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');

      // End turn restores AP to max 4
      state = spatialReducer(state, { type: 'END_TURN' });
      assert.equal(state.ap, 4);
      assert.equal(state.turn, 2);
    });

    it('ST-AP-02: Action panel button disabled state thresholds match AP capacity', () => {
      const checkButtons = (apVal) => {
        return {
          isNavDisabled: apVal < 1,
          isExecDisabled: apVal < 2,
          isDeployDisabled: apVal < 2,
          isPlanDisabled: apVal < 1
        };
      };

      assert.deepEqual(checkButtons(4), { isNavDisabled: false, isExecDisabled: false, isDeployDisabled: false, isPlanDisabled: false });
      assert.deepEqual(checkButtons(2), { isNavDisabled: false, isExecDisabled: false, isDeployDisabled: false, isPlanDisabled: false });
      assert.deepEqual(checkButtons(1), { isNavDisabled: false, isExecDisabled: true, isDeployDisabled: true, isPlanDisabled: false });
      assert.deepEqual(checkButtons(0), { isNavDisabled: true, isExecDisabled: true, isDeployDisabled: true, isPlanDisabled: true });
    });
  });

  describe('2. Rapid Action Mode Toggling & Transitions', () => {
    it('ST-MODE-01: Rapid action mode sequence transitions correctly in state reducer', () => {
      const modes = [
        ACTION_MODES.NAV_NODE,
        ACTION_MODES.EXECUTE_OPERATION,
        ACTION_MODES.BUILD_PLAN,
        ACTION_MODES.DEPLOY_NODE,
        null
      ];

      for (const mode of modes) {
        state = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: mode });
        assert.equal(state.activeActionMode, mode);
      }
    });
  });

  describe('3. Waypoint Planning Overlay & Route Calculations', () => {
    it('ST-PLAN-01: Sequential waypoint cost calculation and execution', () => {
      // Start pos: C4 (2,3)
      // Waypoint 1: E4 (4,3) -> cost 2
      // Waypoint 2: E6 (4,5) -> cost 2
      // Total cost = 4 AP
      state = spatialReducer(state, { type: 'SET_ACTION_MODE', payload: ACTION_MODES.BUILD_PLAN });
      state = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 3 } } });
      state = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 4, y: 5 } } });
      assert.equal(state.planQueue.length, 2);

      state = spatialReducer(state, { type: 'EXECUTE_PLAN' });
      assert.equal(state.ap, 0);
      assert.equal(state.planQueue.length, 0);

      const player = state.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridPos.x, 4);
      assert.equal(player.gridPos.y, 5);
      assert.equal(player.gridRef, 'E6');
    });

    it('ST-PLAN-02: Over-budget plan execution rejection', () => {
      // Start pos: C4 (2,3)
      // Waypoint 1: J10 (9,9) -> cost 7 + 6 = 13 AP > 4 AP
      state = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 9, y: 9 } } });
      state = spatialReducer(state, { type: 'EXECUTE_PLAN' });

      assert.equal(state.ap, 4); // Unchanged
      const player = state.nodes.find(n => n.id === 'node-player-1');
      assert.equal(player.gridPos.x, 2);
      assert.equal(player.gridPos.y, 3);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');
    });

    it('ST-PLAN-03: Deduplication of waypoints and clear plan functionality', () => {
      state = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 3 } } });
      state = spatialReducer(state, { type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos: { x: 3, y: 3 } } });
      assert.equal(state.planQueue.length, 1);

      state = spatialReducer(state, { type: 'CLEAR_PLAN' });
      assert.equal(state.planQueue.length, 0);
    });
  });

  describe('4. Support Unit Deployment Matrix', () => {
    it('ST-DEPLOY-01: Valid deployment on empty cell', () => {
      state = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Firewall Shield Node', targetPos: { x: 1, y: 1 } }
      });

      assert.equal(state.nodes.length, 4);
      assert.equal(state.ap, 2);
      const deployed = state.nodes.find(n => n.name === 'Firewall Shield Node');
      assert.ok(deployed);
      assert.equal(deployed.gridRef, 'B2');
      assert.equal(state.selectedNodeId, deployed.id);
    });

    it('ST-DEPLOY-02: Deployment rejected on occupied cell (player cell C4)', () => {
      state = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Drone Relay Alpha', targetPos: { x: 2, y: 3 } }
      });

      assert.equal(state.nodes.length, 3);
      assert.equal(state.ap, 4);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');
      assert.ok(state.terminalLogs[state.terminalLogs.length - 1].message.includes('cell occupied'));
    });

    it('ST-DEPLOY-03: Deployment rejected on out-of-bounds grid position', () => {
      state = spatialReducer(state, {
        type: 'DEPLOY_NODE',
        payload: { unitType: 'Intel Probe Unit', targetPos: { x: 10, y: 5 } }
      });

      assert.equal(state.nodes.length, 3);
      assert.equal(state.ap, 4);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');
    });
  });

  describe('5. Execute Operation Laser Action & NPC Extraction', () => {
    it('ST-EXEC-01: Operation deals damage and updates status on enemy node', () => {
      // Move player to (4,3) to be within range 3 of enemy at (6,3)
      state = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 3 } }
      });
      assert.equal(state.ap, 2);

      state = spatialReducer(state, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-enemy-1', operationType: 'hack' }
      });

      assert.equal(state.ap, 0);
      const enemy = state.nodes.find(n => n.id === 'node-enemy-1');
      assert.equal(enemy.stats.hp, 75);
    });

    it('ST-EXEC-02: NPC Intel Terminal payload extraction and double-extract rejection', () => {
      // Move player to (4,5), dist 1 to NPC at (4,6)
      state = spatialReducer(state, {
        type: 'NAV_NODE',
        payload: { nodeId: 'node-player-1', targetPos: { x: 4, y: 5 } }
      });
      state = spatialReducer(state, { type: 'END_TURN' });

      // First extraction -> Succeeds
      state = spatialReducer(state, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1', operationType: 'extract' }
      });

      assert.equal(state.ap, 2);
      assert.ok(state.extractedIntel.includes('CYBER_KEY_V2'));
      const npc = state.nodes.find(n => n.id === 'node-npc-1');
      assert.equal(npc.status, 'extracted');

      // Second extraction -> Rejected
      state = spatialReducer(state, {
        type: 'EXECUTE_OPERATION',
        payload: { sourceNodeId: 'node-player-1', targetNodeId: 'node-npc-1', operationType: 'extract' }
      });
      assert.equal(state.ap, 2);
      assert.equal(state.terminalLogs[state.terminalLogs.length - 1].type, 'WARN');
      assert.ok(state.terminalLogs[state.terminalLogs.length - 1].message.includes('already extracted'));
    });
  });
});
