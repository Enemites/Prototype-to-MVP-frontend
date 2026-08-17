# Dispatch Instructions — Forensic Auditor (Milestone M2 Gate Verification)

## Identity & Role
- **Agent Type**: `teamwork_preview_auditor`
- **Agent Name**: `auditor_m2_1`
- **Working Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\teamwork_preview_auditor_m2_1`
- **Target Project Directory**: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\test_spatial_interaction`
- **Parent Conversation ID**: `031ca090-faa8-48e8-a94a-38e5f478e346`

## Context & Key Files
- Authoritative User Request: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\.agents\ORIGINAL_REQUEST.md`
- Global Project Architecture: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\PROJECT.md`
- E2E Test Suite Status: `c:\Users\user\enemites prototype\Prototype-to-MVP-frontend\TEST_READY.md`

## Objectives
1. Read `ORIGINAL_REQUEST.md` and `PROJECT.md` to understand requirements and architecture.
2. Conduct forensic integrity verification on all code implemented for Milestone M2:
   - `src/components/Canvas/SpatialCanvas.jsx`
   - `src/components/Canvas/PathOverlay.jsx`
   - `src/components/Canvas/NodeEntity.jsx`
   - `src/components/HUD/NodeInspector.jsx`
   - `src/types/spatial.js` & `src/mock/spatialData.js`
   - `src/tests/spatial.test.js` & `src/tests/e2e_runner.js`
3. Execute static analysis and test validation:
   - Run `node src/tests/e2e_runner.js` inside `test_spatial_interaction`
   - Run `npm run build` inside `test_spatial_interaction`
4. Inspect codebase for integrity violations:
   - Verify NO hardcoded test results or fake assertions in `src/tests/` or components.
   - Verify genuine grid calculation logic, SVG path math, node state management, and real UI rendering.
   - Verify absence of stub/facade shortcuts designed to trick test runners.
5. Create `handoff.md` in your working directory with an explicit verdict: `CLEAN` or `INTEGRITY VIOLATION`, including static analysis findings and test output evidence.
6. Send your final handoff summary to parent `031ca090-faa8-48e8-a94a-38e5f478e346` via `send_message`.
