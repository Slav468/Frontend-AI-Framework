---
name: Websocket Integration
description: Perform a focused API integration task with explicit contracts, error handling and secure boundaries.
tags:
  - api
---

# Websocket Integration

## Purpose

Deliver the outcome for **Websocket Integration** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- A backend boundary is new or changing: endpoints, services, data fetching, error handling.
- An integration needs typed contracts, auth, retries, upload/download or pagination.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the api integration checkpoints below inside each step.

## Checkpoints (api integration)

- Typed contracts at the boundary — request/response schemas, no raw `any` payloads.
- Error normalization: transport vs validation vs business errors are distinguishable.
- Base URL, headers and auth follow the project's service pattern (`templates/api/*` / `snippets/api-service.ts`).
- Timeouts and `AbortSignal` wiring for long/cancellable requests.
- No secrets in client code; sensitive operations stay server-side.

## Done-when

- Contracts typed and validated; error paths exercised for the domain's states.
