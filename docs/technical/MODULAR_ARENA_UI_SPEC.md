---
created: 2026-10-24
last_updated: 2026-10-24
version: 2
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

KAN-96 removes the backend's unsupported screen-number progression/ending lookup. On HTTP 503 `SCREEN_PROGRESSION_UNAVAILABLE`, show “Kelanjutan layar dan akhir arena belum tersedia. Layar ini belum diselesaikan.” Keep the current screen and any actual applied consequence; do not show an ending, advance locally, fabricate an Implication, or fetch assessment as if the arena had ended. `ENGINE_NOT_CONFIGURED`/`NO_TRANSITION_RULE` similarly explain that confirmation has not been applied. The existing transport and server DTO remain; only unavailable-error handling changes.

The previous browser fixture at `8c3b2df` used a static backend progression map. It is historical fixture evidence, not a current production playthrough. Finalization remains independently tested in the backend with an injected dependency; no replacement runtime behavior is supplied by this UI.

## Acceptance

Build without missing imports; canonical IDs remain stable; switching screens clears drafts; stale responses do not replace a newer arena; unsupported modules are explicit; no invented scores or consequences.
