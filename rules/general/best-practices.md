# General Best Practices

Cross-cutting habits that consistently produce better code.

## DRY, but not dogmatically

- Duplicate small pieces of logic twice is fine; abstract on the third occurrence.
- Prefer composition over inheritance.

## YAGNI

- Don't build configurability or abstraction for hypothetical future requirements.
- Solve the problem that exists today, in a way that doesn't block tomorrow's problem.

## Fail Fast

- Validate assumptions early (guard clauses, type checks) rather than letting bad state propagate.
- Throw/return clear errors instead of silently returning null/undefined on failure.

## Performance

- Don't optimize prematurely — profile before assuming something is slow.
- Do avoid obviously wasteful patterns (N+1 requests, re-rendering entire trees, unbounded loops over large lists).

## KISS (Keep It Simple, Stupid)

- Prefer straightforward solutions over clever ones.
- If a solution requires explanation, it's probably too complex.
- Choose readability over cleverness.
- Simple code is easier to test, debug, and maintain.
