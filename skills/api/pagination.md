---
name: Pagination
description: Implement list pagination end-to-end — URL-driven page state, stable sorting, correct totals/edges, and back-button behavior that shows the same page.
tier: extended
tags:
    - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/react-query.yml]
anti-patterns:
---

# Pagination

Make long lists navigable: page state lives in the URL, requests are
predictable, and edges (empty page, last page, stale totals) behave.

## When To Use

- A list endpoint gains pagination or an existing list misbehaves on
  navigation/back/refresh.

## Method

1. **Page state in the URL** (`?page=3&sort=date` — `snippets/api/query-string.ts`):
   refresh, share and back must land on the same view. State only in component
   state is the bug this skill exists to prevent.
2. **Request shape is explicit**: page/limit or cursor, sort field + direction,
   filters serialized consistently. Client and server must agree on "page 0 vs
   page 1" — off-by-one here shows as duplicated first rows.
3. **Trust the server's metadata for edges**: `total`, `hasNext`, `pageCount`
   from the response drive the controls. Computing "has next" by
   `items.length === limit` breaks when the last page is exactly full.
4. **Out-of-range pages**: after deleting the last row of the last page,
   `page=7` returns empty — clamp back to the highest valid page instead of
   rendering an empty state that looks like "no data".
5. **Consistency under mutation**: deleting an item mid-list shouldn't shift
   other rows' identities — stable keys from the server, not indexes.
   Prefetch the next page when the control is hovered/visible if the API is cheap.
6. **Keyset over offset for large or live sets**: offset pagination skips or
   repeats rows when data changes mid-scroll; a keyset cursor (last seen
   sort key) stays stable. Offsets only for small, static, jump-to-page lists.
7. **Don't pay for exact counts on huge tables**: a per-request COUNT is the
   most expensive part of a paginated endpoint — estimate, cap, or compute
   async and let the controls work from `hasNext` alone.

## Checkpoints

- URL is the single source for page/sort/filter; back returns the same page.
- Edge pages (first, last, empty, out-of-range) verified, not just page 1.
- Server metadata drives the controls; no `items.length` heuristics.
- Deep/large lists use keyset cursors; totals are cheap or deferred.

## Done-when

- Deep-linking to a page, refreshing and browser-back all show the same data
  in the running app; empty and out-of-range cases render designed states.
