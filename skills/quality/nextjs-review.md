---
name: Next.js Review
description: Review Next.js changes for framework correctness — server/client boundaries, caching semantics, metadata, route handlers — the bugs dev mode hides.
tier: extended
tags:
    - quality
    - nextjs
---

# Nextjs Review

Review Next.js changes for the bugs that only exist in production: caching
that serves the wrong user, client/server boundary mistakes, missing
metadata. Dev mode hides all of them.

## When To Use

- Reviewing any changeset under `app/**`, `next.config.*`, or middleware.

## What to check

- **Server/client boundary**: `"use client"` only where needed (state,
  effects, browser APIs); server components not importing client-only libs;
  props crossing the boundary serializable — functions passed down are a
  finding unless render-prop-legal.
- **Caching semantics**: fetch/query caches with user-specific data must be
  dynamic (`cookies()`/`auth()` usage) — statically cached personalized data
  is a security-adjacent bug; `revalidate` windows match data freshness.
  Route handlers: correct dynamic/static classification.
- **Data flow**: no fetch in client components that should be server-side;
  server actions / handlers validate input and check auth (reachable by
  curl); secrets only in server scope.
- **Navigation & metadata**: new routes have metadata (title/OG),
  `not-found`/`error` boundaries at sensible segments, layouts don't
  re-mount on nav.
- **next.config**: image hosts configured, redirects/headers intentional,
  no risky flags enabled to silence warnings.

## Report format

- `file:line` — severity — the production symptom (wrong data shown, slow
  route, leak) — fix. Mark "verify in production build" for cache issues.

## Checkpoints

- Server/client boundary and cache classification correct per route.
- Handlers/actions validated + authed; metadata/boundaries present.

## Done-when

- Findings name the production behavior each would cause, and cache-sensitive
  ones include a step to verify against the production build.
