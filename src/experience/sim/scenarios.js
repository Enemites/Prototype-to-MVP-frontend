// DEMO CONTENT · the realms the demo world model can run. Each one is data
// (sim/realms/*) played by pure functions (sim/engine.js). The stage reads the
// world shape only, so a live source can replace this folder.

import { runway } from './realms/runway';
import { grid } from './realms/grid';
import { port } from './realms/port';
import { cash } from './realms/cash';

export const SCENARIOS = [runway, grid, port, cash];

export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
