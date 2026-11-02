---
name: Optimize Rendering
description: Eliminate proven render waste in React — measure with the Profiler, stabilize identities, colocate state, virtualize lists, memo only what earned it.
tags:
    - react
    - optimization
tier: extended
---

# Optimize Rendering

Slow React UIs are measured into fast ones. The Profiler tells you which
component, how often, how expensive — the fix follows from which number is
wrong.

## When To Use

- A measurable jank: typing lag, scroll stutter, slow tab switches.

## Compiler note

If the React Compiler is enabled (React 19 stable path, `babel-plugin-react-compiler`
in the build), automatic memoization already covers most hand-written
`React.memo`/`useCallback`/`useMemo`. Treat manual memo as the exception, not
the default: keep it for non-compiled boundaries (third-party components,
store values, libs relying on referential equality) and for profiler-proven
spots the compiler misses. Adding manual memo on top of the compiler adds
overhead without a receipt — measure first.

## Method

1. **Record the baseline**: Profiler trace of the slow interaction (render
   durations, commit counts). The fix differs for "renders too often" vs
   "renders are expensive" vs "renders too much at once".
2. **Too often** → stabilize inputs: inline objects/arrays/functions
   recreated per render defeat memo — hoist constants, memoize the passed
   props; narrow store/context subscriptions so unrelated updates skip.
3. **Too expensive** → shrink the tree: virtualize long lists (windowing
   for 100+ rows), defer heavy subtrees (`startTransition`, `useDeferredValue`
   for non-urgent updates), split giant components.
4. **State placement**: high-frequency state (input values, hover) lives in
   the smallest subtree; lifting it to a page-level provider makes every
   keystroke a page render.
5. **Memo with receipts**: `React.memo`/`useMemo` only on profiler-proven
   spots, re-profile after; remove memo that no longer earns its contract.
6. **Re-measure**: after/numbers recorded (`rules/frontend/performance.md`);
   interaction latency or render count must show the improvement.

## Checkpoints

- Baseline + after Profiler recordings; fix matched to the measured cause.
- No speculative memoization added.
- **useTransition**: urgent vs non-urgent update separation verified; `startTransition` wraps heavy state updates.
- **useDeferredValue**: non-urgent values deferred; memoized child components show improved latency.
- **useCallback/useMemo**: memoization only on profiler-proven spots; never memoize primitive `a + b` computations.

## Done-when

- The targeted interaction's render count/duration measurably dropped and
  the numbers are recorded next to the change.
