# Next.js Data & Caching Rules

Caching and mutations in the App Router — every fetch states its freshness
intent; every mutation states what it invalidates.

## Fetch caching (App Router)

- Each `fetch`/data layer call declares its intent explicitly — "default"
  is not an intent:
    - static content: cached (`force-cache` / default in RSC) with a stated
      revalidation window;
    - personal/fresh data: `cache: 'no-store'` (or `no-store`-equivalent in
      the data layer used);
    - semi-static: `next: { revalidate: N }` (ISR) — the window is a decision,
      not a leftover.
- `revalidatePath`/`revalidateTag` after mutations: trace which cache keys a
  write affects and invalidate all of them; tag reads at fetch time
  (`next: { tags: ['posts'] }`) so invalidation is nameable.
- Streaming: wrap slow, non-critical sections in `<Suspense>` so the shell
  paints fast; `loading.tsx` for segment-level fallbacks. Never stream the
  primary SEO content behind a skeleton without a fallback plan.

## Server Actions & mutations

- Mutations run in Server Actions (`'use server'`), not client `fetch` to
  bespoke API routes, unless an external consumer needs the endpoint.
- Validate input inside the action (zod) — a Server Action is a public
  endpoint, its args are untrusted input.
- Return typed state (`{ ok, fieldErrors }`) for `useActionState` forms;
  redirect via `redirect()` only after side effects succeed.
- Optimistic updates via `useOptimistic` with reconciliation on the action's
  return; handle the failed case (rollback + visible error).

## Client data

- `router.refresh()` re-runs server fetches — use it after client-side
  mutations to resync RSC data; don't duplicate the same data in a client
  cache _and_ RSC without an invalidation story.

## Anti-patterns

- `cache: 'no-store'` everywhere "to be safe" — kills caching and SEO benefits.
- Mutating via `useEffect` + POST instead of a Server Action without a documented reason.
- Cached fetch of per-user data in a shared layer (data leaks across users).
