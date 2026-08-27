---
name: Skill: Optimize Unnecessary Re-renders
description: Skill reference for: **Skill: Optimize Unnecessary Re-renders**.
---

# Skill: Optimize Unnecessary Re-renders

Skill reference for: **Skill: Optimize Unnecessary Re-renders**.

## When to Use

- A component/tree is re-rendering more than necessary, causing jank.

## Steps

- Profile first (React DevTools Profiler) to confirm which components re-render and how often — don't optimize blind.
- Check for inline object/array/function literals passed as props to memoized children; hoist or memoize them.
- Check context value objects are memoized if consumers are wrapped in `React.memo`.
- Split large components so that state changes only re-render the smallest necessary subtree.
- Use `React.memo`/`useMemo`/`useCallback` only where profiling shows an actual cost — don't apply blindly everywhere.

## Checklist Before Finishing

- Profiler shows measurable reduction in re-renders/render time.
- No correctness regressions introduced by memoization (stale closures).
