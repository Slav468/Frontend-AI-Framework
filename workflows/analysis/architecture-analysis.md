---
name: Architecture Analysis
type: workflow
category: analysis
---

# Architecture Analysis

## When to use

- Evaluating whether a codebase's layering and boundaries still serve its
  growth, before or during a large change.
- A codebase where "everything imports everything" makes change costs equal.

## Category specifics

- Check the dependency direction: UI → logic → data, with no leaks back
  (`rules/architecture/architecture.md`).
- Verify feature boundaries: does each feature own its components, hooks,
  types and tests? Is there a shared `utils` dumping ground?
- Look for framework-coupled business logic embedded in components and for
  data access scattered outside a service layer.
- Separately judge the seams: is there a single entry point per feature?
  Can one feature be extracted without a rewrite?

## Done-when

- The layering, dependency direction and boundary health are assessed with
  concrete examples, and the 2–3 highest-leverage structural changes (if
  any) are named with their cost.
