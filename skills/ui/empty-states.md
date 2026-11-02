---
name: Empty States
description: Design the "nothing here" moments — no data vs no results vs first use vs error-adjacent — each with orientation and a next action, never a bare blank
region.
tags:
  - ui
tier: extended
---

# Empty States

Every list, dashboard and search has an empty state. "It renders nothing"
is a design bug the user meets on day one — or worse, mistakes for a
breakage.

## When To Use

- A view can render with zero items (first use, filtered out, deleted all,
  permissions, offline).

## Method

1. **Name the emptiness — they are different problems**:
    - _First use_: no data ever existed → onboard: what this will show, how
      to create the first item (CTA).
    - _No results_: filters/search matched nothing → say which filters are
      active, offer "clear filters".
    - _Emptied by action_: user deleted everything → confirm-and-undo
      context, restore affordance.
    - _Can't load / no access_: distinct from empty — error or permission
      state, not a "nothing here" (that lies about what happened).
2. **One line of orientation + one action**: what would normally be here,
   why it isn't (briefly), and the button that fixes it. An empty state
   without an action is a dead end; with three actions it's a maze.
3. **Visual weight inversely proportional to frequency**: first-use empties
   can be illustrative; no-results should be quiet — the user is mid-task.
4. **Empty ≠ broken to the eye**: a blank region with a spinner-less
   silence reads as a crash. The empty state is a designed layout that
   fits where data will sit.
5. **Test the triggers**: delete all items, apply an impossible filter,
   visit as a fresh user — each trigger lands in its designed state
   (`snippets/react/empty-state.tsx`).

## Checkpoints

- Each emptiness class distinguished and designed with a next action.
- No-access and error not disguised as "no data".

## Done-when

- All four triggers verified in the running app, each showing its designed
  state with a working action.
