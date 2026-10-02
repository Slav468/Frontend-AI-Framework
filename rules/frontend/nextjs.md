# Next.js Rules

Conventions for the Next.js App Router.

## Server vs Client Components

- Default to Server Components; add `'use client'` only where interactivity/browser APIs are actually needed.
- Push `'use client'` boundaries as low/leaf as possible instead of marking whole trees client-side.
- Props crossing the boundary must be serializable; pass functions only to client components, never the reverse (server → client function props are a finding — pass
  Server Action references instead).

## Data Fetching

- Fetch data in Server Components/route handlers, not in `useEffect` on the client, unless it's user-triggered.
- Use Next's caching/revalidation options deliberately — don't leave fetches at default caching without considering staleness. See
  `rules/frontend/nextjs-data-caching.md`.

## Rendering & streaming

- Wrap slow independent sections in `<Suspense>` (shell paints fast); co-locate `loading.tsx` per segment that fetches; `error.tsx` must be a client component with a
  reset affordance.
- Parallel data fetching with `Promise.all` (or `unstable_noStore` awareness) — sequential awaits in RSCs serialize the render.

## Routing

- Use route groups `(group)` to organize without affecting the URL.
- Parallel/intercepting routes for multi-pane and modal-over-page patterns — not nested state hacks.
- Co-locate `loading.tsx` and `error.tsx` for every route segment that fetches data.

## Metadata & SEO

- Export `metadata` (or `generateMetadata`) per route instead of manually injecting `<head>` tags.
- Dynamic metadata from data is async (`generateMetadata`); static imports of `opengraph-image` where possible.

## Server Actions & mutations

- Forms post to Server Actions with `useActionState`; actions validate input server-side (zod) — the action is a public endpoint.
- After a successful mutation, invalidate affected caches (`revalidatePath`/`revalidateTag`) — see `rules/frontend/nextjs-data-caching.md`.

## Environment

- Secrets only in server scope (`process.env` in RSC/actions); `NEXT_PUBLIC_` is public by definition — never a server secret.
