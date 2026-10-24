---
created: 2026-10-24
last_updated: 2026-10-24
version: 1
sources:
  - name: "Experience Layer"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/8683577
    confluence_version: 3
  - name: "Experience Layer — Kontrak Teknis Integrasi"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/86179844
    confluence_version: 1
  - name: "Modular Arena — Technical Architecture"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/13533186
    confluence_version: 12
---

# EXPERIENCE LAYER UI SPEC

## Adapter contract

Mapping: `overlays/ExperienceLayer.jsx`.

Deduplicate per Experience event ID and client, check context/relevance before display and ACK only after actual render. Respect Control priority and focus. Delivery retry never submits an arena decision. With no applicable rule/data display no fabricated notification.

Backend domain authority: [technical index](../../../Prototype-to-MVP-backend/improved%20docs/development/README.md). Backend [traceability](../../../Prototype-to-MVP-backend/improved%20docs/development/IMPLEMENTATION_TRACEABILITY_001.md) distinguishes docs, code, unit tests, integration, production dependencies and the specifically held designs.

The UI owns rendering, input drafts, transport and presentation acknowledgements. Rules, action ownership and world outcomes belong to the server. Errors preserve drafts for an explicit retry; a read/reconnect does not automatically mutate domain state.

## Acceptance

Build without missing imports; canonical IDs remain stable; switching screens clears drafts; stale responses do not replace a newer arena; unsupported modules are explicit; no invented scores or consequences.
