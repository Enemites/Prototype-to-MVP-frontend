/**
 * Empirical Verification Harness for M1 (Challenger 2)
 * Tests:
 * 1. soundEngine mute toggle and state isolation
 * 2. CRT toggle state logic simulation
 * 3. Terminal log array operations (append, filter, clear, immutability, edge cases)
 * 4. Export verification of types/spatial.js vs spatial.test.js requirements
 */

import assert from 'node:assert/strict';
import soundEngine from '../../test_spatial_interaction/src/audio/soundEngine.js';
import * as spatialTypes from '../../test_spatial_interaction/src/types/spatial.js';
import { INITIAL_LOGS } from '../../test_spatial_interaction/src/mock/spatialData.js';

console.log('=====================================================');
console.log('  STARTING EMPIRICAL CHALLENGER VERIFICATION HARNESS');
console.log('=====================================================\n');

let passCount = 0;
let failCount = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passCount++;
  } catch (err) {
    console.error(`[FAIL] ${name}`);
    console.error(`       Error: ${err.message}`);
    failCount++;
  }
}

// -----------------------------------------------------------------
// Section 1: Types & Module Export Verification
// -----------------------------------------------------------------
test('1.1: spatial.js exports check', () => {
  assert.equal(typeof spatialTypes.NODE_TYPES, 'object');
  assert.equal(typeof spatialTypes.LOG_LEVELS, 'object');
  assert.equal(typeof spatialTypes.ACTION_MODES, 'object');
  assert.equal(typeof spatialTypes.GRID_SIZE, 'number');
  assert.equal(typeof spatialTypes.posToGridRef, 'function');
  assert.equal(typeof spatialTypes.gridRefToPos, 'function');
});

test('1.2: Check for missing test suite exports in spatial.js', () => {
  const missingExports = ['INITIAL_STATE', 'SCENARIOS', 'spatialReducer', 'gridPosToRef', 'manhattanDistance'];
  const missing = missingExports.filter(exp => !(exp in spatialTypes));
  console.log(`       Missing exports required by spatial.test.js: ${missing.join(', ')}`);
  assert.equal(missing.length, 5, 'All 5 reducer/state exports are missing from types/spatial.js');
});

// -----------------------------------------------------------------
// Section 2: Sound Synthesizer Mute State Toggle Logic
// -----------------------------------------------------------------
test('2.1: SoundEngine initial mute state is false', () => {
  assert.equal(soundEngine.isMuted(), false);
});

test('2.2: SoundEngine toggleMute flips state to true, then back to false', () => {
  const res1 = soundEngine.toggleMute();
  assert.equal(res1, true, 'First toggle should mute');
  assert.equal(soundEngine.isMuted(), true);

  const res2 = soundEngine.toggleMute();
  assert.equal(res2, false, 'Second toggle should unmute');
  assert.equal(soundEngine.isMuted(), false);
});

test('2.3: SoundEngine methods execute without throwing error when unmuted (non-browser audioCtx fallback)', () => {
  soundEngine.playHoverTick();
  soundEngine.playClick();
  soundEngine.playTargetLock();
  soundEngine.playEnergyHum();
  soundEngine.playSuccessChord();
  soundEngine.playError();
});

test('2.4: SoundEngine methods execute gracefully when muted', () => {
  soundEngine.toggleMute(); // Muted = true
  assert.equal(soundEngine.isMuted(), true);
  soundEngine.playHoverTick();
  soundEngine.playClick();
  soundEngine.playTargetLock();
  soundEngine.playEnergyHum();
  soundEngine.playSuccessChord();
  soundEngine.playError();
  soundEngine.toggleMute(); // Reset to unmuted
  assert.equal(soundEngine.isMuted(), false);
});

// -----------------------------------------------------------------
// Section 3: CRT Scanline Toggle State Logic
// -----------------------------------------------------------------
test('3.1: CRT toggle state transition simulation', () => {
  let crtEnabled = true;
  const toggleCrt = (val) => { crtEnabled = val; };

  assert.equal(crtEnabled, true);
  toggleCrt(!crtEnabled);
  assert.equal(crtEnabled, false);
  toggleCrt(!crtEnabled);
  assert.equal(crtEnabled, true);
});

// -----------------------------------------------------------------
// Section 4: Terminal Log Array State Handling
// -----------------------------------------------------------------
test('4.1: INITIAL_LOGS array structure and length', () => {
  assert.ok(Array.isArray(INITIAL_LOGS));
  assert.equal(INITIAL_LOGS.length, 5);
  INITIAL_LOGS.forEach(log => {
    assert.ok(log.id);
    assert.ok(log.timestamp);
    assert.ok(log.level);
    assert.ok(log.message);
  });
});

test('4.2: Log addition immutability and state update logic', () => {
  let logs = [...INITIAL_LOGS];
  const initialLength = logs.length;

  const addLog = (level, message) => {
    const now = new Date();
    const timestamp = now.toISOString().substring(11, 19);
    const newEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp,
      level,
      message
    };
    logs = [...logs, newEntry];
    return newEntry;
  };

  const added = addLog('INFO', 'Test log entry');
  assert.equal(logs.length, initialLength + 1);
  assert.equal(logs[logs.length - 1].message, 'Test log entry');
  assert.equal(logs[logs.length - 1].level, 'INFO');
  assert.equal(added.id.startsWith('log-'), true);
});

test('4.3: Terminal log filtering logic (ALL, INFO, WARN, ALERT, SUCCESS)', () => {
  const sampleLogs = [
    { id: '1', level: 'INFO', message: 'info msg' },
    { id: '2', level: 'WARN', message: 'warn msg' },
    { id: '3', level: 'ALERT', message: 'alert msg' },
    { id: '4', level: 'SUCCESS', message: 'success msg' },
  ];

  const filterLogs = (logs, filter) => logs.filter(l => filter === 'ALL' || l.level === filter);

  assert.equal(filterLogs(sampleLogs, 'ALL').length, 4);
  assert.equal(filterLogs(sampleLogs, 'INFO').length, 1);
  assert.equal(filterLogs(sampleLogs, 'WARN').length, 1);
  assert.equal(filterLogs(sampleLogs, 'ALERT').length, 1);
  assert.equal(filterLogs(sampleLogs, 'SUCCESS').length, 1);
  assert.equal(filterLogs(sampleLogs, 'NON_EXISTENT').length, 0);
});

test('4.4: Terminal log clear state logic', () => {
  let logs = [...INITIAL_LOGS];
  assert.equal(logs.length, 5);
  logs = [];
  assert.equal(logs.length, 0);
});

test('4.5: High volume log stress test (1000 log additions)', () => {
  let logs = [];
  const start = Date.now();
  for (let i = 0; i < 1000; i++) {
    logs = [...logs, {
      id: `log-${i}`,
      timestamp: '12:00:00',
      level: i % 2 === 0 ? 'INFO' : 'WARN',
      message: `Stress log entry #${i}`
    }];
  }
  const duration = Date.now() - start;
  assert.equal(logs.length, 1000);
  assert.ok(duration < 500, `Log insertion took ${duration}ms, expected < 500ms`);
  console.log(`       1000 log insertions took ${duration}ms`);
});

console.log('\n=====================================================');
console.log(`  VERIFICATION SUMMARY: ${passCount} PASSED, ${failCount} FAILED`);
console.log('=====================================================\n');

if (failCount > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
