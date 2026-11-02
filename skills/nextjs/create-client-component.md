---
name: Create Client Component
description: Build a Next.js client component with the smallest possible client boundary — interactivity isolated in leaves, server data passed as serializable props.
tags:
    - nextjs
tier: extended
---

# Create Client Component

Create an interactive island: the smallest client component that provides the
needed interactivity, everything around it staying on the server. Scaffold
from `templates/nextjs/client-component.md`.

## When To Use

- A part of the UI needs state, effects, event handlers, browser APIs
  (localStorage, IntersectionObserver), or imperative libraries.

## Boundary discipline

- `'use client'` marks a **boundary**, not a file-type: everything imported
  below it ships to the browser. Push the directive as deep as possible —
  prefer a leaf `<InteractivePart>` over marking the whole page.
- Server components **cannot** be imported into client components. If a client
  component needs server-rendered children, pass them via `children` /
  render props from the server side.
- Props crossing the boundary must be serializable; pass IDs/callback-free
  data and re-fetch or derive on the client where needed.

## Interactivity patterns

- Local state (`useState`/`useReducer`) by default; global store only when the
  state is genuinely shared across distant trees — check existing project
  state management before adding one.
- Effects for **synchronization with external systems**, not for deriving
  render data; no effect that just mirrors props to state.
- Hydration-safe rendering: no `typeof window` branches that differ between
  server and first client render; use `useSyncExternalStore` or mounted-gate
  only for genuinely browser-only data.

## Checkpoints

- Smallest possible client subtree; server content passed as `children` where
  possible; props serializable.
- No state duplication, no derive-in-effect, hydration-safe output.
- Bundle impact considered: heavy libs only inside client components that
  need them; consider dynamic `next/dynamic` import for large widgets.

## Done-when

- Interactive behavior works with keyboard + screen reader; build passes; the
  client boundary is the smallest subtree that could do the job.
