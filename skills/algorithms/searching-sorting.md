---
name: Searching and Sorting
description: Core algorithm patterns for frontend tasks — binary search, sorting choice and stability, DFS/BFS traversal, DP/greedy recognition.
tier: extended
tags:
  - javascript
  - algorithms
---

# Searching and Sorting

You rarely implement quicksort at work — but you constantly *choose* search
strategies, sort comparators, traversal orders, and recognize when a problem
is DP/greedy in disguise.

## When To Use

- Implementing search/filter/sort features over in-memory data, tree/graph
  logic (menus, org charts, dependency graphs, DOM-ish structures), or
  recognizing the pattern class of a new task.

## Searching

- **Binary search** (O(log n)) needs sorted input — apply to sorted/id-ranged
  arrays, "find insertion point", "smallest value satisfying predicate" (also:
  binary search *on the answer* for range problems). Off-by-one discipline:
  half-open interval `[lo, hi)` and `lo + (hi - lo) / 2`.
- **Linear/scan with early exit** for small or unsorted data — do not sort
  just to find one item (O(n log n) > O(n)).
- **Fuzzy/partial search** (typeahead over titles): precompute a normalized
  index (lowercased, deburred); scoring (prefix > substring > subsequence) is
  a small ranking function, not a library by default.

## Sorting

- `Array.prototype.sort` is TimSort, stable, O(n log n) — stability means
  equal keys keep input order; rely on it for multi-key sorts, never on
  engine quirks.
- Comparators return a number (`a.x - b.x` for numbers;
  `localeCompare`/`Intl.Collator` for strings — `Collator` instance is the
  fast, locale-correct path, create once).
- Multi-key sorts compose: compare primary, fall to secondary on ties.
  Sorting user-visible text sorts with locale rules, not codepoint order.
- Sorting is a render-path cost: memoize the sorted result by input identity
  (`skills/javascript/async-best-practices` memo discipline) or sort in a
  worker for >10k rows.

## Traversal (trees and graphs)

- **DFS** (stack/recursion): existence, path-finding, topological order,
  subtree aggregation. Recursion depth = tree depth — deep graphs get an
  explicit stack.
- **BFS** (queue): shortest unweighted path, level-order (breadcrumbs,
  wave-expansion UI logic).
- State visited-ness with a `Set` — cycles (dependency graphs, linked data)
  otherwise loop forever.

## Pattern recognition

- **Greedy**: local optimum provably global (interval scheduling, min
  steps) — justify the exchange argument or suspect it.
- **DP**: overlapping subproblems + optimal substructure (edit distance,
  knapsack-ish budgets) — memoize top-down first, convert to tabulation when
  hot; memo keys canonical.
- **Two pointers/sliding window**: contiguous subarray/substring conditions —
  O(n) replacing O(n²).

## Rules

- Comparator correctness is tested: ties (stability), equal elements,
  NaN/undefined keys, locale strings with diacritics.
- Graph/tree code handles cycles and empty inputs; depth-bounded where data
  is user-controlled.
- Algorithmic claims in review come with the pattern named and the input size
  it serves (`skills/algorithms/complexity-structures`).

## Checkpoints

- Search strategy matches data order (binary only if sorted/justified).
- Sort comparators locale-correct, stable-reliant, memoized on hot paths.
- Traversals cycle-safe; pattern class (greedy/DP/two-pointer) named for
  non-trivial tasks.

## Done-when

- Search/sort/traversal choices fit the data shape and size, comparators are
  tested including locale and tie cases, and bigger algorithmic problems are
  recognized as a known pattern before inventing one.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
