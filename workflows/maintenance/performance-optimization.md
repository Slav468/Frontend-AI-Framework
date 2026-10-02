---
name: Performance Optimization
type: workflow
category: maintenance
---

# Performance Optimization

## When to use

- Performance is slow or a vital is failing — with a metric as the contract.

## Category specifics

- Follow MEASURE → IDENTIFY → FIX → VERIFY → GUARD
  (`skills/optimization/core-web-vitals.md`): baseline first, then the actual
  bottleneck, never the assumed one.
- Optimize one thing at a time; re-measure with the same method and conditions;
  revert anything that didn't beat the baseline.
- Guard the win: a CI budget or field monitor, or it regresses silently next
  sprint.

## Done-when

- The failing metric is within threshold (or the structural gap is named with
  its owner), before/after numbers exist, and a regression guard is in place.
