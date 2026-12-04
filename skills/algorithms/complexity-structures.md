---
name: Complexity and Data Structures
description: Big-O reasoning and structure choice for frontend work — arrays/maps/sets/heaps/trees, picking the right structure for the operation mix.
tier: core
tags:
  - javascript
  - algorithms
---

# Complexity and Data Structures

Complexity analysis is a design tool: pick the structure whose *dominant
operations* are O(1)/O(log n) for the actual usage mix. Most frontend
performance bugs are an O(n²) hiding in an "innocent" nested loop over a
collection.

## When To Use

- Choosing containers for collections that can grow (search/filter/join
  logic), estimating whether a data path scales, or reviewing an algorithm
  for complexity traps.

## The complexity table that matters

- **Array**: index O(1); `push` O(1) amortized; `shift`/`unshift`/`splice`
  O(n); `includes`/`indexOf`/`find` O(n). Iteration O(n).
- **Map/Set** (hash-based): `has`/`get`/`set`/`delete` O(1) average — the
  default answer to "is this value present" over unsorted data. `Map`
  preserves insertion order, keys can be any type; object-as-map has prototype
  and string-key footguns.
- **Sorted array + binary search**: O(log n) lookups after an O(n log n)
  sort — worth it for repeated lookups on mostly-static data.
- **Heap (priority queue)**: `push`/`pop`-min O(log n) — top-K problems,
  schedulers, Dijkstra. JS has no builtin; a small binary-heap class or a
  sorted-insert strategy for small n.
- **Tree (BST family)**: O(log n) with balance; in the DOM/browser context,
  tree recursion (node trees, component trees) is O(nodes) per traversal —
  keep traversal single-pass.
- **Stack/queue**: LIFO/FIFO via array `push`/`pop` (O(1)); never
  `shift()`-based queues over large data (O(n) per op) — use index pointers
  or a linked list.

## The recurring frontend traps

- "Contains?" inside a loop: `arr.includes(x)` per item = O(n²). Fix: build a
  `Set` once, O(n).
- Joining two lists by key with `find` inside `map`: O(n·m). Fix: `Map` index
  one side, O(n+m).
- Re-sorting on every keystroke/filter: sort once, keep sorted, or memoize by
  input identity.
- Unbounded accumulation: memoization/queues/caches without eviction are
  O(n) memory growing forever — pair with LRU or size caps.

## Rules

- Growth-dependent code states its complexity honestly in review: n = size of
  what (items? nodes? rows fetched?).
- Structure choice is justified by the operation mix (read-heavy vs
  write-heavy vs lookup-heavy), not habit.
- Constant factors matter at the boundary: for n < ~50, simpler O(n²) code
  beats a Set/Map apparatus — measure before optimizing
  (`skills/performance/measurement`).

## Checkpoints

- No lookup-in-loop patterns (`includes`/`find` per iteration) on
  growth-bound collections.
- Queues/stacks/heaps implemented without `shift()` hot paths.
- Caches/memo maps bounded with an eviction policy.

## Done-when

- Every collection whose size grows with data uses the structure matching its
  operation mix, hot paths are O(n)/O(n log n) at worst, and the choices are
  documented in review with the operation mix stated.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
