---
name: Debug React
description: Systematically debug React-specific failures — stale closures, effect loops, state mysteries, hydration mismatches — with the profiler/components tree, not
guesswork.
tags:
  - react
  - debugging
tier: extended
---

# Debug React

React bugs hide behind "it should re-render but doesn't" or "it re-renders
but shows old data". Use the tools that see the tree, not console.log luck.

## When To Use

- A component shows stale data, re-renders unexpectedly, or an effect fires
  wrong.
- Hydration mismatch or "setState on unmounted component" appears.

## Method

1. **See the renders**: React DevTools Profiler / "highlight updates" —
   confirm _whether_ the expected render happens before theorizing. Half of
   React bugs die at this step (it renders fine, the data is wrong — that's
   a different bug).
2. **Stale closure suspects**: effect/callback reading state without listing
   it in deps; `[]` deps capturing initial props; timers/observers created
   once holding old state. Fix with deps, functional updates, or refs for
   latest-value.
3. **Effect loop suspects**: effect setState of an object recreated every
   render (deps change every render → loop); derive instead of sync; check
   the network tab for the refetch storm.
4. **State mystery**: log in the reducer/updater (one place), not in render;
   check for state duplicated from props or two sources of truth fighting.
5. **Hydration mismatch**: read the actual diff in the error — usually
   Date/random/locale rendering, invalid nesting (`<p>` in `<p>`), or
   server/client conditional on window. Make the divergent part
   client-only (`useEffect`-set) deliberately.
6. **Keep the fix lesson**: record root cause per `debugging/debug-explainer`
   — React bugs recur in new costumes.

## Checkpoints

- Profiler/tree evidence collected before fixes; cause identified, not guessed.
- **useLayoutEffect**: considered only after useEffect proven insufficient; DOM measurements done synchronously before paint.
- **useSyncExternalStore**: for concurrent mode safety; prevents Tearing; use when subscribing to browser APIs (window.innerWidth, etc.).
- **useEffect race condition**: cleanup function with `ignore` flag prevents processing responses from unmounted component; anti-pattern: missing cleanup →
  setState-after-unmount warnings.

## Done-when

- Profiler/tree evidence collected before fixes; cause identified, not guessed.
- Fix at the cause (deps/derive/colocate), not a `useEffect` band-aid.

- The symptom is gone, the root cause is stated with evidence, and a
  regression guard (test or lint rule like exhaustive-deps) is in place.
