---
name: Release Preparation
type: workflow
category: release
---

# Release Preparation

## When to use

- Getting a release candidate out: everything merged, verified, versioned.

## Category specifics

- Confirm the planned changes are merged and the build is green; run the
  project's full validation (not just the touched area).
- Update version and changelog per the project's convention (semver; each
  entry user-visible, tying changes to commits).
- Run a production-readiness pass (`skills/quality/production-review.md`):
  secrets, errors, CWV, a11y, docs.
- Deploy to staging first and verify the critical flows there before
  production.

## Done-when

- The candidate is validated end-to-end, version/changelog are consistent, and
  staging verification passed — production promotion is a decision away.
