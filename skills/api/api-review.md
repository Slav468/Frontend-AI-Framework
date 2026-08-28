---
name: Api Review
description: Review API integration code — typed contracts, error taxonomy, auth/secret boundaries, cancellation and retries — as an audit with severity-rated findings.
tags:
  - api
---

# Api Review

Audit the backend boundary as a reviewer: contracts honest, errors
classified, failures graceful, secrets server-side.

## When To Use

- Reviewing a changeset touching data fetching/services/route handlers.
- Auditing an existing integration that misbehaves in production.

## What to check

- **Contracts**: request/response typed from a single schema source
  (zod/valibot) — hand-rolled interfaces next to a validator drift. Runtime
  validation at the boundary, not `as SomeDto` casts. Check the actual
  backend contract (or confirmed docs), not the interface the client wishes
  existed.
- **Error taxonomy**: transport failures (offline/timeout/5xx), validation
  (4xx), business errors (domain rules) distinguishable in code — one
  `catch (e)` treating them identically is a finding. User-facing error
  paths exist (toast/inline/retry), not just console.
- **Lifecycle**: cancellation (`AbortSignal`) on unmount/route change/superseded
  queries; double-submit guards on mutations; retry policy deliberate
  (which methods, backoff, idempotency) — default fetch does not retry, and
  retrying non-idempotent POSTs corrupts state.
- **Security**: secrets/tokens not in client code or URLs; server
  re-validates everything the client validated; auth errors (401/403)
  handled distinctly (logout/redirect) not swallowed.
- **Conventions**: base URL/headers/interceptors via the project's service
  pattern (`templates/api/*`, `snippets/api-service.ts`), not ad-hoc
  `fetch` calls per component.

## Report format

- `file:line` — severity — failure scenario (what the user sees when this
  breaks) — concrete fix.

## Checkpoints

- Contracts validated at runtime from one schema source.
- Error classes distinguished and user-handled; cancellation + retry policy
  deliberate; no secrets client-side.
- Integration follows the project's service pattern.

## Done-when

- Findings severity-rated with the production failure each one causes, and
  fixes map to the service pattern.
