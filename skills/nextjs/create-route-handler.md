---
name: Create Route Handler
description: Build a Next.js route handler (route.ts) with input validation, correct status codes, auth checks and caching semantics — following
templates/nextjs/route-handler.md.
tags:
  - nextjs
tier: extended
---

# Create Route Handler

A `route.ts` is a public API endpoint: validate input, check auth, return
meaningful statuses, and know exactly how it's cached.

## When To Use

- A webhook, a proxy to a third party, or a BFF endpoint for the client is
  needed under `app/**/route.ts`.
- An existing handler returns 200 for everything or leaks errors.

## Method

1. **Start from `templates/nextjs/route-handler.md`.** Handler = boundary:
   parse and validate params/body with a schema before use; never trust
   `searchParams`/`JSON.parse` blindly. Invalid input → 400 with a reason,
   not a 500 stack trace.
2. **Auth first**: verify the session/token before reading anything else —
   handlers are reachable by curl regardless of what the UI hides.
3. **Status codes tell the truth**: 400 invalid input, 401/403 auth, 404
   missing, 409 conflict, 500 with a logged (not leaked) error. GET must be
   side-effect free; mutations belong in POST/PUT/PATCH/DELETE.
4. **Caching semantics explicit**: dynamic handlers (`cookies()`, `auth()`)
   are dynamic; static-able GETs declare it. Accidental caching of
   user-specific responses is a data-leak bug; accidental dynamism of shared
   data is a perf bug. Know which one you built
   (`rules/frontend/nextjs-data-caching.md`).
5. **Errors never leak internals**: catch, log with context
   (`rules/frontend/logging.md`), return a safe message. Proxy timeouts to
   upstreams get explicit handling.
6. **Method and runtime declared**: `export const runtime`/`maxDuration`
   set deliberately — a handler accidentally running on Node-only APIs in
   an edge bundle fails at deploy, and an unbounded proxy handler exceeds
   the platform's duration limit under load, not in testing.

## Checkpoints

- Schema-validated input; auth checked before work; truthful status codes.
- Caching/dynamic classification deliberate and user-safe.
- No internal errors/secrets in responses; logging covers failure paths.
- Runtime and duration limits declared to match what the handler needs.

## Done-when

- Each failure class is exercised with curl (bad input, no auth, upstream
  down) returning the designed status, and the happy path works in the app.
