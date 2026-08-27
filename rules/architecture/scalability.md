# Scalability Rules

Design decisions that keep a codebase usable as the team and feature set grow.

## Code Scalability

- New features should be addable without modifying unrelated files (open/closed principle in practice).
- Avoid one giant shared state/store for everything — scope state to where it's needed.

## Performance at Scale

- Paginate or virtualize any list that can grow unbounded.
- Lazy-load routes/components that aren't needed on initial page load.
- Cache network responses where staleness is acceptable, instead of refetching on every render.

## Team Scalability

- Consistent structure across features so any developer can find things without asking.
- Document non-obvious architectural decisions (ADR-style) so future contributors know 'why', not just 'what'.
