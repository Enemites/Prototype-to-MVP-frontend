# Dispatch Instructions — Worker M3 (Tactical Actions & State Machine UI)

## Identity & Role
- **Agent Type**: `teamwork_preview_worker`
- **Agent Name**: `worker_m3_1`
- **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_worker_m3_1`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Parent Conversation ID**: `031ca090-faa8-48e8-a94a-38e5f478e346`

## Context & Key Files
- Authoritative User Request: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- Global Project Architecture: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\PROJECT.md`
- Explorer Strategy Report: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_explorer_m3_1\handoff.md`
- E2E Test Suite Status: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\TEST_READY.md`

## Objectives
Implement the components and interactive flows for Milestone M3 (Tactical Actions & State Machine):

1. **`src/components/HUD/ActionPanel.jsx`**:
   - Implement action mode buttons (`nav_node`, `execute_operation`, `build_plan`, `deploy_node`) and `END TURN` button.
   - Display AP cost badges (e.g. 1 AP for Nav, 2 AP for Exec, 3 AP for Plan, 2 AP for Deploy).
   - Reflect active state mode with Cyberpunk neon highlights, glow effects, hover/click sound triggers (`playClick`, `playTargetLock`).
   - Disable actions when insufficient AP remains.

2. **`src/components/Modals/PlanOverlay.jsx`**:
   - Modal overlay for multi-screen tactical route planning (`build_plan` mode).
   - Display ordered list of waypoints (e.g., `C4 -> E4 -> E6`), total screen distance, accumulated AP cost vs available AP.
   - Include `EXECUTE ROUTE` and `CLEAR PLAN` action buttons.
   - Trigger animated node path execution on execute.

3. **`src/components/Modals/DeployModal.jsx`**:
   - Modal dialog for instantiating new support units (`deploy_node` mode).
   - Offer unit choices: `Drone Relay Alpha` (Support), `Firewall Shield Node` (Defense), `Intel Probe Unit` (Recon).
   - Display unit stats, AP cost (2 AP), and instructions for target grid cell selection.

4. **Integration & Happy-Path Flow (`src/App.jsx`)**:
   - Wire `ActionPanel`, `PlanOverlay`, `DeployModal`, `SpatialCanvas`, `NodeInspector`, and `TerminalLog`.
   - Ensure complete interactive Happy-Path flow works end-to-end:
     Select Player Core -> Click `build_plan` -> Click destination grid cells to add waypoints -> Confirm & Execute Plan -> Select Target -> Execute Hack/Attack Operation with laser effect & terminal log entry -> End Turn.

5. **Build & Test Verification**:
   - Run `node src/tests/e2e_runner.js` inside `test_spatial_interaction` (must pass 100%).
   - Run `npm run build` inside `test_spatial_interaction` (must succeed with code 0).

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Handoff Requirements
Create `handoff.md` in your working directory documenting:
- Files modified/created
- Visual & interactive modules implemented
- Build and test execution output
- Confirmation of pass status
Send your report summary to parent `031ca090-faa8-48e8-a94a-38e5f478e346` via `send_message`.
