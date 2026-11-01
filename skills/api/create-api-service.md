---
name: Create Api Service
description: Build a typed service module for a backend domain — single request core, runtime-validated contracts, normalized errors, cancellation — not per-component
fetch calls.
tier: extended
tags:
  - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
anti-patterns:
---

# Create Api Service

Turn a pile of `fetch` calls into one service module the whole feature
consumes: typed in/out, one error taxonomy, one place to change headers.

## When To Use

- A new backend domain appears (orders, users, billing) and components start
  fetching directly.
- Existing call sites duplicate base-URL/headers/error handling with drift.

## Method

1. **Start from the project pattern**, not a blank file:
   `templates/api/service.md` + `snippets/api-service.ts` define the shape
   (base instance, typed methods, error normalization). Extend it.
2. **One request core**: base URL, auth headers, timeout, and interceptors
   live once in the client factory. A service method adds only the path,
   params and schema.
3. **Validate at the boundary**: response schema (zod/valibot) parses the
   payload; the parse result is the type. `as SomeDto` is not validation —
   it's a wish. On schema mismatch, fail as a data error, not a crash.
4. **Methods are named for the domain** (`getInvoice(id)`, `createInvoice`),
   accept typed params, and are side-effect-free. Pagination/filter params are
   objects, not loose strings (`snippets/api/query-string.ts`).
5. **Cancellation is a parameter**: methods accept `AbortSignal`
   (`snippets/api/abort-controller.ts`) so callers can cancel on
   unmount/supersede.
6. **Contract first, error semantics consistent**: typed input/output are
   defined before implementation — input is what the caller sends; output
   includes server-generated fields (id, timestamps). One error shape across
   the API (`{ code, message, details? }`) with a consistent status mapping
   (400 invalid data, 401 unauthenticated, 403 unauthorized, 404 missing,
   409 conflict, 422 semantic validation, 500 opaque) — clients normalize
   once, not per call. Never mix "throws" and "returns null" conventions.
7. **Idempotency & retries are deliberate**: only idempotent reads auto-retry;
   mutations retry only behind a designed `Idempotency-Key` (a key the client
   sends but the server doesn't honour tells users retrying is safe when it
   isn't). List methods carry pagination from day one — "we'll add it later"
   means a 100k-row response in production.

## Checkpoints

- Contract types come from the schema, single source (`rules/frontend/api.md`).
- Errors normalized to the project taxonomy (`snippets/api/normalize-error.ts`);
   transport/validation/business distinguishable.
- No secrets or environment logic inside service methods.
- Hyrum's law respected: every observable behavior (error text, field order,
   timing) becomes a de facto contract once consumers depend on it — don't
   leak internal shapes. Domain ids are branded types (`UserId` vs `TaskId`)
   so one id can't be passed where another is expected.

## Done-when

- Feature code consumes only the service (no raw fetch in components), and
  one failure path per error class is exercised in the running app.
