---
name: Legacy Cleanup
type: workflow
category: maintenance
---

# Legacy Cleanup

## When to use

- Removing dead code, deprecated patterns or orphaned modules flagged in
  reviews (`skills/quality/dead-code-review.md`).

## Category specifics

- Prove dead before deleting: search usages (including dynamic imports, string
  references), confirm nothing reachable imports it.
- Delete code and its docs/tests/references together — orphaned docs are how
  legacy comes back.
- Check historical patterns: things "kept for later" get a stated reason or
  get removed.
- Keep cleanup scoped and reviewable; large removals separate from features.

## Done-when

- The target is verified unreachable, removed with its docs/tests, and the
  build/tests are green with zero dangling references.
