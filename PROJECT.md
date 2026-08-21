# Project: Spatial Interaction Cyberpunk HUD Prototype

## Architecture
- **Framework**: Vite + React 18 + Tailwind CSS 3.4
- **Aesthetic**: Cyberpunk / Sci-Fi strategy game HUD (Dark canvas `#0b0f19`, Neon Cyan `#00f0ff`, Threat Pink `#ff0055`, Bio Green `#39ff14`, Tactical Amber `#ffe600`, CRT scanlines, 20px/100px grid overlays, glassmorphism panels, Web Audio API sound synth).
- **State Management**: Standalone React state (`useReducer` / `useState`) managing Nodes, Paths, Action Mode, Selected Entity, Energy/AP, Terminal Logs, and Plan Queue.
- **Rendering**: HTML5 / SVG layered Spatial Canvas for vector route connections, animated energy pulses, and tactical grid positioning.

## Module Inventory
| # | Module | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | HUD Shell & Header | Tactical frame, top status header (Scenario, Energy/AP, Turn phase, Clock) | M1 | Survey R1 |
| 2 | Web Audio Synthesizer | Web Audio API oscillator synth for hover ticks, target lock, energy hums, success chords | M1 | Survey UX |
| 3 | System Terminal Console | Sci-Fi scrolling terminal log output displaying real-time events and action results | M1 | Survey Spec |
| 4 | Spatial Area Grid Canvas | 10x10 grid canvas map with zoom/pan and coordinate markers (A1..J10) | M2 | Survey R2 |
| 5 | Player Node Entity System | Interactive Player core nodes (HP, AP, Attack, Defense, Hacker Lead role) | M2 | Survey R2 |
| 6 | Enemy Node Entity System | Hostile threat nodes (Firewall Boss, Sentinel Drone) with threat radius & alert state | M2 | Survey R2 |
| 7 | NPC Node Entity System | Neutral intel terminals / resource nodes with data payload | M2 | Survey R2 |
| 8 | SVG Vector Path Renderer | Dynamic SVG neon lines with animated flow pulses (`stroke-dashoffset`) | M2 | Survey R2 |
| 9 | Node Inspector Side Panel | Cyberpunk slide-out drawer detailing stats, status, lore, and action triggers | M2 | Survey Spec |
| 10 | `nav_node` Action | Select target cell/node, calculate path, animate movement, deduct AP | M3 | Survey R2 |
| 11 | `execute_operation` Action | Execute hack/attack operation on target node with energy laser animation & log entry | M3 | Survey R2 |
| 12 | `build_plan` Action | Multi-screen tactical route planner queuing sequential waypoints & AP cost preview | M3 | Survey R2 |
| 13 | `deploy_node` Action | Instantiate new support unit (Drone/Relay) on valid adjacent grid cell | M3 | Survey R2 |
| 14 | Happy-Path Interactive Flow | End-to-end interactive sequence: Select Player -> build_plan -> Dest -> Execute | M3 | Survey Criteria |
| 15 | Preset Scenario Switcher | Quick scenario switcher ("Perimeter Breach", "Core Assault", "Data Heist") | M4 | Survey Spec |
| 16 | Visual Polish & Scanline Toggle | CRT scanlines effect toggle, glow effects, corner brackets, sound toggle | M4 | Survey UX |
| 17 | E2E Opaque-Box Test Suite | Comprehensive unit/component/integration test suite covering Tiers 1-4 | E2E_M1 | Dual Track |

## Code Layout
Directory: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
```
test_spatial_interaction/
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── index.html
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   ├── audio/
│   │   └── soundEngine.js       # Web Audio API sound synthesizer
│   ├── types/
│   │   └── spatial.js           # Data structures & constants & state reducer
│   ├── mock/
│   │   └── spatialData.js       # Hardcoded nodes, paths, scenarios
│   ├── components/
│   │   ├── HUD/
│   │   │   ├── HeaderHUD.jsx    # Top status bar
│   │   │   ├── ActionPanel.jsx  # nav_node, execute_operation, build_plan, deploy_node
│   │   │   ├── TerminalLog.jsx  # System console log
│   │   │   └── NodeInspector.jsx# Selected node stat drawer
│   │   ├── Canvas/
│   │   │   ├── SpatialCanvas.jsx# 10x10 grid & map area
│   │   │   ├── NodeEntity.jsx   # Tactical node component
│   │   │   └── PathOverlay.jsx  # SVG vector path lines & animated pulses
│   │   └── Modals/
│   │       ├── PlanOverlay.jsx  # Multi-screen plan execution modal
│   │       └── DeployModal.jsx  # Unit selection modal
│   └── tests/
│       ├── spatial.test.js      # E2E test cases
│       └── e2e_runner.js        # E2E runner script
```

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Project Setup & Cyberpunk HUD Shell | Initialize Vite React app in `test_spatial_interaction`, Tailwind/Lucide setup, sound synthesizer engine, Header HUD, Terminal Console, HUD CSS variables & scanlines | None | DONE |
| M2 | Spatial Canvas & Node Entities | 10x10 grid canvas, Player/Enemy/NPC nodes, SVG vector path renderer with animated flow, Node Inspector side drawer | M1 | DONE |
| M3 | Tactical Actions & State Machine | Implement `nav_node`, `execute_operation`, `build_plan`, `deploy_node`, state transitions, AP system, happy-path flow | M2 | PLANNED |
| M4 | Scenarios & Visual Polish | Scenario switcher, CRT toggle, audio toggle, visual polish, final integration | M3 | PLANNED |
| E2E_M1 | E2E Testing Suite Track | Independent test suite covering Tiers 1-4 per Dual Track requirements | M1 | DONE |

## Interface Contracts

### Data Contracts (`src/types/spatial.js`)
```javascript
// SpatialNode
{
  id: 'node-player-1',
  name: 'Hacker Core Alpha',
  type: 'player', // 'player' | 'enemy' | 'npc'
  subType: 'Command Unit',
  gridPos: { x: 2, y: 3 }, // 0..9
  gridRef: 'C4',
  stats: { hp: 100, maxHp: 100, ap: 4, maxAp: 4, attack: 25, defense: 15, range: 3 },
  status: 'idle', // 'idle' | 'moving' | 'acting' | 'compromised' | 'alerted'
  color: '#00f0ff',
  icon: 'Shield',
  description: 'Primary hacker unit responsible for counter-operation execution.'
}

// SpatialPath
{
  id: 'path-1',
  fromNodeId: 'node-player-1',
  toNodeId: 'node-enemy-1',
  type: 'nav_route', // 'nav_route' | 'attack_vector' | 'planned_route'
  status: 'active', // 'active' | 'traversing' | 'proposed'
  color: '#00f0ff'
}
```

### Action Dispatch Contracts
- `SELECT_NODE`: `{ type: 'SELECT_NODE', payload: nodeId }`
- `SET_ACTION_MODE`: `{ type: 'SET_ACTION_MODE', payload: 'nav_node' | 'execute_operation' | 'build_plan' | 'deploy_node' | null }`
- `NAV_NODE`: `{ type: 'NAV_NODE', payload: { nodeId, targetPos } }`
- `EXECUTE_OPERATION`: `{ type: 'EXECUTE_OPERATION', payload: { sourceNodeId, targetNodeId, operationType } }`
- `ADD_PLAN_WAYPOINT`: `{ type: 'ADD_PLAN_WAYPOINT', payload: { nodeOrPos } }`
- `EXECUTE_PLAN`: `{ type: 'EXECUTE_PLAN' }`
- `DEPLOY_NODE`: `{ type: 'DEPLOY_NODE', payload: { unitType, targetPos } }`
- `LOAD_SCENARIO`: `{ type: 'LOAD_SCENARIO', payload: scenarioId }`
