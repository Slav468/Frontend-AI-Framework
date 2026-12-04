---
name: Client Storage
description: Client-side storage beyond key-value — IndexedDB for structured data, quota and eviction, migrations and storage persistence.
tier: extended
tags:
  - javascript
  - performance
---

# Client Storage

IndexedDB is the browser's structured database: transactions, indexes,
cursors, hundreds of MB. localStorage is a 5MB string bag. Choosing wrong
shows up as jank and lost data.

## When To Use

- Large/structured/offline datasets: message history, document drafts, media
  caches, PWA data (`skills/javascript/pwa`). `localStorage` stays for small
  preferences and feature flags (with the read-validation rules of
  `skills/javascript/browser-apis`).

## The mechanics that matter

- **Database shape**: one DB per app, object stores per entity, keyPath
  explicit; indexes for every query filter — an unindexed IDB query is a
  full-scan cursor.
- **Transactions**: all reads/writes run inside transactions; a transaction
  that touches a missing store or throws rolls back atomically. Never await
  unrelated async work *inside* a transaction — IDB transactions auto-commit
  when the microtask queue drains.
- **Async wrapper**: raw IDB API is event-based — wrap in promises (or use
  `idb`), or the codebase grows callback soup that hides error paths.
- **Versioning/migrations**: schema changes bump the DB version and run in
  `onupgradeneeded`; migrations are additive, ordered and idempotent — a
  rolled-back old tab must still open the DB. Stored records carry a schema
  version; reads validate before use.
- **Eviction/quota**: `navigator.storage.estimate()` for usage; best-effort
  storage can be evicted under pressure — important datasets call
  `navigator.storage.persist()` and the app still handles
  `QuotaExceededError` gracefully (prune, LRU-evict, tell the user).
- **Private mode / unsupported**: feature-detect; Safari private mode quirks
  historically broke IDB — degrade to memory + honest notice.

## Rules

- No sensitive data (tokens, personal data) in client storage without a
  documented reason (`skills/security/client-data-protection`).
- Writes are batched (one transaction per logical change, not per record);
  large result sets use cursors, not `getAll` on a 100k-store.
- Cross-tab consistency: shared data uses BroadcastChannel/storage events or
  IDB versioning to avoid stale-tab overwrites (`skills/javascript/race-conditions`).

## Checkpoints

- Queries backed by indexes; transactions free of inner awaits.
- Migration path tested (upgrade, downgrade-open, fresh install).
- Quota/persist/eviction handled; sensitive data absent.

## Done-when

- Structured data lives in IndexedDB with indexed queries, promise-wrapped
  access, versioned migrations and an eviction story — and nothing large or
  sensitive is squeezed into localStorage.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
