# Next.js Rules

Conventions for the Next.js App Router.

## Server vs Client Components

- Default to Server Components; add `'use client'` only where interactivity/browser APIs are actually needed.
- Push `'use client'` boundaries as low/leaf as possible instead of marking whole trees client-side.

## Data Fetching

- Fetch data in Server Components/route handlers, not in `useEffect` on the client, unless it's user-triggered.
- Use Next's caching/revalidation options deliberately — don't leave fetches at default caching without considering staleness.

## Routing

- Use route groups `(group)` to organize without affecting the URL.
- Co-locate `loading.tsx` and `error.tsx` for every route segment that fetches data.

## Metadata & SEO

- Export `metadata` (or `generateMetadata`) per route instead of manually injecting `<head>` tags.
