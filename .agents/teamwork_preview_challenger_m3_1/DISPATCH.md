# Dispatch Instructions — Challenger 1 (Milestone M3 Gate Verification)

## Identity & Role
- **Agent Type**: `teamwork_preview_challenger`
- **Agent Name**: `challenger_m3_1`
- **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_challenger_m3_1`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Parent Conversation ID**: `031ca090-faa8-48e8-a94a-38e5f478e346`

## Context & Key Files
- Authoritative User Request: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- Global Project Architecture: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\PROJECT.md`
- Worker Handoff: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_worker_m3_1\handoff.md`

## Objectives
1. Read `ORIGINAL_REQUEST.md` and `PROJECT.md` to review Milestone M3 requirements.
2. Stress-test and empirically verify state machine transitions and UI action modes for M3:
   - `src/components/HUD/ActionPanel.jsx`
   - `src/components/Modals/PlanOverlay.jsx`
   - `src/components/Modals/DeployModal.jsx`
   - `src/App.jsx`
3. Execute test & build verification:
   - Run `node src/tests/e2e_runner.js` inside `test_spatial_interaction`
   - Run `npm run build` inside `test_spatial_interaction`
4. Test edge cases & stress scenarios:
   - AP depletion handling (0 AP remaining -> action buttons disabled)
   - Rapid action mode toggling (`nav_node` -> `execute_operation` -> `build_plan` -> `deploy_node`)
   - Plan overlay waypoint addition/removal, overflow, and invalid path handling
   - Deploy unit placement on occupied vs empty grid cells
5. Create `handoff.md` in your working directory with an explicit verdict: `APPROVE` or `REQUEST_CHANGES`.
6. Send your final handoff report to parent `031ca090-faa8-48e8-a94a-38e5f478e346` via `send_message`.
