---
created: 2026-10-24
last_updated: 2026-10-24
version: 1
sources:
  - name: "Countdown — Technical Specification"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/9535489
    confluence_version: 14
  - name: "On-Expire Action System Framework — Technical Specification"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/70057995
    confluence_version: 11
  - name: "Countdown & Control Evaluator — AI Prompt & Schema Specification"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/71303195
    confluence_version: 4
---

# CONTROL UI SPEC

## Adapter contract

Mapping: `overlays/ControlSlot.jsx`.

Render the server absolute expiry deadline above Experience. Local display interval is visual only. Reconnect reconciles server state; stale module/screen events are ignored. Backend expiry authority uses the shared runtime command lock; production requires a configured evaluator and expiry rule.

Backend domain authority: [technical index](../../../Prototype-to-MVP-backend/improved%20docs/development/README.md). Backend [traceability](../../../Prototype-to-MVP-backend/improved%20docs/development/IMPLEMENTATION_TRACEABILITY_001.md) distinguishes docs, code, unit tests, integration, production dependencies and the specifically held designs.

The UI owns rendering, input drafts, transport and presentation acknowledgements. Rules, action ownership and world outcomes belong to the server. Errors preserve drafts for an explicit retry; a read/reconnect does not automatically mutate domain state.

## Acceptance

Build without missing imports; canonical IDs remain stable; switching screens clears drafts; stale responses do not replace a newer arena; unsupported modules are explicit; no invented scores or consequences.
