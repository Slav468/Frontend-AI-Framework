---
name: Type Narrowing
description: Narrow TypeScript types soundly — type guards, exhaustiveness checks and discriminated unions — replacing assertions with proofs the compiler can verify.
tier: extended
tags:
    - typescript
---

# Type Narrowing

Make impossible states unrepresentable and prove shape at runtime with
narrowing — not with casts that silence the compiler.

## When To Use

- A union isn't narrowing where expected, forcing `as` casts.
- Handling a sum type (API result, event, state machine) with missing branches.

## Techniques (prefer the top ones)

- **Discriminated unions**: a literal `kind`/`status` field + `switch` narrows
  cleanly. If you're casting instead, the union is missing its discriminant —
  fix the model, not the call site.
- **Exhaustiveness**: end switches with `default: return assertNever(value)`
  (a function accepting `never`). Adding a variant then becomes a _compile_
  error, not a runtime bug.
- **Type guards**: `function isUser(x: unknown): x is User` with real runtime
  checks — for data crossing untyped boundaries. A guard that only casts
  (`x as User`) is a lie; check at least one distinctive field/shape.
- **Built-in narrowing**: `typeof`, `instanceof`, `in`, truthiness — but
  beware truthiness narrowing erasing valid falsy values (`0`, `""`); compare
  explicitly when falsy is meaningful.
- **`satisfies`** over `as` for validating literals against a type while
  keeping inference (configs, route maps, theme tokens).

## Anti-patterns

- `as unknown as X` double casts — highest-severity smell; the types disagree
  and someone papered over it.
- Non-null `!` to "fix" optional chaining — make the invariant explicit or
  guard it, don't assert it.
- Narrowing via `any` intermediate; `Array.prototype.filter(Boolean)` without
  a type predicate losing `T | undefined` removal.

## Checkpoints

- Unions have discriminants; switches exhaustive with `assertNever`.
- Runtime boundaries guarded with real checks; zero new `as`/`!` casts.
- Falsy-value semantics preserved; `satisfies` used for literal conformance.

## Done-when

- The target union narrows without casts; `tsc --strict` passes; adding a new
  variant to the union produces a compile error at every relevant switch.
