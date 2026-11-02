---
name: Type Review
description: Review TypeScript for real type safety — sound boundaries, honest types (no unsound casts), discriminated unions and generic usage that earns its complexity.
tags:
    - typescript
tier: extended
---

# Type Review

Audit types for **soundness and honesty**: does the type system actually
protect the runtime, or is it decoration over `any`?

## When To Use

- Reviewing typed code before merge; auditing a module's type safety.
- A bug class suggests types lie (runtime shape ≠ declared shape).

## What to check (in order of severity)

- **Lies**: `as` casts that bypass checking (`as unknown as X`), non-null `!`
  on values that can be null, `any` leaking through function signatures,
  `@ts-ignore`/`@ts-expect-error` without explanation. Each is a finding with
  severity — the compiler being told to shut up is where bugs breed.
- **Boundaries**: external data (API, localStorage, URL params, postMessage)
  validated at the edge (zod/valibot or guards) before it's typed as trusted.
  The _absence_ of a boundary is a high-severity finding even if tsc passes.
- **Modeling**: states as discriminated unions vs loose optional fields
  (`{ error?: string; data?: T }` allows impossible states); mutually
  exclusive props as unions; literal types instead of `string` where the set
  is closed.
- **Generics/complexity**: conditional types and inference gymnastics are
  findings themselves when a simple union or overload would do. Generics earn
  their place only if a caller actually instantiates them differently.
- **Config**: `strict` must be on; escalating `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes` are cheap wins worth noting.

## Report format

- Finding: file:line, severity (blocker/major/minor/nit), evidence, concrete
  fix (often a guard or a union, not "add types").
- Don't edit code unless asked; a review proposes, the task implements.

## Checkpoints

- No unsound casts/`any` leaks unflagged; boundary validation present.
- Impossible states prevented by the type model; complexity justified.
- Every finding is actionable with a concrete remediation.

## Done-when

- Findings are prioritized and concrete; the top severity items state the
  runtime failure they prevent, not just style preferences.
