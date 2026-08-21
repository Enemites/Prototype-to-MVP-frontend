# Dispatch Instructions — Explorer (Milestone M3 Architecture & Strategy)

## Identity & Role
- **Agent Type**: `teamwork_preview_explorer`
- **Agent Name**: `explorer_m3_1`
- **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_explorer_m3_1`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Parent Conversation ID**: `031ca090-faa8-48e8-a94a-38e5f478e346`

## Context & Key Files
- Authoritative User Request: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- Global Project Architecture: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\PROJECT.md`
- E2E Test Suite Status: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\TEST_READY.md`

## Objectives
1. Read `ORIGINAL_REQUEST.md` and `PROJECT.md` to understand requirements for Milestone M3 (Tactical Actions & State Machine).
2. Investigate the codebase in `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`:
   - `src/types/spatial.js`: state reducer and action dispatch contracts (`NAV_NODE`, `EXECUTE_OPERATION`, `ADD_PLAN_WAYPOINT`, `EXECUTE_PLAN`, `DEPLOY_NODE`)
   - `src/components/HUD/ActionPanel.jsx`: interactive action buttons (`nav_node`, `execute_operation`, `build_plan`, `deploy_node`)
   - `src/components/Modals/PlanOverlay.jsx`: multi-screen route planning queue & execution modal
   - `src/components/Modals/DeployModal.jsx`: new unit instantiation modal
   - `src/App.jsx` & `src/components/Canvas/SpatialCanvas.jsx`: Canvas click handling, active action modes, state integration
   - `src/tests/spatial.test.js`: existing unit & E2E tests for M3 actions
3. Formulate a comprehensive implementation strategy for Worker M3 covering:
   - Action mode selection and state transitions
   - `nav_node`: selecting target cell/node, calculating path, animating node movement screen-by-screen, deducting AP
   - `execute_operation`: selecting target node, laser/beam attack animation, HP reduction, system log entry
   - `build_plan`: queuing multi-waypoint routes, AP cost calculation preview, plan execution sequence
   - `deploy_node`: opening deploy modal, selecting unit type (Drone/Relay), instantiating unit on valid grid position
   - Complete interactive Happy-Path flow: Select Player Core -> build_plan -> Add Waypoints -> Execute Plan with full visual & audio feedback
4. Write your analysis and implementation strategy in `handoff.md` in your working directory.
5. Send your report summary to parent `031ca090-faa8-48e8-a94a-38e5f478e346` via `send_message`.
