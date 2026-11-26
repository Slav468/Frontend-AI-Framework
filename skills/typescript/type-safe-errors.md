---
name: Type Safe Errors
description: Type errors across the app — typed error classes, discriminated results, unknown catches — so error handling is checkable instead of string-matching folklore.
tier: extended
tags:
  - typescript
---

# Type Safe Errors

`try/catch(any)` and string-matching messages are how errors become
untestable folklore. Give errors types at the boundaries and let the
compiler track handling.

## When To Use

- Errors flow as values (results), or catches currently guess at the error
  shape.
- Multiple failure classes exist and consumers must react differently.

## Method

1. **`catch` gives `unknown` — normalize once**: map unknown throws to the
   project error taxonomy (`api/error-normalization`) at the request core;
   app code above never touches raw exceptions. `instanceof` checks scattered
   in components are a smell — the boundary already classified.
2. **Results as values for expected failures**: `AsyncResult<T, E>`
   discriminated union (`snippets/typescript/async-result.ts`) for domain
   failures the caller must handle — the compiler enforces the error branch
   exists. Exceptions for the unexpected; results for the expected.
3. **Typed error classes carry semantics**: `class ValidationError extends
   Error` with fields the UI needs (field, code) — not `new Error("some
   string")` parsed back with `includes()`. Subclassing beats string
   contracts.

4. **`Error.cause` for chains**: wrap low-level errors with cause preserved;
   flattening loses the production trail.
5. **Exhaustive error handling**: switch on a union error type with
   `assertNever` — a new error kind then forces every consumer to decide,
   same discipline as `discriminated-unions`.

## Checkpoints

- No string-matching on error messages; classes/taxonomy carry semantics.
- Expected failures typed as results with the error branch compiled-in.

## Done-when

- A new failure type added at the boundary produces compile errors in
  consumers that don't handle it, and no raw exception crosses into UI
  code.
