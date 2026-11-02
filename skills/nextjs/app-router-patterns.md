---
name: App Router Patterns
description: Advanced Next.js App Router patterns — streaming, parallel routes, intercepting routes, advanced data fetching, HTML streaming with async wrappers —
production-grade architecture.
tags:
  - nextjs
tier: extended
---

# App Router Patterns

Advanced App Router architecture beyond the basics: streaming, route types
(parallel/intercepting), and deliberate data-fetching strategies.

## When To Use

- Building multi-section pages that should stream independently.
- Modal-over-page / multi-pane layouts.
- Pages where fetch strategy (static vs ISR vs dynamic) is a real decision.

## Streaming & Suspense

- Split slow sections into `<Suspense>` boundaries so the shell paints fast
  (`loading.tsx` per segment that fetches).
- Co-locate `error.tsx` (client component with `reset`) at the same segment
  as its `loading.tsx`.
- Use parallel data fetching inside a Server Component:

```tsx
// ✅ Parallel — no waterfall
const [posts, profile] = await Promise.all([getPosts(), getProfile(userId)]);

// ❌ Sequential — each await blocks the next
const profile = await getProfile(userId);
const posts = await getPosts();
```

## Async Wrapper Components (HTML streaming)

- Wrap async Server Components in `<Suspense>` with a fallback so the shell
  streams immediately instead of waiting for the slowest section:

```tsx
<section>
    <Suspense fallback={<Skeleton count={3} />}>
        <RecentPosts />
    </Suspense>
</section>
```

- The async component returns JSX after `await` — the boundary gives the
  router a unit to stream independently.

## Parallel Routes

- Route groups with `@slot` render multiple sections on the same URL:
  `app/@feed/` + `app/@sidebar/page.tsx` become two independently
  streamable panes in `app/layout.tsx`:

```tsx
// app/layout.tsx
export default function DashboardLayout({
    feed,
    sidebar,
}: {
    feed: React.ReactNode;
    sidebar: React.ReactNode;
}) {
    return (
        <div className='dashboard'>
            <div>{feed}</div>
            <aside>{sidebar}</aside>
        </div>
    );
}
```

- Conditional rendering per route; `default.tsx` for unmatched parallel slot.

## Intercepting Routes

- `(.)`, `(..)`, `(..)(..)`, `(...)` prefixes intercept the URL to render a
  modal without changing the address the user sees.
- Use for login modals, image previews, quick-views; pair with parallel slot
  so the original route stays mounted underneath.

## ISR / Static / Dynamic Strategy

- **Static**: `generateStaticParams` + `force-static` — set of paths known.
- **ISR**: `fetch` with `{ next: { revalidate: 3600 } }` or
  `unstable_cache` revalidate — reasonable freshness, cheap reads.
- **Dynamic**: `cookies()`/`headers()`/`searchParams` opt a segment into
  dynamic rendering automatically; use `export const dynamic = 'force-dynamic'`
  deliberately, not by default.
- After a mutation, invalidate precisely: `revalidatePath(path)` or
  `revalidateTag(tag)` — never `revalidatePath('/', 'layout')` by default
  (nukes the whole cache — see `rules/frontend/nextjs-data-caching.md`).

## Route Handlers & Server Actions

- Route handlers (`app/api/*/route.ts`) for external API parity; Server
  Actions (`'use server'`) for same-app mutations.
- Validate all action inputs server-side (zod) — an action is a public
  endpoint. Return structured results `{ ok, data?, error? }`.
- After success: `revalidatePath`/`revalidateTag`, then redirect (for page
  mutations) or return updated data.

## Middleware

- Edge/bun middleware for auth redirects, headers, geo-routing.
- Keep it thin — heavy logic moves to Server Components/route handlers.
- See `skills/nextjs/middleware` for the full pattern.

## Guardrails

- Default to Server Components; `'use client'` at low boundaries only.
- Don't wrap every block in Suspense — only genuinely slow independent
  sections (overhead without benefit).
- Keep exact latch: `cookies()`/`headers()` are dynamic — a statically
  generated page that reads them silently opts out of SSG (verify with
  `next build` output).
- Never pass functions/objects across RSC→Client boundary — serialize data.

## Checkpoints

- Each slow section has a Suspense/loading boundary; parallel fetches used.
- Parallel/intercepting routes applied for multi-pane/modal patterns.
- Fetch strategy per data type documented; invalidation precise.

## Done-when

- The page streams its shell fast, slow sections paint independently,
  modal/multi-pane layouts use route-level primitives, and cache
  invalidation is per-path/per-tag, not a full-cache reset.
