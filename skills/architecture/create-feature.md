---
name: Create Feature
description: Scaffold a feature end-to-end as the project structures features — folder per convention, typed data layer, four UI states, tests — following the feature-development workflow.
tier: core
tags:
  - architecture
---

# Create Feature

Build a new feature slice (route/page + components + data + tests) that looks
like it was always part of the codebase — same structure, same patterns as
the neighboring features. Scaffold the slice README from
`templates/project/feature-readme.md`.

## When To Use

- A new page/module with its own data flow and components is requested.
- An existing feature needs a sibling (same shape, different domain).

## Method

1. **Clone an existing feature's shape first.** Find the closest existing
   feature and mirror its folder layout, naming and layering — that IS the
   project convention (`rules/architecture/folder-structure.md`). New shapes
   need a stated reason.
2. **Boundaries up front**: what's in scope, what's explicitly out, where the
   feature's public interface ends (what other modules may import). Write it
   down before the third file.
3. **Data layer before UI**: types from the API contract, service/query
   functions, then hooks, then components. Components never fetch directly.
4. **Four states per data view**: loading, empty, error, success — designed,
   not discovered (`snippets/react/*-state.tsx`). Route-level: not-found.
5. **Tests proportional to risk**: the core logic unit-tested, one
   component/flow test, no vanity coverage (`testing/test-strategy`).
6. **Wire the entry points**: a feature nobody can reach isn't done — route
   registered, nav/link added, permissions checked (`api/authorization`),
   and it shows up in the route/feature inventory (next `npm run validate`).

## Checkpoints

- Folder structure and naming mirror an existing feature, deviations justified.
- Public interface defined; internals not importable from outside.
- All data states + not-found handled; verification commands run.
- Feature reachable through a real entry point, not just its URL.

## Done-when

- The feature passes build/lint/typecheck/tests, works end-to-end in the
  running app, and a reviewer can't tell it apart from the original features.
