---
name: Create Pagination
description: Ship page-based or infinite navigation with URL-synced
    state, correct boundaries, and accessible loading feedback.
tags:
    - react
tier: extended
---

# Create Pagination

Let users move through large sets without full-load pain — controls
that disable correctly, state that survives refresh, loading that
announces itself.

## Purpose

Match the app's existing navigation pattern and harden the edges:
out-of-range pages, filter resets, scroll restore, assistive tech.

## When To Use

- A list/table exceeds one screen of results.
- Full-load hurts performance or buries the user.

## Method

1. **Follow the app pattern** — page-based vs infinite; consistency
   beats novelty for navigation controls.
2. **Harden page-based controls** — current/total/next/prev, disabled
   at edges; hide for single page; design the empty state.
3. **Sync state to the URL** — page, size, filters in the query so the
   view is shareable and survives refresh (unless privacy forbids).
4. **Build infinite accessibly** — IntersectionObserver + bottom loader +
   explicit "load more" fallback; announce loading and list end.
5. **Guard the edges** — reset to page 1 on filter/sort change; respect
   server page-size limits; restore scroll on back-navigation.
6. **Defeat the race** — fast prev/next sends overlapping requests whose
   stale response can land last: abort the in-flight page fetch
   (`AbortController`) or key the query by page so only the latest answer
   renders; flip pages twice quickly as the proof.

## Checkpoints

- Out-of-range page after filter change never shows an empty trap.
- Keyboard and screen-reader users can reach every page and the end.
- Back-navigation returns to the previous scroll position.
- Rapid page flips never flash stale rows — latest request wins.

## Done-when

- Boundaries disable correctly, URL state restores the view, loading
  feedback covers every fetch.
