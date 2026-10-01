---
name: Architecture Review
type: workflow
category: review
---

# Architecture Review

## When to use

- Reviewing a large change or a plan for structural health, or auditing a
  codebase before major work.

## Category specifics

- Check dependency direction and feature boundaries against the rules
  (`rules/architecture/architecture.md`, `rules/architecture/modularity.md`).
- Look for coupling signals: deep imports, shared globals, cyclic imports,
  logic embedded in components, duplicated services.
- Evaluate whether the change honors existing abstractions or bypasses them.
- State the cost/benefit: a pragmatic exception with a reason beats purity.

## Done-when

- Structural health is assessed with concrete examples, highest-leverage
  issues are named with their cost, and the review is decision-useful.
