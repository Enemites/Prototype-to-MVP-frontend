# Technical Interaction Drafts

Status: draft only. These ideas are parked for future consideration and should not
be treated as selected interaction types yet.

Scope:

- This file stores technical interaction ideas that may become useful later.
- Do not implement these as active arena modules without another design review.
- These drafts are not the current direction for replacing or improving the active
  technical interaction preview.

## 1. Timeline Concurrency / Event Sorter

Purpose:

This interaction is for problems where multiple processes happen close together
and modify the same shared state. It focuses on time, ordering, async behavior,
race condition, lock placement, and transaction timing.

Example scenario:

Two users try to buy the last ticket at nearly the same time.

```text
Time 0ms    User A reads stock: 1
Time 5ms    User B reads stock: 1
Time 20ms   User A writes stock: 0
Time 25ms   User B writes stock: 0
```

The system can accidentally let both users buy the same last ticket because both
processes read the old value before either write becomes final.

Possible screen model:

```text
TIME      0ms      10ms      20ms      30ms

USER A    [Read Stock] ---- [Write Stock]
USER B        [Read Stock] ---- [Write Stock]
```

Possible user operations:

- Move event blocks left or right on a timeline.
- Insert `Lock`, `Unlock`, `Transaction`, or `Wait` blocks.
- Press `Play` to run the event sequence.
- Watch a playhead move from left to right.

Possible consequence feedback:

- If two writes conflict, the shared state turns red.
- If a lock prevents the conflict, the second process waits or is rejected.
- The system can show expected state vs actual state.

Why it may be useful:

- Race condition is hard to understand from normal flow diagrams.
- Timeline makes async and ordering visible.
- It can train users to reason about when something happens, not only what
  happens.

Why it is not selected yet:

- It may be too specialized for concurrency problems.
- It may need careful visual design so it does not become a technical editor.
- It should only be explored if Arena needs a strong async/race-condition module.

## 2. State Valve

Purpose:

This interaction is for problems where a system has states and rules for moving
from one state to another. It focuses on state machine logic, transition guards,
idempotency, duplicate prevention, and lifecycle correctness.

Example scenario:

A user clicks a payment or submit button twice quickly.

Normal state path:

```text
Pending -> Processing -> Paid
```

Failure case:

```text
Request A: Pending -> Processing -> Paid
Request B: Pending -> Processing -> Paid
```

Both requests can reach the final state if the system does not lock or reject the
second request while the first request is already processing.

Possible screen model:

```text
[Pending Tank] -- valve --> [Processing Tank] -- valve --> [Paid Tank]
```

Possible user operations:

- Configure when a valve opens or closes.
- Add `State Lock`, `Idempotency Key Check`, or `Reject Duplicate` at the entry
  point.
- Press `Simulate Double Submit`.
- Watch two request tokens move through the state machine.

Possible consequence feedback:

- If both tokens reach `Paid`, the system shows duplicate commit or duplicate
  charge.
- If the second token is rejected while the first token is processing, the system
  shows safe behavior.
- State tanks can glow, lock, overflow, or reject tokens depending on the rule.

Why it may be useful:

- It makes intermediate states such as `Processing`, `Locked`, or `Already Paid`
  visible.
- It can train users to think about lifecycle correctness, not only happy-path
  logic.
- It may fit backend state, payment, order flow, arena run state, and workflow
  systems.

Why it is not selected yet:

- It may overlap with flow/state machine concepts already understood elsewhere.
- It needs a strong visual metaphor to avoid feeling like a static state diagram.
- It should stay parked until a future technical module specifically needs
  state-transition training.
