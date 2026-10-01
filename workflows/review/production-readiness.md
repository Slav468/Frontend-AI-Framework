---
name: Production Readiness
type: workflow
category: review
---

# Production Readiness

## When to use

- A feature or release candidate is about to ship; the question is "would I be
  comfortable operating this at 3am?"

## Category specifics

- Run the combined gate: security review (no secrets, authz on every protected
  path), error handling (no silent failures), logging (correlated, no PII),
  and performance (baseline + no obvious regression)
  (`skills/quality/production-review.md`).
- Check operational signals: errors are reachable in a tracking service, the
  app survives its failure states, and the release has a rollback defined.
- Verify accessibility and core user journeys end-to-end in a real browser.

## Done-when

- The candidate passes the security/error/observability/perf/A11y checkpoints
  and has a defined rollback — production promotion is a decision, not a hop.
