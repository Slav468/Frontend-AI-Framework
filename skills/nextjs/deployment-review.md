---
name: Deployment Review
description: Pre-ship audit of a Next.js app — env vars, build output, headers, ISR/cache correctness, error monitoring, runtime config — before the deploy happens, not
after.
tags:
  - nextjs
tier: extended
---

# Deployment Review

The gap between "works in dev" and "works in production" is a known list of
holes. Walk the list before shipping.

## When To Use

- First deploy of an app or a major config change (hosting, caching, env).
- Post-incident hardening of the deploy pipeline.

## What to check

- **Env vars**: every `process.env.X` read exists in the host's env config;
  server-only secrets not prefixed `NEXT_PUBLIC_` (grep for leaked keys);
  build-time vs runtime evaluation understood (values inlined into the
  client bundle can't be rotated).
- **Build output**: `next build` passes with types and lint — no disabling to
  "make CI green". Check what's static vs dynamic in the route table; a
  personalized page rendered statically is a real bug, not a note.
- **Caching/ISR**: revalidation windows match data freshness needs
  (`rules/frontend/nextjs-data-caching.md`); after a deploy, stale caches
  behave intentionally.
- **Headers & middleware**: security headers (CSP, HSTS, X-Frame-Options)
  present; redirects/rewrites verified; middleware doesn't run on assets
  (matcher scoped).
- **Failure surfaces**: error monitoring wired (Sentry or similar),
  `error.tsx`/`not-found.tsx` reachable, API 5xx rate alerts exist. Deploy
  day is the wrong day to discover no errors are being reported.
- **Rollback**: previous build redeployable in one command/step — verified,
  not assumed.
- **Post-deploy smoke**: one canary request per critical path (page render,
  API health, auth flow) after every deploy — the monitoring tells you what
  broke, the smoke test tells you *that* it broke within minutes, not the
  first complaint.

## Checkpoints

- Env audit clean; route table's static/dynamic matches intent.
- Monitoring + error boundaries live; rollback tested at least once.
- Post-deploy smoke covers each critical path and runs automatically.

## Done-when

- The checklist ran against the actual build (not dev), every finding is
  fixed or ticketed, and the first production error would be seen by the team.
