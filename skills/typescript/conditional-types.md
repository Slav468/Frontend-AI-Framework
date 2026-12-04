---
name: Conditional Types
description: Type-level logic in TypeScript — conditional types, infer, template literal types and mapped types for API-safe abstractions.
tier: extended
tags:
  - typescript
---

# Conditional Types

Conditional types let a type compute from another type — the tool behind
`Awaited<T>`, `Parameters<T>`, typed route tables and event maps. The skill is
writing them where they remove a runtime check, not where they impress.

## When To Use

- Deriving types (unwrapping promises, extracting handler args, key
  remapping), building typed registries/events/dictionaries, or reviewing a
  type that drifted into `any`.

## The machinery

- **Conditional types**: `T extends U ? X : Y`. Distributive over naked
  union parameters — `ToArray<string | number>` becomes `string[] | number[]`;
  stop distribution with `[T] extends [U]` when you mean the whole union.
- **`infer`**: capture a piece of a type inside the condition —
  `type Awaited<T> = T extends Promise<infer V> ? Awaited<V> : T` (recursive
  unwrap). One `infer` per branch position; two `infer`s in one position are
  contravariant guessing — prefer explicit overloads.
- **Template literal types**: string-level typing —
  `` type EventName = `on${Capitalize<string>}` ``, route patterns
  (`` `/user/${string}` ``), typed CSS property keys. Combined with key
  remapping in mapped types: getter generation over a shape
  (`{ [K in keyof T as getCap(K)]: () => T[K] }`).
- **Mapped types**: transform whole shapes — optionality modifiers
  (`-?`), readonly (`-readonly`), key filtering via `as` clause
  (`{ [K in keyof T as K extends "_internal" ? never : K]: T[K] }`).
- **Built-ins are composed from these** — read `Partial`, `Pick`,
  `ReturnType`, `Awaited` definitions once; they are 1–3 lines each and are
  the idiomatic vocabulary (`skills/typescript/utility-types` owns usage).

## Discipline

- **Recursion depth**: TS stops at ~50 levels (tail-recursion optimization
  helps simple loops); a type needing deep recursion is telling you to
  generate code or simplify the data shape.
- **Error messages matter**: a failed conditional produces `never` or the
  false-branch silently — add explicit `never` branches with branded types or
  assert functions (`assertNever`) so mistakes surface at the right line
  (`skills/typescript/type-narrowing`).
- **Complexity budget**: a type-level computation someone must debug with
  hover-tooltips for 20 minutes costs more than a tiny runtime check. If the
  conditional doesn't remove a `as`/`any`/runtime guard, delete it.
- `infer` in inference positions (parameters) behaves contravariantly —
  when a conditional "guesses wrong", restructure with a explicit generic
  parameter instead of fighting variance.

## Rules

- Conditional types carry a one-line comment stating the intent in plain
  words ("unwrap Promise levels from a loader result").
- Distributed-vs-whole-union intent is explicit (`[T] extends [U]` when
  meant).
- Type-level logic tested like code: `Expect<Equal<...>>`-style assertions in
  a types test file (`skills/typescript/api-contracts` contract tests).

## Checkpoints

- Every conditional removes a runtime check or an `as` — otherwise removed.
- No recursion that can hit depth limits on real shapes.
- Failure paths produce clear errors (never-branches, assert helpers).

## Done-when

- Types compute from types where it deletes runtime guards, template/mapped
  types keep string-keyed APIs honest, and the complexity budget wasn't
  spent on showcase types.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
