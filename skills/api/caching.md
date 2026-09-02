---
name: Skill: Implement API-Layer Caching
description: Implement API-Layer Caching — hands-on reference with concrete steps, evidence-first checks and a finish checklist.
tier: core
---

# Skill: Implement API-Layer Caching

## When to Use

- Reducing redundant network requests for data that doesn't need to be refetched every time.

## Steps

- Use the project's data-fetching library's caching (React Query/SWR) rather than hand-rolled cache objects, when available.
- Set cache/staleness times based on how often the underlying data actually changes.
- Invalidate the specific cached query after a related mutation, rather than clearing the entire cache.

## Checklist Before Finishing

- Stale data isn't shown longer than the business need allows.
- Mutations correctly invalidate the data they affect.
