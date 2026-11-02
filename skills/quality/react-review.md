---
name: React Review
description: Review React changes for correctness bugs hooks/rules/state — the class of issues that compiles fine and breaks in the browser.
tier: extended
tags:
    - quality
    - react
---

# React Review

Review React changes for the bugs the compiler can't see: hook rule
violations, stale closures, derived state, effect misuse.

## When To Use

- Reviewing any changeset touching components, hooks or stores.

## What to check

- **Hook rules**: unconditional top-level calls; deps arrays honest —
  missing deps that read "stale value bugs waiting", deps that change every
  render (`[]` where `[obj]` belongs, objects/arrays/functions inline).
- **Effects**: effects for synchronizing with externals, not for deriving
  state (compute in render) or reacting to events (handle in handlers).
  Cleanup for subscriptions/timers/observers present; async effects guard
  against set-state-after-unmount.
- **State**: no duplicated/derived state; no state mirroring props; keys
  stable and semantic (no index for reorderable lists); state updates
  functional where they depend on previous.
- **Render purity**: no side effects in render, no mutations of props/state
  objects, no `Math.random()`/`Date.now()` during render.
- **Component shape**: variant props as unions, not boolean soup; logic
  extracted into hooks when effects+state tangle exceeds ~2 pairs; children
  over render-flags.
- **Lists & forms**: controlled vs uncontrolled deliberate; refs not used
  as state; context value identity stabilized.

## Report format

- `file:line` — the concrete failure scenario (what the user sees, when) —
  the fix. Reference `rules/frontend/react.md`/`hooks.md` where apt.

## Checkpoints

- Every finding is a scenario, not a style preference.
- Hook deps and effect cleanups verified line by line in the diff.

## Done-when

- Findings cover the hook/state/effect classes above (explicitly noting
  "checked, clean" areas), each with a failure scenario and minimal fix.
