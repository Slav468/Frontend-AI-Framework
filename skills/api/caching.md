---
name: Skill: Implement API-Layer Caching
description: Cache API responses with correct keys, TTLs, and
  invalidation so repeat views are instant without serving stale data.
tier: extended
tags:
  - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
anti-patterns:
---

# Implement API-Layer Caching

Serve repeat reads from cache with explicit freshness rules, so the UI
stays instant while mutations keep every entry truthful.

## Purpose

Cut redundant network traffic for data that does not change on every
render, without ever showing one user's data to another or hiding a
mutation behind a stale entry.

## When To Use

- A list/detail view refetches the same endpoint on mount, tab switch,
  or back-navigation.
- Filters, pages, or locale variants collide on one key or miss caching
  entirely.

## Method

1. **Use the platform cache** — React Query / SWR / Next.js fetch cache,
   never a hand-rolled `Map`. It owns dedupe, GC, and revalidation.
2. **Key by every varying input** — filters, page, page size, locale,
   user id. Two views with different params must never share an entry.
3. **Set TTL from business tolerance** — static reference: minutes;
   user feed: seconds; prices/permissions: shortest acceptable window.
4. **Invalidate surgically** — after a mutation, invalidate exactly the
   affected query keys, never `clear()` the whole cache.
5. **Prefetch the likely next step** — hover/viewport prefetch for the
   next page or detail view, capped to avoid request storms.
6. **Update before you invalidate** — when the mutation returns the new
   entity, write it into the affected entries (or mark them stale with a
   refetch) instead of waiting for a full refetch cycle; the list that
   still shows the deleted row for a second is a staleness-window bug.

## Checkpoints

- Cache keys include every parameter that changes the response.
- Identity scope is part of the key for user-specific data.
- Each mutation maps to the query keys it invalidates.
- Mutation results update or flag entries immediately, not on next visit.

## Done-when

- Repeat navigation serves cache instantly; mutations surface fresh
  data with no full-cache clear or cross-user leak.
