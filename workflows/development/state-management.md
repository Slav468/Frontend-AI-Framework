---
name: State Management
type: workflow
category: development
---

# State Management

## When to use

- A view's state is getting tangled (prop drilling, duplicated sync state,
  scattered `isLoading`/`error`) and needs a deliberate structure.

## Category specifics

- Walk the state ladder upward from the bottom: local `useState` → lifted to
  the nearest shared parent → context (read-heavy, write-rare) → URL state for
  shareable filters/tabs/pagination → server-state library for remote data.
  A global store is the last resort, not the default.
- One source of truth per piece of data; derive everything else in render.
- Complex transitions (can't-submit-while-loading) belong in a reducer or
  state machine, not a boolean pile.

## Done-when

- Each piece of state lives at the lowest sufficient tier, nothing is
  duplicated or derived by hand, and the view's async states come from one
  documented place.
