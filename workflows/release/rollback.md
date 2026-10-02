---
name: Rollback
type: workflow
category: release
---

# Rollback

## When to use

- A deployed change is misbehaving in production and must be undone fast.

## Category specifics

- Start from the risk plan (each release phase named its rollback condition) —
  act on the trigger, don't deliberate.
- Revert via the defined mechanism (git revert, feature flag, previous
  artifact) and confirm the rollback itself deployed; "rolled back" means
  verified in prod, not pushed locally.
- After stabilizing, capture the incident facts for review: what shipped,
  what broke, what the rollback trigger was.

## Done-when

- Production is back to the last known-good state, verified, and the incident
  is noted for follow-up — the release process is updated if the trigger
  mechanism failed.
