# Dispatch Instructions — Reviewer 2 (Milestone M3 Gate Verification)

## Identity & Role
- **Agent Type**: `teamwork_preview_reviewer`
- **Agent Name**: `reviewer_m3_2`
- **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_reviewer_m3_2`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Parent Conversation ID**: `031ca090-faa8-48e8-a94a-38e5f478e346`

## Context & Key Files
- Authoritative User Request: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- Global Project Architecture: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\PROJECT.md`
- Worker Handoff: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_worker_m3_1\handoff.md`

## Objectives
1. Read `ORIGINAL_REQUEST.md` and `PROJECT.md` to review Milestone M3 requirements.
2. Review code quality, modularity, visual polish, and audio triggers in:
   - `src/components/HUD/ActionPanel.jsx`
   - `src/components/Modals/PlanOverlay.jsx`
   - `src/components/Modals/DeployModal.jsx`
   - `src/App.jsx`
3. Execute test & build verification:
   - Run `node src/tests/e2e_runner.js` inside `test_spatial_interaction`
   - Run `npm run build` inside `test_spatial_interaction`
4. Verify user interface responsiveness, Cyberpunk HUD neon styling, AP budget constraints, error boundaries, and modal backdrop interactions.
5. Create `handoff.md` in your working directory with an explicit verdict: `APPROVE` or `REQUEST_CHANGES`.
6. Send your final handoff report to parent `031ca090-faa8-48e8-a94a-38e5f478e346` via `send_message`.
