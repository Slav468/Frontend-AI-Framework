# General Best Practices

Cross-cutting habits that consistently produce better code.

## DRY, but not dogmatically

- Duplicate small pieces of logic twice is fine; abstract on the third occurrence.
- Prefer composition over inheritance.

## YAGNI

- Don't build configurability or abstraction for hypothetical future requirements.
- Solve the problem that exists today, in a way that doesn't block tomorrow's problem.

## SOLID (pragmatically)

- **S**ingle responsibility: a module/function changes for one reason; if a description needs 'and', split it (`rules/architecture/modularity.md`).
- **O**pen for extension, closed for modification: vary behaviour through
  composition, props, or strategy injection instead of editing stable internals —
  but only when a second real use exists (see YAGNI above).
- **L**iskov substitution: implementations of an interface/prop contract must be
  interchangeable — a subtype may not strengthen preconditions or weaken guarantees.
- **I**nterface segregation: prefer several small, consumer-shaped interfaces over
  one fat one consumers only partly use; don't force a component to depend on props
  it ignores.
- **D**ependency inversion: depend on abstractions (props, injected functions, module interfaces), not on concrete implementations or globals — pass dependencies in.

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
