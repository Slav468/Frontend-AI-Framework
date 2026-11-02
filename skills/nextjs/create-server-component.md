---
name: Create Server Component
description: Build a Next.js server component that fetches and renders data on the server with correct caching, streaming boundaries and zero client JS where possible.
tags:
    - nextjs
tier: extended
---

# Create Server Component

Render data-driven UI on the server: no `'use client'`, no client JS, data
fetched close to the component that uses it. Scaffold from
`templates/nextjs/server-component.md`.

## When To Use

- A component renders data (DB, API, CMS) and needs no interactivity.
- A page/route body, or a section of it that can stream independently.

## Rendering & data

- Default to a server component. Add `'use client'` **only** at leaf components
  that genuinely need state/effects/browser APIs — never at the data-fetching
  parent just to "make it work".
- Fetch where you render. One component, one responsibility: don't hoist all
  queries to the page and prop-drill; don't fan out duplicate requests either.
- Pass **serializable props only** down to client children: plain objects,
  strings, numbers. Functions, class instances and Dates need serialization or
  must be replaced by IDs + client-side hooks.

## Caching & revalidation

- Choose the fetch caching model deliberately: static (default), `revalidate`
  (ISR) or `no-store` for request-fresh data. State the choice; don't rely on
  defaults you didn't check.
- Wrap sections that load independently in `<Suspense>` with a meaningful
  skeleton so a slow query streams instead of blocking the route.

## Errors & loading

- Every data-fetching component has an error path: local `try/catch` +
  `error.tsx` boundary, or propagate to the route boundary deliberately.
- Empty data is a designed state (empty UI), not a crash or blank area.

## Checkpoints

- No `'use client'` in the component; client children get serializable props.
- Caching model explicit; slow data wrapped in `<Suspense>`.
- Error and empty states exist and render sensibly.

## Done-when

- Component renders on the server with zero client JS of its own; build passes;
  error/empty states verified; caching choice documented in the diff or context.
