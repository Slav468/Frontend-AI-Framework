---
name: Design Generics
description: Write generics that earn their complexity — inference first, constraints where structure is relied on, defaults where sensible — and no single-use type
theater.
tags:
  - typescript
tier: extended
---

# Design Generics

A generic is a promise: "this works for any T satisfying this constraint".
Write them when the variance is real, not to look clever.

## When To Use

- A function/type works across multiple concrete shapes with their
  relationships preserved (typed hooks, request wrappers, form utilities).
- A utility loses type information at its boundary (returns `any`/`unknown`
  where the caller knows the type).

## Method

1. **Inference is the API**: generics that must be spelled out at call
   sites (`fn<Foo>(...)`) have failed the ergonomics test — design so T
   flows from the arguments (`function useData<T>(fetcher: () =>
   Promise<T>)`). Write the call site first, then make it type-check
   without annotations.

2. **Constrain what you rely on**: `T extends { id: string }` when you read
   `.id`; the constraint documents the requirement and enables
   autocomplete. No constraint = `unknown`-in-`any`-out theater.
3. **Preserve relationships**: keyed maps (`getObjectKeys<T extends
   object>(obj: T): (keyof T)[]`), tuple passthroughs — the classic win is
   correlating input type to output type, not just parameterizing.

4. **Defaults and bounds**: sensible defaults (`T = string`) for the common
   case; defaults must not silently degrade to `any` (`T = any` is an
   escape hatch wearing a default's clothes).
5. **One concrete use = no generic**: if every call uses one type, delete
   the parameter. Generics with a single instantiation are complexity debt
   the next reader pays.
6. **Error messages matter**: over-clever conditional types produce
   unreadable mismatches — prefer two readable overloads over one
   inferno-level signature when errors get cryptic.
7. **Name what you vary**: with multiple type parameters, use meaningful
   names (`TItem`, `TResponse`) instead of a bare `T` — the name documents
   what each parameter represents.
8. **Prove the constraint works**: sanity-check a generic by trying an
   invalid type at a call site — if it doesn't fail at compile time, the
   constraint is doing nothing (and may be silently degrading to `any`).

## Checkpoints

- Call sites need no explicit type arguments; constraints match usage.
- No single-concrete-type generics; no `T = any` defaults.
- Names of type parameters reflect their role; invalid usage is caught at compile time.

## Done-when

- The utility keeps precise types through its boundary (call site test:
  the returned value's fields autocomplete), and the generic count is the
  minimum that achieves that.
