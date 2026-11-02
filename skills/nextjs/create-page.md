---
name: Create Page
description: Build a Next.js route (page/layout) with deliberate rendering model, correct data fetching, streaming boundaries and route-level error/SEO handling.
tags:
    - nextjs
tier: extended
---

# Create Page

Create or restructure a route with the right rendering and data model for its
content — not the default that happens to work.

## When To Use

- Adding a page/layout/route handler; changing how a route renders or loads.
- A route is slow, hydrating too much, or mis-cached.

## Choose the rendering model deliberately

- Marketing/content pages: static (SSG) or ISR; dashboards: dynamic SSR;
  genuinely per-request data: dynamic with `no-store`. State the choice.
- Prefer static + client islands over full SSR when the interactivity is
  small; prefer streaming (`<Suspense>` + async components) over blocking the
  whole route on one slow query.

## Route anatomy

- `layout.tsx` for shared chrome (nav, footer, providers) — never re-fetched
  per navigation; `page.tsx` for route content.
- `loading.tsx` for instant navigation feedback; `error.tsx` (client) for
  failures; `not-found.tsx` for missing resources. All three exist where they
  make sense — a bare `page.tsx` with no error boundary is incomplete.
- Route handlers (`route.ts`): validate input, return proper status codes,
  never proxy secrets through them.

## Data & params

- Params/searchParams are **async** (promises) in modern Next.js — `await`
  them; typing them sync is a classic build-breaking mistake.
- Keyed revalidation: mutate after write (`revalidatePath`/`revalidateTag`),
  so lists don't show stale data after create/update/delete.

## Checkpoints

- Rendering model explicit and matches content type; slow data streams.
- loading/error/not-found boundaries present; params awaited.
- Metadata per page (see `nextjs/seo`); no over-blocking client providers.

## Done-when

- Route builds, renders correct content, streams on slow data, survives an
  error without crashing the layout, and navigates without layout refetch.
