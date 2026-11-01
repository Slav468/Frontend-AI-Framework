---
name: Loading States
description: Design loading honestly — skeletons matching layout, per-region progress, button-level pending, stale-while-revalidate — so waiting is legible and nothing
jumps.
tags:
  - ui
tier: extended
---

# Loading States

Loading design is latency honesty: tell the user what's happening, where,
and for how long — without promising precision you don't have.

## When To Use

- Any async UI: initial page data, lazy sections, mutations, search.

## Method

1. **Match the mechanism to the wait**: <300ms show nothing (flicker is
   worse); 300ms–1s skeleton or inline indicator; >1s skeleton + optional
   progress. Infinite spinners for unknown durations are the honesty
   failure to avoid.
2. **Skeletons mirror the real layout** (`snippets/react/loading-state.tsx`):
   same boxes, same sizes — the skeleton-to-content swap must not shift
   layout (CLS). A generic spinner where a list will appear tells the user
   nothing.
3. **Localize the wait**: the section/button that's loading shows it, not
   the whole page. Button-level pending (spinner in the button, width
   stable) for mutations; per-region skeletons for sections.
4. **Stale-while-revalidate**: for refetches, show old data with a subtle
   refresh indicator instead of blanking — blanking a populated screen
   reads as data loss.
5. **Timeout and stuck handling**: what does the user see at 10s? A
   "taking longer than usual" message with a retry path beats eternal
   patience. Loaders without an escape hatch eventually become the UI.
6. **A11y**: `aria-busy`/live regions announce completion where the wait
   blocks interaction; skeletons hidden from screen readers (announce the
   loaded content, not the skeleton).

## Checkpoints

- Wait duration classes mapped to mechanisms; skeletons match layout (no
  swap shift).
- Stale data strategy defined; long-wait message + retry exists.

## Done-when

- Throttling the network and watching each wait shows the designed
  mechanism, no layout shift on swap, and >10s waits surface the
  long-wait state.
