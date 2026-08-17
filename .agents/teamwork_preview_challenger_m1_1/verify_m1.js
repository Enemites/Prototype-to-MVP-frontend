import soundEngine, {
  toggleMute,
  isMuted,
  playHoverTick,
  playClick,
  playTargetLock,
  playEnergyHum,
  playSuccessChord,
  playError
} from '../../test_spatial_interaction/src/audio/soundEngine.js';

import {
  INITIAL_SCENARIO,
  INITIAL_LOGS,
  MOCK_NODES,
  MOCK_PATHS
} from '../../test_spatial_interaction/src/mock/spatialData.js';

import {
  NODE_TYPES,
  LOG_LEVELS,
  ACTION_MODES,
  GRID_SIZE,
  posToGridRef,
  gridRefToPos
} from '../../test_spatial_interaction/src/types/spatial.js';

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('=== EMPIRICAL CHALLENGER M1 VERIFICATION SCRIPT ===');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passCount++;
  } else {
    console.error(`[FAIL] ${message}`);
    failCount++;
  }
}

// 1. Test SoundEngine Exports & Methods
console.log('\n--- 1. Testing SoundEngine Exports & Functions ---');
assert(typeof soundEngine.playHoverTick === 'function', 'soundEngine default export has playHoverTick');
assert(typeof soundEngine.playClick === 'function', 'soundEngine default export has playClick');
assert(typeof soundEngine.playTargetLock === 'function', 'soundEngine default export has playTargetLock');
assert(typeof soundEngine.playEnergyHum === 'function', 'soundEngine default export has playEnergyHum');
assert(typeof soundEngine.playSuccessChord === 'function', 'soundEngine default export has playSuccessChord');
assert(typeof soundEngine.playError === 'function', 'soundEngine default export has playError');
assert(typeof soundEngine.toggleMute === 'function', 'soundEngine default export has toggleMute');
assert(typeof soundEngine.isMuted === 'function', 'soundEngine default export has isMuted');

assert(typeof playHoverTick === 'function', 'named export playHoverTick is function');
assert(typeof playClick === 'function', 'named export playClick is function');
assert(typeof playTargetLock === 'function', 'named export playTargetLock is function');
assert(typeof playEnergyHum === 'function', 'named export playEnergyHum is function');
assert(typeof playSuccessChord === 'function', 'named export playSuccessChord is function');
assert(typeof playError === 'function', 'named export playError is function');
assert(typeof toggleMute === 'function', 'named export toggleMute is function');
assert(typeof isMuted === 'function', 'named export isMuted is function');

// Safe invocation in Node (mocking window/audioCtx gracefully handled)
try {
  assert(isMuted() === false, 'Initial audio state is unmuted');
  const mutedVal = toggleMute();
  assert(mutedVal === true, 'toggleMute returns true when muted');
  assert(isMuted() === true, 'isMuted returns true');
  toggleMute(); // reset to false
  assert(isMuted() === false, 'isMuted resets to false');

  playHoverTick();
  playClick();
  playTargetLock();
  playEnergyHum();
  playSuccessChord();
  playError();
  console.log('[PASS] All soundEngine audio trigger methods executed without throwing error in Node environment.');
  passCount++;
} catch (err) {
  console.error(`[FAIL] soundEngine invocation error: ${err.message}`);
  failCount++;
}

// 2. Test Spatial Types & Helper functions
console.log('\n--- 2. Testing Spatial Types & Conversions ---');
assert(GRID_SIZE === 10, 'GRID_SIZE is 10');
assert(NODE_TYPES.PLAYER === 'player', 'NODE_TYPES.PLAYER is player');
assert(NODE_TYPES.ENEMY === 'enemy', 'NODE_TYPES.ENEMY is enemy');
assert(NODE_TYPES.NPC === 'npc', 'NODE_TYPES.NPC is npc');
assert(ACTION_MODES.NAV_NODE === 'nav_node', 'ACTION_MODES.NAV_NODE is nav_node');
assert(LOG_LEVELS.INFO === 'INFO', 'LOG_LEVELS.INFO is INFO');

assert(posToGridRef(0, 0) === 'A1', 'posToGridRef(0,0) -> A1');
assert(posToGridRef(2, 3) === 'C4', 'posToGridRef(2,3) -> C4');
assert(posToGridRef(9, 9) === 'J10', 'posToGridRef(9,9) -> J10');

assert(gridRefToPos('A1').x === 0 && gridRefToPos('A1').y === 0, 'gridRefToPos("A1") -> {x:0, y:0}');
assert(gridRefToPos('C4').x === 2 && gridRefToPos('C4').y === 3, 'gridRefToPos("C4") -> {x:2, y:3}');
assert(gridRefToPos('J10').x === 9 && gridRefToPos('J10').y === 9, 'gridRefToPos("J10") -> {x:9, y:9}');

// 3. Test Mock Data Arrays & Structures
console.log('\n--- 3. Testing Mock Data Structures ---');
assert(typeof INITIAL_SCENARIO.title === 'string', 'INITIAL_SCENARIO has title string');
assert(INITIAL_SCENARIO.ap === 4 && INITIAL_SCENARIO.maxAp === 4, 'INITIAL_SCENARIO AP capacity is 4/4');
assert(Array.isArray(INITIAL_LOGS) && INITIAL_LOGS.length >= 5, 'INITIAL_LOGS contains >= 5 log entries');
assert(Array.isArray(MOCK_NODES) && MOCK_NODES.length >= 4, 'MOCK_NODES contains >= 4 nodes');
assert(Array.isArray(MOCK_PATHS) && MOCK_PATHS.length >= 2, 'MOCK_PATHS contains >= 2 paths');

// Check MOCK_NODES content for player, enemy, npc
const playerNode = MOCK_NODES.find(n => n.type === 'player');
const enemyNodes = MOCK_NODES.filter(n => n.type === 'enemy');
const npcNode = MOCK_NODES.find(n => n.type === 'npc');

assert(playerNode !== undefined, 'Player node exists in MOCK_NODES');
assert(enemyNodes.length >= 2, 'At least 2 enemy nodes exist in MOCK_NODES');
assert(npcNode !== undefined, 'NPC node exists in MOCK_NODES');

// 4. Test Asset Imports and Config Files
console.log('\n--- 4. Testing Project Configuration & Assets ---');
const targetProjectDir = 'C:\\Users\\user\\enemites prototype\\Prototype-to-MVP-frontend\\test_spatial_interaction';
assert(fs.existsSync(path.join(targetProjectDir, 'index.html')), 'index.html exists');
assert(fs.existsSync(path.join(targetProjectDir, 'src/index.css')), 'src/index.css exists');
assert(fs.existsSync(path.join(targetProjectDir, 'src/App.jsx')), 'src/App.jsx exists');
assert(fs.existsSync(path.join(targetProjectDir, 'src/components/HUD/HeaderHUD.jsx')), 'HeaderHUD.jsx exists');
assert(fs.existsSync(path.join(targetProjectDir, 'src/components/HUD/TerminalLog.jsx')), 'TerminalLog.jsx exists');
assert(fs.existsSync(path.join(targetProjectDir, 'tailwind.config.js')), 'tailwind.config.js exists');
assert(fs.existsSync(path.join(targetProjectDir, 'postcss.config.js')), 'postcss.config.js exists');
assert(fs.existsSync(path.join(targetProjectDir, 'vite.config.js')), 'vite.config.js exists');

const cssContent = fs.readFileSync(path.join(targetProjectDir, 'src/index.css'), 'utf-8');
assert(cssContent.includes('@tailwind base;'), 'index.css imports tailwind base');
assert(cssContent.includes('.crt-overlay'), 'index.css defines CRT overlay scanlines');
assert(cssContent.includes('.cyber-corner-tl'), 'index.css defines cyber corner brackets');

const distHtml = fs.readFileSync(path.join(targetProjectDir, 'dist/index.html'), 'utf-8');
assert(distHtml.includes('<div id="root"></div>'), 'dist/index.html contains root div');

console.log(`\n=== SUMMARY: ${passCount} PASSED, ${failCount} FAILED ===`);
process.exit(failCount > 0 ? 1 : 0);
