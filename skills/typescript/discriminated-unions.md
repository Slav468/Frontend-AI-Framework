---
name: Discriminated Unions
description: Model multi-state domains as discriminated unions with exhaustive switches — the type system becomes the checklist for every new state.
tags:
  - typescript
tier: extended
---

# Discriminated Unions

When a value can be one of several shapes, a union with a discriminant makes
the compiler track every case — so adding a state breaks every switch until
it's handled.

## When To Use

- Request state (loading/success/error), workflow statuses, message/event
  types, form step flows — anything with exclusive states carrying
  different data.

## Method

1. **One literal discriminant per member**: `{ status: "loading" } |
   { status: "success"; data: User[] } | { status: "error"; error: ApiError }`.
   The discriminant (`status`/`type`/`kind`) is a literal — booleans as
   discriminants multiply into impossible combinations.

2. **Data lives on its member only**: `error` exists when status is
   "error" — not `error?: Error` on every member. Optional fields on
   everyone re-introduce "invalid states representable".
3. **Exhaustive switch with a floor**: switch on the discriminant with
   `default` calling `assertNever(x)` (`snippets/typescript/assert-never.ts`)
   — adding a member then fails compilation, not production. Returning
   `undefined` from an unhandled case is the bug this replaces.
4. **Narrow with the discriminant, not casts**: `if (res.status ===
   "success")` narrows for free; `as SuccessResponse` dodging the check is
   the escape the union exists to remove.

5. **Build helpers at the edges**: constructors per state
   (`loading()`, `success(data)`, `failure(err)`) so producers can't forge
   invalid members; consumers switch, producers construct.
6. **Nest unions for compound states**: request phase × data state compose
   as a nested/derived union (`status: "success"; data: AsyncData<T>`), not
   a flat product of booleans — the discriminant stays one literal per
   member no matter how many orthogonal facts the domain carries.

## Checkpoints

- Discriminant literal per member; member-only data; no optional-field soup.
- Every consumer switch exhaustive with `assertNever` default.
- Compound states stay unions; no boolean product smuggled into members.

## Done-when

- Adding a hypothetical new state produces compile errors at every
  unhandled switch (verified by trying it locally), and no cast-based
  narrowing remains in the domain.
