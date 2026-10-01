---
name: Hotfix
type: workflow
category: release
---

# Hotfix

## When to use

- A production blocker needs a fast, small fix outside the normal cycle.

## Category specifics

- Keep the hotfix minimal and surgical: the smallest change that removes the
  blocker — no refactors, no scope creep.
- Reproduce and prove the root cause before patching (`skills/debugging/debug-process.md`).
- Route it through the same safety net as any change (tests, build, a focused
  review) at emergency speed, not zero checks.
- Prepare the follow-up: the permanent fix and the regression that explains
  why the hotfix path existed.

## Done-when

- The blocker is gone in production, the patch passed the checks, and the
  permanent fix/regression prevention is queued with an owner.
