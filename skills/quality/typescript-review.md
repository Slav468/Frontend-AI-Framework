---
name: TypeScript Review
description: Review type changes for honesty — no escapes, no lying types, boundaries validated, generics justified — types that match runtime reality.
tier: extended
tags:
    - quality
    - typescript
---

# Typescript Review

Review types for truthfulness: every type claims "the runtime really looks
like this". Find the lies — casts, escapes, types with no validator.

## When To Use

- Reviewing any changeset touching `.ts`/`.tsx` types or adding libraries.

## What to check

- **Escapes**: `any` (and its sneaky forms — `as any`, generic default
  `any`, untyped catch), unjustified `@ts-ignore`/`@ts-expect-error`
  (expected-error must have the error text in a comment), non-null `!` on
  values that can be null.
- **Assertions**: `as X` casts — each one is a claim overriding the
  compiler; is it justified in a comment, or is the real fix upstream
  (validate at the boundary, narrow properly)?
- **Boundary honesty**: external data (API, storage, URL params, user
  input) parsed by a schema, not just annotated; types imported from the
  schema source, not hand-duplicated.
- **Type design**: unions over booleans where states are mutually
  exclusive; discriminated unions for state machines; exported types
  minimal; no `interface IThing`/`TPrefix` noise unless the project does it.
- **Generics**: justified by actual call-site variance — a generic used with
  one concrete type is complexity theater; constraints present where
  structure is relied upon.
- **Strictness regressions**: new tsconfig relaxations, function parameter
  widening, `unknown` cast to concrete without a check.

## Report format

- `file:line` — the runtime mismatch the type hides — fix (validate, narrow,
  or justify in a comment).

## Checkpoints

- No new escapes; every cast/ignore justified or fixed at the source.
- External data validated at the boundary; types derived from schemas.

## Done-when

- The diff's types match runtime reality at every boundary, and remaining
  escapes are minimal, justified inline, and listed in the report.
