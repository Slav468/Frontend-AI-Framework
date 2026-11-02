---
name: React Performance
description:
    Optimize React with the compiler in mind — measure first, let the React Compiler auto-memoize, reach for manual memoization, virtualization and
    code-splitting only where a profiler receipt proves they earn their keep.
tier: extended
tags:
    - react
    - performance
---

# React Performance

The compiler era flipped the default: memoize nothing manually until the
profiler names a hotspot. The senior bar: every optimization ships with a
before/after measurement, and none contradicts what the compiler already does.

## When To Use

- Interaction latency or render counts measured as a problem (not suspected).
- Reviewing PRs full of `useMemo`/`memo`, or long lists/heavy trees flagged.

## Method

1. **Profile before touching code**: React DevTools Profiler (record the
   interaction) or `performance` marks; read render counts and durations.
   Classify what the number says — _too often_ (unstable inputs, over-broad
   subscriptions), _too expensive_ (heavy work in render), _too much at once_
   (giant lists/trees). Different cause, different fix
   (`skills/react/optimize-rendering.md` has the full method).
2. **Let the React Compiler own memoization**: with the compiler engaged
   (`babel-plugin-react-compiler` in the build — verify it is), components and
   hooks are auto-memoized from their inputs; hand-written
   `useCallback`/`useMemo`/`memo` for your own code is mostly dead weight and
   can fight compiler batching. Keep manual memo only at non-compiled
   boundaries (third-party components), for profiler-proven hotspots where
   compiler output is insufficient, and for values passed into providers
   (context updates still re-render consumers).
   Do not memoize trivial work — `useMemo(() => a + b, [a, b])` is overhead,
   not optimization.
3. **Batch by default, `flushSync` rarely**: same-event `setState` calls
   batch automatically (React 18+); `flushSync` only with a measured need for
   synchronous DOM reads after the update.
4. **Virtualize long lists**: hundreds+ of rows get windowed with the
   project's library (TanStack Virtual's `useVirtualizer`, or react-window v2
   element API — not deprecated `react-virtualized` v1). Virtualization is a
   rendering strategy, so search/filter/scroll logic must work off the full
   data set, not just mounted rows.
5. **Code-split off the critical path**: `React.lazy` + `<Suspense>` for
   heavy components not needed for first paint, with a real skeleton
   fallback; keep above-the-fold essentials eager. Route-level splitting via
   the framework, component-level only where the bundle report names the
   weight (`skills/optimization/code-splitting.md`).
6. **Stable props at boundaries**: when hand-optimizing a boundary, pass the
   stable callback and let rows call it with an argument
   (`onToggle(item.id)`), not per-item arrow props at the call site — the
   latter creates a new reference every render and defeats the boundary.
   Hydration: `suppressHydrationWarning` only for intentionally
   server/client-different markup; prefer server components + streamed
   `<Suspense>` for slow read-only data (`skills/nextjs/app-router-patterns.md`).

## Checkpoints

- Compiler engagement confirmed before adding manual memo.
- Every optimization has profiler evidence attached to the change.
- Long lists virtualized; heavy off-path components lazy with skeletons.
- No per-item handler allocations defeating a memoized boundary.

## Done-when

- Before/after Profiler recordings show the target interaction's render
  count or duration measurably improved, and no unmeasured memo/`memo`
  noise remains in the diff.
