---
name: Skill: Debug a Memory Leak
description: Debug a Memory Leak — hands-on reference with concrete steps, evidence-first checks and a finish checklist.
---

# Skill: Debug a Memory Leak

## When to Use

- The app's memory usage grows unexpectedly over time.

## Steps

- Check for missing cleanup in `useEffect` — subscriptions, timers (`setInterval`/`setTimeout`), and event listeners not removed in the return function.
- Check for growing closures/caches that are never evicted (unbounded Maps/arrays accumulating over the app's lifetime).
- Use browser DevTools memory profiler (heap snapshots over time) to confirm which objects are accumulating before guessing.

## Checklist Before Finishing

- Heap snapshot confirms the leak is resolved after the fix.
