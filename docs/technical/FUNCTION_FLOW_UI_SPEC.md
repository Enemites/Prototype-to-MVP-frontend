---
created: 2026-10-24
last_updated: 2026-10-24
version: 1
sources:
  - name: "The Function Flow"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/7405570
    confluence_version: 13
  - name: "Explicit Measurement & Function Rule — Technical Specification"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/9109509
    confluence_version: 21
  - name: "Selection"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288837
    confluence_version: 4
  - name: "Swipe"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39387138
    confluence_version: 3
  - name: "Flow"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223298
    confluence_version: 3
  - name: "Voting"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39387159
    confluence_version: 5
  - name: "Text Input"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223319
    confluence_version: 3
  - name: "Manual Assignment"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223340
    confluence_version: 5
  - name: "Adjustable Bar"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288858
    confluence_version: 3
  - name: "Drag and Drop"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354390
    confluence_version: 3
  - name: "Data"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354411
    confluence_version: 3
  - name: "Implication"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354432
    confluence_version: 6
  - name: "Fast Implication"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223361
    confluence_version: 5
  - name: "Auto Assignment"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223382
    confluence_version: 5
---

# FUNCTION FLOW UI SPEC

## Adapter contract

Mapping: `ArenaScreen, modules/*, FlowEditor`.

Reset output buffers per screen identity. Selection preserves single/multi/ranked order and canonical option/action IDs. Confirm is distinct from selection edits. FlowEditor validates node/edge endpoints before save and returns to the current arena without navigating the world. Deferred modules show explicit unavailable state; never silently render empty placeholders.

Backend domain authority: [technical index](../../../Prototype-to-MVP-backend/improved%20docs/development/README.md). Backend [traceability](../../../Prototype-to-MVP-backend/improved%20docs/development/IMPLEMENTATION_TRACEABILITY_001.md) distinguishes docs, code, unit tests, integration, production dependencies and the specifically held designs.

The UI owns rendering, input drafts, transport and presentation acknowledgements. Rules, action ownership and world outcomes belong to the server. Errors preserve drafts for an explicit retry; a read/reconnect does not automatically mutate domain state.

## Acceptance

Build without missing imports; canonical IDs remain stable; switching screens clears drafts; stale responses do not replace a newer arena; unsupported modules are explicit; no invented scores or consequences.
