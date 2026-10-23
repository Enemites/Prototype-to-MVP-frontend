---
created: 2026-10-24
last_updated: 2026-10-24
version: 1
sources:
  - name: "Modular Arena"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/8683549
    confluence_version: 9
  - name: "Modular Arena — Technical Architecture"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/13533186
    confluence_version: 12
---

# MODULAR ARENA UI SPEC

## Adapter contract

Mapping: `ArenaShell, useArena, api/modularArena.js`.

Use authenticated shared API transport; loading/error/retry states are explicit. Canonical module IDs and screen context are rendered. Reconnect refreshes current state without replaying decisions. Socket ownership is per connection. Preserve host slots and existing visual theme.

Backend domain authority: [technical index](../../../Prototype-to-MVP-backend/improved%20docs/development/README.md). Backend [traceability](../../../Prototype-to-MVP-backend/improved%20docs/development/IMPLEMENTATION_TRACEABILITY_001.md) distinguishes docs, code, unit tests, integration, production dependencies and the specifically held designs.

The UI owns rendering, input drafts, transport and presentation acknowledgements. Rules, action ownership and world outcomes belong to the server. Errors preserve drafts for an explicit retry; a read/reconnect does not automatically mutate domain state.

## Acceptance

Build without missing imports; canonical IDs remain stable; switching screens clears drafts; stale responses do not replace a newer arena; unsupported modules are explicit; no invented scores or consequences.
