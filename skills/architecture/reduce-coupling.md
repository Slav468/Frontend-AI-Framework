---
name: Reduce Coupling
description: Cut hidden dependencies between modules — prop drilling, shared mutable stores, leaked internals — by introducing the minimal interface that separates them.
tags:
    - architecture
tier: extended
---

# Reduce Coupling

Make a change in module A stop breaking module B: find the actual coupling
(edges, not vibes) and sever the unnecessary ones.

## When To Use

- Every feature change touches a growing set of unrelated files.
- A module's internals are imported across the codebase; tests need half the
  app to run.

## Method

1. **Map the real edges**: for the noisy module, list who imports what. Edge
   types in order of harm: (1) imports of internals, (2) shared mutable
   state, (3) order-of-render assumptions, (4) prop-drilling through 5
   layers, (5) legitimate interface use. Fix in that order.
2. **Internals behind an interface**: components/types/stores marked private
   by location (not exported from the public barrel) — make the barrel the
   only door. Breaking imports now is cheaper than later.
3. **Shared mutable state is the worst offender**: two modules writing the
   same store field means they're one module. Either merge them or split the
   state by ownership with explicit sync points.
4. **Prop drilling → composition**: pass children/render props or colocate
   the state instead of threading a value through layers that don't care.
   Context is for genuinely ambient data, not a bypass for drilling.
5. **Verify by measuring**: after changes, the import graph for the module
   shrinks (who-imports-what diff) and its tests run without the app.
6. **Sever one edge at a time**: each cut is its own reviewable change with
   the before/after edge count — a multi-edge rewrite hides which cut
   fixed the symptom and which introduced it.

## Checkpoints

- Public surface of the module minimized; internals unreachable by import.
- No new shared mutable state introduced; existing ones split or merged.
- Behavior unchanged — the refactor is verified by the existing suite.
- Each severed edge recorded with its before/after count.

## Done-when

- The dependency list between the two modules is explicitly smaller, stated
  before/after, and all tests + build remain green.
