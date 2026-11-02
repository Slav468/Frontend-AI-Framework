---
name: Render Optimization
description: Fix actual re-render cost found in the React Profiler — memo at proven hot spots, keys and identity fixes first, memoization last.
tags:
    - optimization
    - react
---

# Render Optimization

Memoization without a profiler is decoration. Find the component that
actually re-renders too much or too expensively, fix the cause, and only
then reach for memo.

## When To Use

- Typing/scrolling feels janky; React DevTools Profiler shows wide render
  storms on small interactions.

## Method

1. **Profile first**: record the slow interaction in the Profiler
   (`rules/frontend/performance.md`). Identify: which components re-render,
   how often, how long. The fix depends on which of the three is wrong.
2. **Fix identity at the source**: inline object/array/function props
   recreated per render defeat memo everywhere — stabilize at the parent
   (move constant objects out, `useCallback` only props passed to memo'd
   children or listed in effect deps).
3. **State colocation**: state that re-renders half the page on each
   keystroke belongs in a smaller component (or a store selector). Move the
   state down or the subscription narrower before memoizing anything.
4. **Keys and lists**: index keys on reorderable lists cause full subtree
   re-renders and state bugs; virtualize lists beyond a few hundred rows.
5. **Memo last, with proof**: `React.memo`/`useMemo` on the profiler-verified
   hot spot, then re-profile to confirm the win. Every memo is a contract
   you now maintain — unearned memo is negative value.
6. **Committee of one for context**: a context value recreated per render
   re-renders every consumer regardless of memo — split the context or
   stabilize the value at the source before touching child memos.

## Checkpoints

- Before/after Profiler recordings for the targeted interaction.
- Identity fixes and state colocation applied before memoization.
- Context values (if any) stabilized at the provider, not patched in children.

## Done-when

- The interaction's render time/count measurably dropped (numbers recorded),
  and no memo was added without a profiler-proven reason.
