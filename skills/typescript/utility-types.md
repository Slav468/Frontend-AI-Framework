---
name: Utility Types
description: Use and compose built-in utility types (Pick, Omit, Partial, ReturnType, infer) to derive types instead of duplicating them — with the traps each one hides.
tags:
    - typescript
tier: extended
---

# Utility Types

Utility types turn one declaration into a family of precise types. Used
blind, they also erase precision (`Partial` everywhere) — know what each
one really does.

## When To Use

- A type variant is needed (form vs entity, create vs update, public vs
  internal) and would otherwise be hand-copied.

## The working set (and their traps)

- **`Pick<T, K>` / `Omit<T, K>`**: derive narrower views from the source.
  `Omit` silently keeps working when the omitted key is renamed — `Pick`
  breaks loudly instead; prefer `Pick` for stability-critical contracts.
- **`Partial<T>`**: for update payloads and patch objects — not as a
  permanent excuse for unvalidated optionality. `Required<T>` its inverse.
- **`Readonly<T>` / `ReadonlyArray<T>`**: signal immutability at API edges
  (`snippets/typescript/readonly-deep.ts` for nested structures).
- **`ReturnType<typeof fn>` / `Parameters<typeof fn>`**: derive from
  implementations you own; don't restate a function's shape by hand.
- **`Record<K, V>`**: exhaustive maps over a union K — a free completeness
  check when K is a literal union.
- **`NonNullable<T>`**: strip `null | undefined` after narrowing is proven.
- **Template literal types**: `` `${Capitalize<K>}` `` for prop-name APIs.
- **`infer`-based customs**: write one only when built-ins genuinely
  can't; a custom helper needs its own comment and test — it's API now.

## Method

1. Derive from the source of truth (`z.infer`, entity type), chain
   utilities; check the result with a hover before shipping.
2. Prefer loud failures (`Pick`, `Record`) over silent ones (`Omit`,
   index signatures) for shared contracts.
3. Don't nest five utilities deep — if the chain needs decoding, name the
   intermediate type with a comment.

## Checkpoints

- Variants derived, not duplicated; no `Partial`-forever domain types.
- Derivation chains shallow and readable (named when needed).

## Done-when

- The derived type updates automatically when its source changes
  (verified by temporarily editing the source), and no parallel hand-written
  variant remains.
