---
name: Type API Requests and Responses
description: Type every endpoint contract explicitly, keep DTOs separate
    from domain models, and back static types with runtime validation.
tags:
    - typescript
tier: extended
---

# Type API Requests and Responses

Make the frontend-backend contract compiler-checked and runtime-proven,
so drift breaks the build instead of production.

## Purpose

End `any`-typed fetch responses and silent contract breaks: explicit
per-endpoint types, validated at the boundary, mapped to domain models.

## When To Use

- A new endpoint is consumed by the client.
- Client types drift from real responses and cause runtime crashes.

## Method

1. **Generate, don't hand-copy** — derive types from OpenAPI/backend
   specs where available; hand-write only as a last resort.
2. **One type per endpoint direction** — request and response typed
   separately; errors as a distinct type (discriminated union when
   the UI branches on outcome).
3. **Unknown in, never any** — type raw payloads `unknown`, then
   validate with Zod (`skills/typescript/validation.md`) before use.
4. **DTOs stay at the boundary** — map to domain/view models inside
   the API layer so backend renames never ripple through UI code.
5. **Migrate breaking shapes explicitly** — new required fields and
   renames get version guards, never silent `as` casts.
6. **One source feeds both** — derive the static type from the runtime
   schema (`z.infer<Schema>`) instead of hand-maintaining schema and type
   in parallel, and regenerate contract types in CI so a backend spec
   change fails the build instead of drifting quietly.

## Checkpoints

- No `any` and no unchecked `as` on network data.
- Error shapes route to auth/retry/user flows correctly.
- Backend rename touches only the mapper, not UI components.
- Type derives from the runtime schema; CI catches spec drift.

## Done-when

- Types match real sample payloads; boundary validation proves each
  endpoint's success and error paths.
