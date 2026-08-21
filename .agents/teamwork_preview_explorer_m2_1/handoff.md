# Milestone M2 Handoff Report: Spatial Canvas & Node Entities

**Target Project**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`  
**Milestone**: M2 — Spatial Canvas & Node Entities  
**Author**: Explorer M2  
**Date**: 2026-08-09  

---

## 1. Observation

Direct observations from codebase inspection and requirements review:

1. **Project Environment & Setup**:
   - Project location: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
   - Framework: React 18 + Vite + Tailwind CSS 3.4 + Lucide React icons (`lucide-react`).
   - Web Audio API Sound Engine exists at `src/audio/soundEngine.js`.
   - Data types, constants, state reducer, and Manhattan distance helpers are fully implemented and exported in `src/types/spatial.js`.
   - Mock data (Nodes, Paths, Scenario, Logs) is defined in `src/mock/spatialData.js`.

2. **Existing E2E Test Suite**:
   - Test suite location: `src/tests/spatial.test.js` executed via `src/tests/e2e_runner.js`.
   - Command `node src/tests/e2e_runner.js` passes all 141 tests across Tiers 1-4 (Coverage, Boundaries, Integration, Real-World Scenarios).

3. **Current HUD Layout (`src/App.jsx`)**:
   - Header HUD (`HeaderHUD.jsx`) and System Console (`TerminalLog.jsx`) are mounted.
   - The central grid viewport currently renders a static placeholder preview box indicating readiness for M2 Canvas integration.

4. **Required M2 Scope (from `PROJECT.md` & `ORIGINAL_REQUEST.md`)**:
   - **10x10 Spatial Canvas Map Component** (`src/components/Canvas/SpatialCanvas.jsx`): Coordinate markers (A1..J10), 20px/100px grid overlays, hover cell highlights, cell click selection.
   - **Node Entity Component** (`src/components/Canvas/NodeEntity.jsx`): Visual components for Player Core Alpha (`#00f0ff`), Enemy Sentinel/Boss (`#ff0055` with red threat radius circle), NPC Intel Terminal (`#39ff14`), and Support Drones (`#ffe600`/`#00f0ff`).
   - **SVG Vector Path Overlay Component** (`src/components/Canvas/PathOverlay.jsx`): Absolute SVG canvas drawing curved/segmented glowing lines connecting nodes with animated dash pulses (`stroke-dashoffset`).
   - **Node Inspector Side Drawer** (`src/components/HUD/NodeInspector.jsx`): Cyberpunk slide-out drawer showing detailed stats (HP, AP, attack, defense, range, status), lore, and quick action triggers.

---

## 2. Logic Chain

From the observations above, the design and implementation logic for M2 is established as follows:

```
[ spatial.js State Machine & Reducer ]
               │
               ▼
┌───────────────────────────────┐
│           App.jsx             │  (State Root with useReducer)
└──────────────┬────────────────┘
               │
       ┌───────┴────────────────────────┬────────────────────────────────┐
       ▼                                ▼                                ▼
┌──────────────┐         ┌──────────────────────────────┐        ┌──────────────┐
│  HeaderHUD   │         │    SpatialCanvas.jsx         │        │ NodeInspector│
└──────────────┘         │ (10x10 Grid & Coordinate Axis)│        └──────────────┘
                         └──────────────┬───────────────┘
                                        │
                         ┌──────────────┴──────────────┐
                         ▼                             ▼
               ┌───────────────────┐        ┌───────────────────┐
               │  PathOverlay.jsx  │        │   NodeEntity.jsx  │
               │ (SVG Lines/Pulses)│        │  (Player/Enemy/  │
               └───────────────────┘        │   NPC/Support)    │
                                            └───────────────────┘
```

### Component Design Specifications

#### A. `src/components/Canvas/SpatialCanvas.jsx`
- **Purpose**: Render the 10x10 grid canvas, coordinate axes (Columns A..J, Rows 1..10), cell hover highlights, and serve as the mounting viewport for `PathOverlay` and `NodeEntity` instances.
- **Props**:
  - `nodes`: Array of `SpatialNode` items from state.
  - `paths`: Array of `SpatialPath` items from state.
  - `planQueue`: Array of `{x, y}` coordinates in plan route.
  - `selectedNodeId`: ID of currently selected node.
  - `activeActionMode`: Current action mode (`nav_node`, `execute_operation`, `build_plan`, `deploy_node`, or `null`).
  - `onSelectNode`: Function `(nodeId) => void`.
  - `onCellClick`: Function `(pos: {x, y}) => void`.
  - `onSelectEmpty`: Function `() => void`.
- **Layout & Styling**:
  - Container aspect ratio 1:1 (e.g. 600px x 600px grid viewport) with responsive resizing.
  - Grid background: Dark Cyberpunk mesh `#0b0f19` with CSS grid lines (20px subtle, 100px major).
  - Axis headers: Top & Bottom row: Letters A..J (indices 0..9); Left & Right column: Numbers 1..10 (indices 0..9).
  - Cell hover state: Displays a glowing border `#00f0ff` or `#ffe600` depending on mode, and a small coordinate tooltip badge (e.g. `C4 [2,3]`).

#### B. `src/components/Canvas/NodeEntity.jsx`
- **Purpose**: Render individual tactical entity nodes on the 10x10 grid with appropriate icons, colors, health bars, and threat radius overlays.
- **Props**:
  - `node`: `SpatialNode` object.
  - `isSelected`: Boolean.
  - `onSelect`: Function `(nodeId) => void`.
  - `isHovered`: Boolean (optional parent hover tracking).
- **Visual Styling by Node Type**:
  1. `PLAYER` (`#00f0ff` Cyan):
     - Lucide `Shield` or `Cpu` icon.
     - Dual-ring rotating pulse aura, cyan HP progress bar, AP pip badges.
  2. `ENEMY` (`#ff0055` Red):
     - Lucide `Zap` or `Eye` icon.
     - Threat radius circle: When `isSelected` or hovered, render a SVG / CSS circular threat overlay spanning `threatRadius` cells (e.g., radius = 3 cells).
     - Alert status badge (`ALERTED` / `IDLE` / `COMPROMISED`).
  3. `NPC` (`#39ff14` Bio Green):
     - Lucide `Database` icon.
     - Bio-green glowing container, payload label (`CYBER_KEY_V2`), status badge (`EXTRACTED` / `UNLOCKED`).
  4. `SUPPORT` (`#ffe600` Amber / `#00f0ff` Cyan):
     - Deployed unit icon, compact border.
- **Audio Feedback**: Calls `soundEngine.playClick()` on click and `soundEngine.playHoverTick()` on mouse enter.

#### C. `src/components/Canvas/PathOverlay.jsx`
- **Purpose**: SVG vector overlay drawing dynamic, glowing, animated path lines between nodes and waypoints.
- **Props**:
  - `nodes`: Array of nodes.
  - `paths`: Array of active paths.
  - `planQueue`: Array of waypoints `{x, y}`.
  - `selectedNodeId`: Currently selected player node.
- **SVG Modules**:
  - `pointer-events-none absolute inset-0 z-10 w-full h-full`.
  - SVG `<defs>` block defining neon drop-shadow filters (`glow-cyan`, `glow-red`, `glow-amber`).
  - Active routes (`nav_route`): Quadratic curve (`M x1 y1 Q cx cy x2 y2`) with cyan stroke (`#00f0ff`), `strokeDasharray="6 6"`, and CSS animation `strokeDashoffset` creating energy pulses.
  - Hostile vectors (`attack_vector`): Red stroke (`#ff0055`), fast pulse animation.
  - Plan Queue route (`planQueue`): Amber dashed path (`#ffe600`) passing through all waypoints with numbered waypoint indicator nodes.

#### D. `src/components/HUD/NodeInspector.jsx`
- **Purpose**: Cyberpunk slide-out drawer displaying detailed attributes, lore, and action triggers for the currently selected node.
- **Props**:
  - `selectedNode`: `SpatialNode` object or `null`.
  - `ap`: Current available AP.
  - `activeActionMode`: Current active mode string.
  - `onSetActionMode`: Function `(mode) => void`.
  - `onClose`: Function `() => void`.
- **UI Elements**:
  - Node Title, SubType, Grid Reference badge (`C4`), and color indicator.
  - Health & AP status bars (with numeric readout e.g. `100/100 HP`).
  - Attribute Grid: Attack, Defense, Range, Threat Radius.
  - Description & Lore box with cyberpunk bracket styling.
  - Quick Action Buttons: `NAVIGATE`, `EXECUTE OPER`, `BUILD PLAN`, `DEPLOY UNIT` with audio triggers on click/hover.

---

## 3. Caveats

1. **State Machine Integrity**:
   - Do NOT modify the core business logic or reducer in `src/types/spatial.js`. All 141 tests in `spatial.test.js` rely on this reducer structure.
2. **Frontend Mock Scope**:
   - Milestone M2 focuses on component layout, visual aesthetics, vector path rendering, node entities, and inspector drawer.
   - Tactical action modals (`PlanOverlay.jsx`, `DeployModal.jsx`) and full M3 interactive action execution will build on top of M2.
3. **SVG Relative Coordinate Mapping**:
   - The SVG overlay must translate grid coordinates (0..9, 0..9) into exact percentage centers (`x * 10% + 5%`, `y * 10% + 5%`) so that paths align precisely with node icons regardless of screen size.

---

## 4. Conclusion

Milestone M2 has a clear design pattern and interface contract. Worker M2 can execute the screen-by-screen implementation plan below to complete Milestone M2 cleanly without breaking existing E2E tests.

### Implementation Plan for Worker M2

1. **Screen 1: Create `src/components/Canvas/NodeEntity.jsx`**
   - Build entity component supporting `player`, `enemy`, `npc`, and `support` types.
   - Add threat radius SVG/CSS circle visualization for enemy nodes.
   - Add hover sound effects and selection indicators.

2. **Screen 2: Create `src/components/Canvas/PathOverlay.jsx`**
   - Build SVG overlay with neon drop shadow filters.
   - Implement curved bezier/segmented vector lines with animated `stroke-dashoffset` pulses.
   - Render `planQueue` waypoint connections with numbered waypoint badges.

3. **Screen 3: Create `src/components/Canvas/SpatialCanvas.jsx`**
   - Build 10x10 spatial grid with A1..J10 coordinate labels.
   - Integrate grid cell hover highlights and tooltip coordinates.
   - Mount `PathOverlay` and `NodeEntity` list inside the canvas container.

4. **Screen 4: Create `src/components/HUD/NodeInspector.jsx`**
   - Build cyberpunk side drawer detailing selected node stats, lore, HP progress bar, AP pips, and quick action trigger buttons.

5. **Screen 5: Integrate Canvas & Inspector into `src/App.jsx`**
   - Wire state management with `useReducer(spatialReducer, INITIAL_STATE)`.
   - Replace placeholder grid in `App.jsx` with `<SpatialCanvas />` and `<NodeInspector />`.

6. **Screen 6: Run E2E Test Suite & Verify**
   - Execute `node src/tests/e2e_runner.js` to ensure all 141 test cases pass.

---

## 5. Verification Method

To verify the completion of Milestone M2:

1. **Run Unit & E2E Test Suite**:
   ```bash
   node src/tests/e2e_runner.js
   ```
   *Expected Result*: 141 tests passed, 0 failed.

2. **Run Vite Dev Server & Visual Inspection**:
   ```bash
   npm run dev
   ```
   - Open browser at `http://localhost:5173`.
   - Verify 10x10 spatial grid with coordinate labels (A1..J10).
   - Verify glowing vector paths connecting Player (C4) to NPC (E2) and Enemy (G7).
   - Click nodes to open `NodeInspector` drawer and verify HP/AP stats and lore details.
   - Hover cells to verify neon grid highlight tooltips.
