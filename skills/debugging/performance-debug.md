---
name: Skill: Debug a Performance Issue
description: Skill reference for: **Skill: Debug a Performance Issue**.
---

# Skill: Debug a Performance Issue

Skill reference for: **Skill: Debug a Performance Issue**.

## When to Use

- The app or a specific interaction feels slow.

## Steps

- Profile first (browser Performance tab / React DevTools Profiler / Lighthouse) — identify the actual bottleneck before optimizing anything.
- Distinguish load-time performance (bundle size, initial fetch) from runtime performance (re-renders, expensive computations).
- Fix the biggest measured bottleneck first; re-profile after each fix to confirm impact before moving to the next.

## Checklist Before Finishing

- Improvement is confirmed with a before/after measurement, not just assumed.
