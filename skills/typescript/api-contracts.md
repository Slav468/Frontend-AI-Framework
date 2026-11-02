---
name: Api Contracts
description: Derive frontend types from the real API contract — schema-first, single source, versioned drift detection — so client types stop lying about the server.
tags:
    - typescript
    - api
tier: extended
---

# Api Contracts

The client's types describe what the server sends — or they describe a
fiction. Contracts are schema-first, derived, and checked against reality.

## When To Use

- A new endpoint is integrated, or client types and actual payloads have
  drifted (the "it works but the type says otherwise" class).

## Method

1. **Source of truth is one of**: a shared schema package, OpenAPI/GraphQL
   codegen, or a zod/valibot schema next to the service. Hand-written
   interfaces beside a validator drift within weeks — derive types from the
   schema (`z.infer`), never the reverse.
2. **Reality check**: the type is written from the actual response (a real
   payload, docs, or the backend team) — not from what the UI wishes.
   Nullability, dates-as-strings, and number-ids-as-strings are the classic
   lies.
3. **Encode the semantics**: discriminated unions for response variants
   (success/error), branded ids (`snippets/typescript/brand-type.ts`) so an
   `OrderId` can't be passed as `UserId`, exact optional props.
4. **Drift protection**: contract tests (MSW handlers replaying real
   payloads against schemas — `snippets/testing/msw-handlers.ts`) fail the
   build when the server changes shape; stale fixtures are worse than none.
5. **Version boundaries**: breaking API changes get new types
   (`InvoiceV2`), not silent edits — a type silently changing under ten
   consumers is a refactor in disguise.
6. **One-directional flow**: contract types flow API → client only; the
   client never exports request/response shapes back into the service
   layer — a "shared" type that the frontend invented describes the
   fiction, not the contract.

## Checkpoints

- Types derived from one schema source; validated at the boundary
  (`typescript/runtime-validation`).
- Drift test/fixture covers the contract; nullability/dates verified
  against real payloads.
- No client-invented shape masquerades as the API's contract.

## Done-when

- Types are generated/derived from the contract source, a changed-payload
  test exists, and no consumer hand-declares a parallel shape.
