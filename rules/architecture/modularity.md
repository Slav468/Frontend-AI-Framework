# Modularity Rules

Keep units of code small, independent, and replaceable.

## Principles

- A module should have a single, clear responsibility and a small public surface (few exports).
- Prefer pure functions for logic — easier to test and reason about than stateful classes.
- Hide implementation details; only export what consumers actually need.
- File length is a smell, not a rule: split when a second reason-to-change appears, not at an arbitrary line count.

## Coupling

- Minimize the number of modules that need to change together for one feature change.
- Pass dependencies explicitly (parameters, props, DI) instead of reaching into shared globals.
- Circular imports are a design bug — break them by extracting the shared concept into its own module, not by lazy-importing around the cycle.
- Shared code (utils, hooks) earns its location by being used in 2+ places; the first use stays local to its feature.
