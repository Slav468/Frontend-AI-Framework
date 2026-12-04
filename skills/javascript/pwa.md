---
name: PWA
description: Progressive Web App essentials — service worker lifecycle, cache strategies per resource class, manifest and offline UX.
tier: extended
tags:
  - javascript
  - performance
---

# PWA

A PWA is installable and works offline. Both properties come from the service
worker + manifest pair, and both fail quietly when the update story is
missing.

## When To Use

- Making a web app installable/offline-capable: field tools, dashboards used
  on flaky networks, content sites with repeat visits. Not worth it for a
  one-off landing page.

## The mechanics that matter

- **Service worker lifecycle**: register on load
  (`navigator.serviceWorker.register('/sw.js')`); updates install in the
  background and need `skipWaiting()`/`clients.claim()` decisions — an app
  that never tells the user "update ready, reload?" ships stale code forever.
  Version the SW; changing any cached asset requires an SW byte change.
- **Cache strategies per resource class** (Cache API, not localStorage):
  - *App shell / fonts*: **cache-first** (precache at install, versioned).
  - *Static assets (hashed)*: **cache-first** with immutable headers.
  - *API GETs*: **stale-while-revalidate** or **network-first** with cache
    fallback — pick by freshness need; never cache non-GETs.
  - *Navigation requests*: **network-first** with cached shell fallback (the
    offline page).
- **Precache the offline essentials at install**: app shell, offline fallback
  route, critical assets — and cap the cache (old versions evicted in
  `activate`). Unbounded caches eventually break quota and staleness.
- **Manifest**: name, icons (192/512 + maskable), `start_url`, `display:
  standalone`, theme color — the install prompt requires it plus a registered
  SW with a fetch handler; handle `beforeinstallprompt` explicitly.
- **Offline UX**: every mutation path has an offline story — queue + replay
  (Background Sync where available) with explicit pending state, or an honest
  "offline, retry" error (see `skills/ui/empty-states`,
  `skills/api/error-normalization`).

## Rules

- SW covers only its origin scope; CORS/`OpaqueResponse` pitfalls respected
  (`cache.addAll` fails atomically — precache lists are curated).
- Authenticated API responses are not cached by default; if cached, they are
  per-user versioned and cleared on logout (`skills/security/secure-session`).
- SW errors are observable: log `error`/`message` events; a silently dead SW
  is a support ticket generator.
- Prefer Workbox for strategy plumbing, but every generated strategy is
  reviewed — defaults are not a correctness argument.

## Checkpoints

- Update flow: new SW detected → user prompted → reload applies; no
  infinite-stale deploys.
- Every fetch class has an explicit strategy; caches versioned and evicted.
- Manifest complete; install prompt handled; offline fallback route exists.
- Offline mutation UX designed (queue+replay or honest failure).

## Done-when

- The app installs, loads offline with a designed fallback page, updates
  reach users through a visible flow, caches are bounded and per-user data
  never leaks across sessions.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
