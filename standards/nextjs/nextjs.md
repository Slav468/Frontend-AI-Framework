# Next.js Standard

Verifiable conventions for Next.js projects (App Router unless stated). Covers
routing, rendering, data fetching, caching and SEO defaults.

## Requirements

1. **Rendering model.** Default to Server Components. Add `'use client'` only for
   interactivity, state, effects or browser-only APIs. Document the split in the
   page/feature README.
2. **Routing.** App Router: colocated files (`page.tsx`, `layout.tsx`,
   `loading.tsx`, `error.tsx`, `not-found.tsx`, `route.ts`). Route handlers are
   for API/boundary work, not business logic.
3. **Data fetching.** Fetch at the server where possible; use the route model —
   static (`generateStaticParams`) for known-stable data, ISR (`revalidate`)
   where freshness with caching is needed, dynamic for user-specific data.
   Pass props down, don't fetch client-side data already fetched on the server.
4. **Caching.** Prefer `fetch` cache semantics of the installed Next version;
   invalidate narrowly (`revalidatePath`/`revalidateTag`) — avoid `router.refresh()`
   and full-cache clears as a habit.
5. **Server/Client boundary.** A client component must not import server-only
   modules. Keep client boundaries deep and small; lift data fetching to the
   server component.
6. **SEO defaults.** Every public route provides metadata (title, description,
   `openGraph`), canonical, sitemap and `robots` as relevant. Do **not** put
   metadata in client components.
7. **Loading/error semantics.** `loading.tsx` (or Suspense fallback) for streams;
   `error.tsx` with a reset action; `not-found.tsx` for 404s. No blank/broken
   intermediate states.

## Verification

- `npm run build` passes; routes render server-side correctly.
- Page audit: metadata present, no Client Components above the fold without need.
- `next lint` (or ESLint config) passes.

See `rules/frontend/nextjs.md`, skills `nextjs/create-page`,
`nextjs/create-server-component`, `nextjs/create-client-component`,
standards `seo/seo`.
