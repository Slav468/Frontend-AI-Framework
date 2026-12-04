---
name: Vue SSR and Nuxt
description: Server-side rendering for Vue — SSR/SSG/CSR choice, Nuxt file routing, hydration-safe components, data fetching and caching.
tier: extended
tags:
  - vue
  - nextjs
---

# Vue SSR and Nuxt

SSR is a performance/SEO tool with a hydration tax. Choose the rendering mode
per route, keep components hydration-safe, and let the framework own the
server pieces.

## When To Use

- Building or reviewing a Vue app that renders on the server (Nuxt or custom
  SSR), choosing SSR vs SSG vs CSR, or debugging hydration issues.

## Mode choice per route

- **SSG** (`nuxt generate`, `prerender`) for content that changes at
  deploy-time — docs, marketing, landing pages. Cheapest to serve, best TTFB.
- **SSR** for personalized/SEO-relevant pages with frequently changing data —
  dashboards' public surfaces, product pages.
- **CSR** (SPA mode) for authenticated app shells where SEO is irrelevant.
- Mixed apps set this per route (`routeRules` in Nuxt), not per project.

## Hydration discipline

- Server and client must render identical markup from identical state:
  no `Date.now()`, `Math.random()`, `window`/`document` access during render.
  Browser-only code goes in `onMounted` (client-only hooks) or
  `<ClientOnly>` with a designed server fallback.
- Hydration mismatch warnings are release blockers, not console noise.
- State serialization: server-fetched data reaches the client via payload
  (Nuxt `useFetch`/`useAsyncData`), never refetched blindly on hydration.

## Data fetching and caching

- `useAsyncData`/`useFetch` keys are unique and stable per request; payloads
  deduplicate by key.
- Page-level caching (CDN + server cache) states its invalidation rule —
  personalizable pages stay uncacheable or vary on the right header.
- Long SSR data flows block TTFB: cap awaited fetches per page, stream or
  defer the rest (see `skills/optimization/core-web-vitals`).

## Rules

- File-based routing: pages own meta/SEO (`useSeoMeta`); layouts own chrome.
- Error handling: `createError` + `error.vue`/route error pages designed, not
  default white screens (see `skills/ui/empty-states`).
- Server-only secrets stay in server runtime (`server/` routes, runtime
  config `server-only` keys) — never imported into client bundles
  (`skills/security/secure-session`).

## Checkpoints

- Rendering mode chosen per route and recorded.
- No SSR-unsafe render code (`window`, time/random, non-deterministic v-for
  ordering).
- Data fetched once on the server, reused at hydration; caching strategy
  explicit.

## Done-when

- Each route uses the cheapest correct rendering mode, hydration is
  mismatch-free, SEO metadata is per-page, and no server secret reaches the
  client bundle.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
