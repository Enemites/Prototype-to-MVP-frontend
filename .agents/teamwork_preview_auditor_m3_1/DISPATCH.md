# Dispatch Instructions — Forensic Auditor (Milestone M3 Gate Verification)

## Identity & Role
- **Agent Type**: `teamwork_preview_auditor`
- **Agent Name**: `auditor_m3_1`
- **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_auditor_m3_1`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Parent Conversation ID**: `031ca090-faa8-48e8-a94a-38e5f478e346`

## Context & Key Files
- Authoritative User Request: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- Global Project Architecture: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\PROJECT.md`
- Worker Handoff: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_worker_m3_1\handoff.md`

## Objectives
1. Read `ORIGINAL_REQUEST.md` and `PROJECT.md` to understand requirements and architecture.
2. Perform forensic integrity analysis on all Milestone M3 components and code:
   - `src/components/HUD/ActionPanel.jsx`
   - `src/components/Modals/PlanOverlay.jsx`
   - `src/components/Modals/DeployModal.jsx`
   - `src/App.jsx`
   - `src/types/spatial.js`
   - `src/tests/spatial.test.js` & `src/tests/e2e_runner.js`
3. Execute static analysis and test validation:
   - Run `node src/tests/e2e_runner.js` inside `test_spatial_interaction`
   - Run `npm run build` inside `test_spatial_interaction`
4. Inspect codebase for integrity violations:
   - Verify NO hardcoded test results or fake assertions.
   - Verify genuine state reducer transitions (`NAV_NODE`, `EXECUTE_OPERATION`, `ADD_PLAN_WAYPOINT`, `EXECUTE_PLAN`, `DEPLOY_NODE`).
   - Verify absence of stub/facade shortcuts designed to trick test runners.
5. Create `handoff.md` in your working directory with an explicit verdict: `CLEAN` or `INTEGRITY VIOLATION`.
6. Send your final handoff summary to parent `031ca090-faa8-48e8-a94a-38e5f478e346` via `send_message`.
