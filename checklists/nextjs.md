# Checklist: Next.js

Next.js App Router checklist. The bugs dev mode hides are the ones to check
(details: `rules/frontend/nextjs.md`, `rules/frontend/nextjs-data-caching.md`,
`skills/quality/nextjs-review`).

## Server/client boundary

- [ ] Server Components by default; `'use client'` scoped to the smallest
      interactive leaf, not the page.
- [ ] Nothing client-only (browser APIs, window) executes at module scope of
      a server-rendered file.
- [ ] Props crossing the server→client boundary are serializable — no
      functions/classes passed down.

## Caching & data

- [ ] Caching intent explicit per route: which data is static, which is
      dynamic, revalidate windows match freshness needs.
- [ ] User-specific (personalized/authed) data is NOT statically cached —
      verify against the production build, dev renders everything dynamic.
- [ ] No fetch in client components that belongs server-side; secrets and
      tokens only in server scope.

## Routes & metadata

- [ ] `loading.tsx`/`error.tsx`/`not-found.tsx` present at the segments
      where recovery makes sense; `generateMetadata` per route with real
      title/description/OG.
- [ ] Route handlers: schema-validated input, auth checked, truthful status
      codes, no internal errors leaked; caching classification deliberate.
- [ ] Middleware matcher scoped (no static assets), no heavy work per
      request, redirect matrix loop-free.

## Config & deploy

- [ ] `next.config`: image remote hosts configured, redirects intentional,
      no flags enabled to silence warnings.
- [ ] `NEXT_PUBLIC_` audit: nothing server-only exposed; env vars exist for
      the target environment.
- [ ] Verified against `next build` output (route table static/dynamic
      matches intent), not the dev server.
