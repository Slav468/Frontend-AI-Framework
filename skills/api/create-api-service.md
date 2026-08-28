---
name: Create Api Service
description: Perform a focused API integration task with explicit contracts, error handling and secure boundaries.
tags:
  - api
---

# Create Api Service

## Purpose

Deliver the outcome for **Create Api Service** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- A backend boundary is new or changing: endpoints, services, data fetching, error handling.
- An integration needs typed contracts, auth, retries, upload/download or pagination.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the api integration checkpoints below inside each step.

## Domain specifics

- **Shape first**: define the service surface before writing it — methods
  map to use cases (`getPosts`, `createPost`), not to raw endpoints; the
  component never builds URLs itself.
- **One schema source**: zod/valibot schemas define request/response and
  TS types are inferred from them (`z.infer`) — hand-written interfaces
  next to a validator will drift. Validate at the boundary on read; trust
  nothing past it.
- **Error taxonomy in the service, not the component**: transport (offline/
  timeout/5xx), validation (4xx), business (domain) errors normalize into
  typed variants here — components switch on the variant, never on `status`.
- **Instance config lives here**: base URL, auth header injection, timeout
  default, retry policy (idempotent methods only, backoff), `AbortSignal`
  pass-through. Components receive promises that are already cancellable.
- **Auth**: token attach/refresh in interceptors; 401 handling is a service
  decision (logout/redirect), not per-component `catch`.
- Pattern: `templates/api/service.md`, code: `snippets/api-service.ts`.

## Done-when

- Contracts typed and validated; error paths exercised for the domain's states.
