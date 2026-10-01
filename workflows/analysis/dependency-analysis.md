---
name: Dependency Analysis
type: workflow
category: analysis
---

# Dependency Analysis

## When to use

- Planning work that could ripple through the module graph (shared util,
  service layer change, migration).
- Auditing a feature for coupling before you touch it.

## Category specifics

- Map what the changed module imports and who imports it; classify as core
  (many dependents), internal or leaf.
- Hunt for cycles — circular imports are a design bug, not a smell
  (`rules/architecture/modularity.md`).
- Note hidden coupling: shared globals, deep imports into other features'
  internals, implicit ordering between modules.
- Estimate blast radius: which tests, features and call sites are affected
  by a signature change.

## Done-when

- The dependency graph of the affected area is drawn (core/leaf, cycles, deep
  imports), and the blast radius of the planned change is quantified.
