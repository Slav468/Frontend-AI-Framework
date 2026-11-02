---
name: Infinite Query
description: Implement infinite scroll / load-more data — cursor pages, sentinel triggering, dedup, back/forward cache correctness and scroll restoration.
tier: extended
tags:
    - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/react-query.yml]
anti-patterns:
---

# Infinite Query

Append pages of data as the user scrolls (or clicks "load more") without
duplicates, gaps, or a memory leak of unbounded DOM.

## When To Use

- A feed, log, or list grows unboundedly and pagination links are wrong UX.
- The backend exposes cursor/offset pages and the client must stitch them.

## Method

1. **Prefer cursor over offset** when the backend offers it: offset pages
   shift when rows insert concurrently (duplicates/skips); cursors don't.
   With offset, sort by a stable column and say so.
2. **Trigger via sentinel + IntersectionObserver** (`rootMargin` prefetch),
   or an explicit "Load more" button when scroll hijacking is unwanted.
   Guard the sentinel: one in-flight fetch at a time; observer events during
   fetch are ignored, not queued as requests.
3. **Pages are a cache, not an array appended to state**: use the project
   query layer's infinite mode (TanStack Query `useInfiniteQuery`) so pages
   dedupe, retry per page, and refetch coherently.
4. **Design the ends**: initial loading (skeleton), a page loading (inline
   indicator at list bottom), exhausted ("no more" state), page error
   (retry button — not a toast and dead list).
5. **Bound the DOM**: at thousands of items, virtualize the merged list;
   infinite append without virtualization is a guaranteed jank report.
6. **Filter/sort changes reset the pages**: the page cache key includes
   every query input (filters, sort, search); appending pages from the old
   key after a change is how duplicates sneak back in.
7. **Restore position on back**: returning to a partly-scrolled feed shows
   the same scroll position (query cache or history restoration), not a
   jump to the top.

## Checkpoints

- Cursor/page token managed by the query layer; no manual dedup hacks.
- Concurrent-trigger guard exists; errors are per-page recoverable.
- Exhausted and error states designed; memory bounded for long sessions.
- Page cache keyed by full query inputs; back-navigation keeps scroll.

## Done-when

- Scrolling (or load-more) fetches pages in order with no duplicates in the
  running app, and network tab shows exactly one request per trigger.
