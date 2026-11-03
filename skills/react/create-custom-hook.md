---
name: Create Custom Hook
description: Extract a reusable custom hook with a typed, minimal API — correct cleanup, referentially stable returns and no hidden state duplication.
tags:
  - react
tier: extended
---

# Create Custom Hook

Turn repeated stateful logic into a hook with a small, typed, predictable
API — without changing component behavior. Scaffold from
`templates/react/custom-hook.md`.

## When To Use

- The same state+effect pattern appears in 2+ components (fetch, debounce,
  interval, media query, keyboard shortcuts, visibility).
- A component's logic grew tangled and a hook is the clean seam.

## API design

- Name it `useX`; parameters are the minimal inputs, return value is a typed
  tuple for 1–2 values, object otherwise. Document the contract in the type,
  not a comment: discriminated states (`{ status: "loading" } | { status:
  "success", data }`) beat boolean pairs (`{ loading, data, error }`) where
  states are mutually exclusive.

- Return **referentially stable** values: `useCallback`/`useMemo` for returned
  functions/objects so consumers can safely put them in deps.

## Correctness

- Every effect cleans up: timers cleared, listeners/observers removed,
  in-flight async ignored via `AbortController`/flag after unmount — no
  setState-after-unmount warnings.
- Respect the Rules of Hooks — no conditional calls, no hooks in loops or
  callbacks. If you need conditional behavior, branch _inside_ the hook.
- Don't sync props into state with an effect ("derived state" bug); derive in
  render or restructure. If a "self" state must reset on a prop change, use a
  key on the consumer or compare-with-previous pattern deliberately.

## Discipline

- One hook, one concern — a `useUserWithDebounceAndFocus` is two hooks.
- Don't extract a hook used exactly once "for cleanliness" if it hides a
  simple linear flow; hooks are for **reuse** or **seams**, not ceremony.
- Place per project convention (`hooks/`, `use*.ts`); no cross-import cycles.

## Checkpoints

- Typed API with stable returns; mutually exclusive states modeled as unions.
- All effects clean up; no setState-after-unmount; rules of hooks hold.
- Reused in ≥2 places or justified as a seam; no derived-state-in-effect.

## Done-when

- Consumers work unchanged-or-simpler; lint (react-hooks) clean; behavior
  verified in the app including unmount mid-flight.
