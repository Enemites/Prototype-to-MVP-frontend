---
created: 2026-10-24
last_updated: 2026-10-24
version: 1
sources:
  - name: "Exp Generator — Technical Specification (KAN-56)"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/80445445
    confluence_version: 3
  - name: "Derived Analytics & Skill Computation Database"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/8585218
    confluence_version: 3
---

# EXP RESULTS UI SPEC

## Adapter contract

Mapping: `pages/Profile.jsx; assessment results adapter`.

Display evidence readiness, assessment/criterion abstention, competency, Exp, debt and credential verification separately. Pending production rule/calibration is explicit; legacy XP is not competency. Result rendering depends on completed durable evidence; no held quantization-proposal code is included.

Backend domain authority: [technical index](../../../Prototype-to-MVP-backend/improved%20docs/development/README.md). Backend [traceability](../../../Prototype-to-MVP-backend/improved%20docs/development/IMPLEMENTATION_TRACEABILITY_001.md) distinguishes docs, code, unit tests, integration, production dependencies and the specifically held designs.

The UI owns rendering, input drafts, transport and presentation acknowledgements. Rules, action ownership and world outcomes belong to the server. Errors preserve drafts for an explicit retry; a read/reconnect does not automatically mutate domain state.

## Acceptance

Build without missing imports; canonical IDs remain stable; switching screens clears drafts; stale responses do not replace a newer arena; unsupported modules are explicit; no invented scores or consequences.
