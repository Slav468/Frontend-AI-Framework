# Modularity Rules

Keep units of code small, independent, and replaceable.

## Principles

- A module should have a single, clear responsibility and a small public surface (few exports).
- Prefer pure functions for logic — easier to test and reason about than stateful classes.
- Hide implementation details; only export what consumers actually need.

## Coupling

- Minimize the number of modules that need to change together for one feature change.
- Pass dependencies explicitly (parameters, props, DI) instead of reaching into shared globals.
