# Architecture Standard

Verifiable architectural boundaries for frontend codebases. The goal is
maintainability at scale: modules that can be understood, tested and changed
independently.

## Requirements

1. **Feature modules.** Group code by feature (`features/<feature>/...`) with an
   internal structure (components, api, hooks, types), not by technical layer
   across the whole app.
2. **Dependency direction.** Public APIs of a module are exported from its index;
   other modules import from that index, never reaching into internals. Dependencies
   point from higher-level features toward lower-level shared code, never the
   reverse.
3. **No cross-feature imports.** If two features share logic, extract it to a
   shared module (`shared/`, `lib/`) rather than importing feature A from feature B.
4. **Boundaries at the data edge.** Network, storage and third-party SDKs are
   wrapped behind typed services; components don't call `fetch` directly.
5. **State ownership is explicit.** Document which module owns each slice of
   state/domain data and how it is passed down (props, context, store).
6. **Scalability checks.** Adding a new feature must not require touching more
   than one or two existing modules. If a change ripples across N files, the
   boundary is wrong — split or extract first.
7. **Reversibility.** Every structural change is a small step that stays green
   (build/tests) and can be reverted independently.

## Verification

- `grep` for imports that leave a feature's public index — zero allowed.
- Directory dependency test (e.g. `dependency-cruiser`) in CI: no cycles, allowed
  paths enforced.
- Cost of change: for the last 5 features, count files touched outside the
  feature; aggregate over time.

See `rules/architecture/*`, playbook `design-system` for shared UI boundaries.
