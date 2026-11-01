---
name: Error Normalization
description: Design the error taxonomy for an integration — transport vs validation vs business vs auth errors — and normalize them once so the UI never parses raw
exceptions.
tier: extended
tags:
  - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
anti-patterns:
---

# Error Normalization

Give every failure the same shape before it reaches UI code, so components
switch on meaning instead of parsing `e.message`.

## When To Use

- Different layers throw different shapes (Error, string, response object)
  and UI `catch` blocks guess.
- A feature needs distinct behavior for "offline", "invalid input", "server
  says no", and "you're logged out".

## Method

1. **Define the taxonomy once** (`snippets/api/normalize-error.ts`): at minimum
   `Network` (offline/timeout), `Validation` (4xx, retryable with fixed input),
   `Business` (domain rule violations, user-actionable), `Auth` (401/403 →
   re-auth/forbidden), `Unknown`. Each carries a user-safe message plus the
   original for logging.
2. **Normalize at the lowest layer** — the request core/interceptor — not in
   every call site. One `catch` that maps HTTP/status/library errors to the
   taxonomy; everything above it consumes typed errors.
3. **Never leak raw server text to users**: server messages can be internal
   ("SQL error at line…"). Each class maps to a user-safe message; log the
   detail (`rules/frontend/logging.md`), show the safe one.
4. **Keep the original error**: normalization wraps (`cause`), doesn't
   discard — otherwise debugging production becomes impossible.
5. **Test the mapping**: an MSW handler per class
   (`snippets/testing/msw-handlers.ts`) proves the mapping holds; the
   regression this prevents is "500 shows 'Invalid input'".
6. **Class decides the retry**: each taxonomy class carries an explicit
   retry policy (network: retry with backoff; validation: no retry, fix
   input; business: no retry, change action; unknown: surface, no loop) —
   a UI retrying a 422 in a loop turns a clear message into a hung spinner.

## Checkpoints

- Every error path of the integration maps to exactly one taxonomy class.
- UI code never reads `error.message` from unknown shapes.
- 401/403 reach the auth flow, not a generic toast.
- Retry behavior derived from the class, never applied uniformly.

## Done-when

- A table (or test names) shows class → user behavior, and forcing each class
  (offline mock, 422, 403, 500) produces the mapped behavior in the app.
