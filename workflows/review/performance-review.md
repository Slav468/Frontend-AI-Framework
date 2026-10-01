---
name: Performance Review
type: workflow
category: review
---

# Performance Review

## When to use

- Reviewing changes for performance risk before merging, or an existing
  feature under a perf lens.

## Category specifics

- Judge by evidence: run the relevant measure (bundle diff, trace, Lighthouse)
  instead of debating hypotheticals
  (`skills/optimization/performance-audit.md`).
- Check the classic regressions in the diff: N+1 loops, missing dimensions/
  lazy-loading on images, re-render storms, new heavy dependencies, unbatched
  layout reads.
- Watch for measured vs. assumed: flag only what the numbers support.

## Done-when

- The concrete perf risks (and their evidence) are reported, and each has a
  fix or an accepted-with-reason decision.
