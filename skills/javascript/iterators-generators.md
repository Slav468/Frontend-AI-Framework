---
name: Iterators and Generators
description: Iteration protocol and generators — custom iterables, lazy sequences with generator functions, async iteration and generators as state machines.
tier: extended
tags:
  - javascript
---

# Iterators and Generators

The iteration protocol (`Symbol.iterator`) is how `for...of`, spread,
destructuring and array methods see your objects; generators are functions
that produce sequences lazily. Together they model "many values over time or
on demand" without materializing arrays.

## When To Use

- Custom collections that should work with `for...of`/spread, lazy/paged
  sequences (don't fetch/build 50k items to use 20), stepping state machines,
  or consuming paginated APIs with `for await`.

## The protocol

- Iterable = object with `[Symbol.iterator]()` returning
  `{ next() → { value, done } }`. Implementing it unlocks everything:
  `for...of`, `[...obj]`, `Array.from(obj)`, destructuring, `Map/Set`
  constructors. Generators make any object iterable in three lines:
  `*[Symbol.iterator]() { yield* this.items }`.
- Iterables are consumed once unless re-iterable — passing a generator around
  and iterating twice silently yields nothing the second time. Return
  re-iterable objects (a class with `[Symbol.iterator]`) from APIs, not bare
  generator instances, unless laziness is the contract.

## Generators

- `function*` + `yield` = pause/resume execution: lazy by design — values
  computed on pull, infinite sequences are fine (`fibonacci()`), take what
  you need (`for (const x of seq()) { if (x > 100) break; }` — cleanup via
  `finally` runs on break/return: a generator's `finally` is its teardown
  contract).
- **Generator as iterator helper pipeline**: compose lazy transforms
  (`mapGen`, `filterGen`) over huge/virtualized data instead of intermediate
  arrays — the JS-native precursor to iterator helpers
  (`Iterator.prototype.map/filter`, ES2024+: check target support).
- **State machines**: `yield` per state — a parser or wizard stepper as a
  generator reads linearly instead of as a flag-swimming loop; `next(value)`
  feeds data back into the machine for two-way protocols.
- **`yield*` delegates** to another iterable/generator — the composition
  operator; recursion with `yield*` walks trees lazily.

## Async iteration

- `for await (const chunk of stream)` consumes async iterables — the native
  shape of paginated APIs (`while (page) { yield page.items }`), event
  queues, and web streams (`skills/javascript/streams`). Abort with
  `break` + generator `finally` → `AbortController.abort()`.
- Async generators (`async function*`) own their error surface: throw inside
  propagates to the consumer's loop — wrap or normalize at the source
  (`skills/javascript/error-handling`).

## Rules

- Custom iterables document single-use vs re-iterable in their name/doc.
- Generator cleanup (`finally`) closes external resources it opened.
- Lazy pipelines over *small* known arrays are over-engineering — array
  methods win below the size where laziness pays
  (`skills/algorithms/complexity-structures`).

## Checkpoints

- No double-consumed generator bugs (bare generator instances not stored and
  re-iterated).
- Infinite/lazy sequences have break conditions and working `finally`
  teardown.
- Pagination consumed via `for await` from an async generator, not
  while-loops copying page state.

## Done-when

- Custom collections speak the iteration protocol, sequences are lazy where
  size demands it, async streams/pagination flow through `for await` with
  clean abort/teardown, and nothing iterates a generator twice.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
