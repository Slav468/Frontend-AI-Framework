# Checklist: React

React-specific quality checklist. Run on any component/hook diff
(details: `rules/frontend/react.md`, `rules/frontend/hooks.md`).

## Hooks & effects

- [ ] Hooks called unconditionally at the top level; deps arrays honest —
      no missing deps (stale values) and no always-changing deps (loops).
- [ ] Effects only synchronize with external systems; derived values are
      computed in render, events handled in handlers.
- [ ] Every effect cleans up (subscriptions, timers, observers, aborts).

## State

- [ ] No derived state duplicated; no state mirroring props.
- [ ] State colocated to the smallest subtree that needs it.
- [ ] List keys stable and semantic (id), never array index on
      reorderable/dynamic lists.

## Rendering

- [ ] Render is pure: no side effects, no prop/state mutation, no
      `Date.now()`/`Math.random()` in render.
- [ ] No new memoization without a profiler-verified reason.
- [ ] Expensive lists virtualized; heavy conditionally-used parts lazy.

## Component shape

- [ ] Props typed explicitly; variants as unions, not boolean soup.
- [ ] All four data states designed where async data renders
      (loading/empty/error/success).
- [ ] Interactive elements keyboard-operable with visible `focus-visible`.
