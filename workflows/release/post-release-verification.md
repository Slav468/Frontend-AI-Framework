---
name: Post Release Verification
type: workflow
category: release
---

# Post Release Verification

## When to use

- After a production deployment, confirming it actually landed and behaves.

## Category specifics

- Verify in production, not just staging: the release is live on real URLs and
  the critical user journeys work for real users.
- Watch the production signals for the first hours: errors (tracking service),
  performance (field CWV), and the deploy-specific behaviors.
- Compare against the pre-release baseline; a new error class or a CWV
  regression is a finding even if nothing "broke" visibly.
- Log the verification evidence with the release.

## Done-when

- The release is confirmed live, critical journeys exercised, field signals
  reviewed against baseline, and any anomaly routed to an owner.
