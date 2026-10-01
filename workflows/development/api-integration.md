---
name: API Integration
type: workflow
category: development
---

# API Integration

## When to use

- Wiring the frontend to a backend domain: new endpoints, a new service, or
  replacing scattered `fetch` calls.

## Category specifics

- Centralize in a service module: one client factory (base URL, auth headers,
  timeout, AbortSignal) plus a typed method per endpoint
  (`skills/api/create-api-service.md`).
- Validate the response at the boundary with the schema; the parse result is
  the type — `as Foo` is not validation.
- Normalize errors into the project taxonomy so transport/validation/business
  are distinguishable in the UI.
- Components consume the service only — no raw `fetch` in components.

## Done-when

- Feature code talks only to the service, one failure path per error class is
  exercised, and cancellation works on unmount/supersede.
