---
name: Functional Patterns
description: Functional programming discipline in JavaScript — pure functions, immutability, composition and currying where they reduce bugs, not ceremony.
tier: extended
tags:
  - javascript
  - architecture
---

# Functional Patterns

FP in frontend code is a bug-reduction strategy: pure functions are trivially
testable, immutable state kills a whole class of aliasing bugs. The discipline
is applying it at boundaries where state actually flows — not everywhere.

## When To Use

- Writing data transforms (lists → views, forms → payloads), reducers,
  derived state, or reviewing code that mutates shared structures.

## The core discipline

- **Pure functions** for all data transformation: same input ⇒ same output,
  no side effects. I/O (fetch, DOM, storage, console) stays at the edges;
  cores stay pure and test without mocks. A function that both computes and
  writes is split.
- **Immutability for shared state**: never mutate a parameter or a module-level
  structure. Update via spread/`structuredClone`/`map`/`filter`:
  `items.map(i => i.id === id ? { ...i, done: true } : i)`. Frameworks
  compare by reference — mutation silently skips re-render (React) or breaks
  change detection; immutable updates make "what changed" explicit.
- **`Object.freeze`** for true constants (config, lookup tables) — cheap
  documentation that mutation is a bug. Deep-freeze in tests to catch
  aliasing.
- **Structural sharing mindset**: replace the path, reuse the rest —
  `{ ...state, user: { ...state.user, name } }`. Heavy deep-clone-by-default
  is a smell; clone only what changes. Immutable.js-style libraries only for
  proven hot paths with big collections (measure first,
  `skills/performance/measurement`).
- **Composition over inheritance** for behavior assembly: small functions
  piped (`compose`/`pipe` or plain `f(g(x))`) — each step testable, order
  visible. Currying when partial application genuinely reads better
  (`createFetcher(baseUrl)(endpoint)`) — not as an identity.

## Where FP stops

- DOM-heavy, imperative one-offs (a form handler) — wrap the impurity, don't
  build a monad.
- Performance-critical loops over huge arrays — allocation-heavy chained
  `map/filter` creates garbage; a single `for` loop is honest engineering
  when measured (`skills/algorithms/complexity-structures` constant-factor
  rule).
- Reactive state systems (React/Pinia) already encode immutability
  conventions — follow the framework's, don't import a second paradigm.

## Rules

- Reducers/selectors/transformers are pure and covered by table-style tests
  (input → expected output, no mocks).
- No mutation of function parameters or imported structures — reviewers flag
  `arr.sort()` on a parameter (`sort` mutates; use `toSorted`/copy).
- Side effects concentrate at named edges (effects, handlers, actions) —
  grep should find them, not stumble on them.

## Checkpoints

- Transform functions pure; side effects at edges only.
- Shared state updated immutably; no parameter mutation.
- Composition readable left-to-right; currying justified per case.

## Done-when

- Data flows through pure, immutable transforms with effects isolated at the
  edges — transformations are testable without mocks, and the FP machinery
  exists only where it removes bugs.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
