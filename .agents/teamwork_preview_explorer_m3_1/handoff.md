# Milestone M3: Tactical Actions & State Machine — Handoff & Strategy Report

## 1. Observation

### Existing Codebase & Environment
- **Project Location**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Framework & Dependencies**: Vite + React 18, Tailwind CSS 3.4, Lucide React icons, Framer Motion.
- **Existing Test Suite**: `src/tests/spatial.test.js` contains a 4-Tier, 125-test requirement-driven test suite using Node.js native test runner (`node --test src/tests/spatial.test.js`).
- **Test Suite Status**: Executed `node --test src/tests/spatial.test.js` synchronously with result: **125 tests passed, 0 failed** (duration: ~411ms).

### Key Files Inspected
1. **`src/types/spatial.js`**: Defines `NODE_TYPES`, `ACTION_MODES`, `SCENARIOS`, `INITIAL_STATE`, `spatialReducer`, and helper functions (`gridPosToRef`, `gridRefToPos`, `manhattanDistance`).
   - `NAV_NODE` (lines 207-293): Checks grid bounds, calculates Manhattan distance, checks AP availability, updates node `gridPos`/`gridRef`, sets `status: 'moving'`, and flags enemy `status: 'alerted'` if player enters threat radius.
   - `EXECUTE_OPERATION` (lines 295-415): Handles operation targeting, validates self-targeting & operational range, checks AP (2 AP), deducts HP or extracts NPC payload (`CYBER_KEY_V2`), updates status to `compromised`/`extracted`.
   - `ADD_PLAN_WAYPOINT` & `CLEAR_PLAN` (lines 417-435): Appends/clears waypoints in `planQueue` with deduplication.
   - `EXECUTE_PLAN` (lines 437-486): Sums Manhattan distances across queued waypoints, checks AP, updates player node position to final waypoint, clears `planQueue`.
   - `DEPLOY_NODE` (lines 488-564): Checks bounds, cell occupation, AP availability (2 AP), instantiates new player support node on grid, updates `selectedNodeId`.
2. **`src/components/HUD/NodeInspector.jsx`**: Displays selected node stats, HP bar gauge, AP pips gauge, attribute matrix grid, description, and quick action buttons (`NAV NODE`, `EXEC OPER`, `BUILD PLAN`, `DEPLOY UNIT`).
3. **`src/components/Canvas/SpatialCanvas.jsx`**: Renders 10x10 tactical grid viewport, SVG `PathOverlay`, `NodeEntity` components, cell hover tooltips, coordinate markers (A1..J10), and handles cell/node clicks based on `activeActionMode`.
4. **`src/components/Canvas/PathOverlay.jsx`**: Renders dynamic SVG paths for active vector paths and `planQueue` waypoints with glowing animated dash pulses (`#ffe600`).
5. **`src/App.jsx`**: Root application component wiring state reducer, HUD Header, Spatial Canvas, Node Inspector, and Terminal Console.
6. **`src/audio/soundEngine.js`**: Synthesizer audio engine providing Web Audio feedback (`playHoverTick`, `playClick`, `playTargetLock`, `playEnergyHum`, `playSuccessChord`, `playError`).

### Missing M3 Components Identified
- `src/components/HUD/ActionPanel.jsx` does not exist yet.
- `src/components/Modals/PlanOverlay.jsx` does not exist yet.
- `src/components/Modals/DeployModal.jsx` does not exist yet.

---

## 2. Logic Chain

1. **State Reducer Contract Verification**:
   - The state machine in `src/types/spatial.js` already fully implements `NAV_NODE`, `EXECUTE_OPERATION`, `ADD_PLAN_WAYPOINT`, `CLEAR_PLAN`, `EXECUTE_PLAN`, `DEPLOY_NODE`, and passes all 125 E2E unit tests.
   - The implementation strategy for Worker M3 must focus on building the missing UI components (`ActionPanel.jsx`, `PlanOverlay.jsx`, `DeployModal.jsx`), integrating them seamlessly into `App.jsx`, and enhancing visual & audio feedback.

2. **Action Panel Architecture (`ActionPanel.jsx`)**:
   - Needs a dedicated Cyberpunk-themed toolbar placed strategically within the HUD (e.g. at the bottom of the canvas or top of the side drawer).
   - Must expose 4 primary tactical action buttons:
     - `nav_node` (Cyan `#00f0ff` | 1 AP/cell)
     - `execute_operation` (Threat Pink `#ff0055` | 2 AP)
     - `build_plan` (Tactical Amber `#ffe600` | VAR AP)
     - `deploy_node` (Bio Green `#39ff14` | 2 AP)
   - Must indicate active action mode with glowing borders and active state indicators, while binding audio effects (`playHoverTick`, `playClick`).

3. **Plan Overlay Modal Architecture (`PlanOverlay.jsx`)**:
   - A modal drawer triggered when `build_plan` mode is active or when user clicks the plan status bar.
   - Displays ordered waypoint sequence (e.g. `C4 -> E4 -> E6`).
   - Calculates total route cost (sum of Manhattan distances) and compares against current `ap`.
   - Provides controls for:
     - Waypoint addition guidance.
     - Clearing plan queue (`CLEAR_PLAN`).
     - Executing plan route (`EXECUTE_PLAN` with audio `playSuccessChord`).
     - Closing modal.

4. **Deploy Modal Architecture (`DeployModal.jsx`)**:
   - Modal popup triggered by `deploy_node` action.
   - Offers unit selection options:
     - **Drone Relay Alpha** (Command & Recon | HP: 50, AP: 2, Range: 2, Cyan `#00f0ff`)
     - **Firewall Shield Node** (Defense Barrier | HP: 80, AP: 1, Range: 1, Green `#39ff14`)
     - **Intel Probe Unit** (Scanner Probe | HP: 40, AP: 3, Range: 3, Amber `#ffe600`)
   - Guides user to select target cell on 10x10 Spatial Canvas.
   - Dispatches `DEPLOY_NODE` action with selected unit type and cell coordinates.

5. **Interactive Happy-Path Flow (`Module 14`)**:
   - Connects user interactions into an intuitive flow:
     - **Screen 1**: Select Player Node (`Hacker Core Alpha`).
     - **Screen 2**: Click `BUILD PLAN` -> Open `PlanOverlay`.
     - **Screen 3**: Click Canvas grid cells (e.g. `C4` -> `E4` -> `E6`) -> `ADD_PLAN_WAYPOINT`.
     - **Screen 4**: Preview route cost (4 AP) -> Click "EXECUTE ROUTE PLAN" -> `EXECUTE_PLAN`. Player moves, AP reduces to 0, console logs route.
     - **Screen 5**: Click "END TURN" -> AP restores to 4/4.
     - **Screen 6**: Click `EXEC OPER` -> Select target node (`Firewall Sentinel` or `Intel Terminal`) -> Laser animation & damage/extraction.

---

## 3. Caveats

- **Read-Only Explorer Scope**: This report defines the architecture and strategy only. Code modifications must be executed by the designated Implementer (Worker M3).
- **Web Audio Context Autoplay Restriction**: Web Audio API requires user gesture before playing sound. Browser warning handles suspended state gracefully via `soundEngine.js`.
- **Responsive Layout Constraints**: Components must maintain glassmorphic rendering across screen sizes (mobile/tablet/desktop) without breaking canvas viewport aspect ratio.

---

## 4. Conclusion & Implementation Strategy for Worker M3

### Proposed File Additions & Modifications

```
test_spatial_interaction/
├── src/
│   ├── components/
│   │   ├── HUD/
│   │   │   └── ActionPanel.jsx    [NEW] Dedicated action toolbar
│   │   └── Modals/
│   │       ├── PlanOverlay.jsx    [NEW] Multi-screen plan execution modal
│   │       └── DeployModal.jsx    [NEW] Support unit instantiation modal
│   └── App.jsx                    [MODIFY] Integrate ActionPanel, PlanOverlay, DeployModal & Laser animation
```

### Action Items for Worker M3

1. **Create `src/components/HUD/ActionPanel.jsx`**:
   - Build Cyberpunk action toolbar component with dark glassmorphic container (`#10172a`/95), cyan border, corner brackets.
   - Render 4 action buttons: `NAV NODE` (`nav_node`), `EXEC OPER` (`execute_operation`), `BUILD PLAN` (`build_plan`), and `DEPLOY UNIT` (`deploy_node`).
   - Wire hover and click audio hooks from `soundEngine.js`.

2. **Create `src/components/Modals/PlanOverlay.jsx`**:
   - Build popup modal detailing queued waypoints, route coordinates, AP cost calculation, and execution button.
   - Include dynamic AP check: highlight cost in green if `ap >= totalCost` or red warning if `ap < totalCost`.

3. **Create `src/components/Modals/DeployModal.jsx`**:
   - Build modal displaying unit templates (Drone Relay, Firewall Shield, Intel Probe) with stats, cost (2 AP), and cell selection prompt.

4. **Integrate Components in `src/App.jsx`**:
   - Add state for modal visibility (`isPlanModalOpen`, `isDeployModalOpen`, `selectedDeployUnit`).
   - Add temporary laser beam animation state when `EXECUTE_OPERATION` triggers to provide instant visual feedback.
   - Place `ActionPanel` within HUD controls and render `PlanOverlay` / `DeployModal` conditionally.

---

## 5. Verification Method

To verify the implementation independently after completion:

1. **Run Unit & State Machine Test Suite**:
   ```powershell
   node --test src/tests/spatial.test.js
   ```
   *Expected Output*: 125 tests passing (0 failures).

2. **Run E2E Test Suite Runner**:
   ```powershell
   node src/tests/e2e_runner.js
   ```
   *Expected Output*: All 4 test tiers reporting SUCCESS.

3. **Interactive Visual & Audio Verification**:
   ```powershell
   npm run dev
   ```
   - Open browser to Vite server URL (`http://localhost:5173`).
   - Click Player Node (`Hacker Core Alpha`).
   - Click `BUILD PLAN` button -> Verify `PlanOverlay` opens and mode activates.
   - Click canvas cells `E4` and `E6` -> Verify waypoints appear on grid with amber dashed line.
   - Click "EXECUTE ROUTE PLAN" -> Verify player moves to `E6`, AP updates to 0, log records event, success chord plays.
   - Click "END TURN" -> AP resets to 4/4.
   - Click `DEPLOY UNIT` -> Select `Drone Relay Alpha` -> Click cell `E7` -> Verify new node deploys.
