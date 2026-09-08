---
name: Release Process
type: workflow
category: release
---

# Release Process

## When to use

- Preparing a release/deployment to production — regular or patch.

## Category specifics

- Entry gate: all planned changes are merged, the build is green, tests pass.
  A red main branch is not a release base — fix or de-scope first.
- Run the production-readiness review (`skills/quality/production-review.md`)
  for anything user-facing; a patch release with a one-line change may skip
  it consciously, "it's small" is not the reason.
- Version bump + changelog follow the project's convention and cover every
  user-visible change; the changelog is written for users, not as a commit
  list.
- Staging before production when it exists: verify critical flows there, and
  know the rollback path *before* promoting — a release without a rollback
  plan is a bet, not a process.
- Tag the release in git after the version bump; the tag is the identity the
  changelog and rollbacks refer to.
- After promotion, hand over to `workflows/release/post-release-verification.md`
  — "deployed" is not "works".

## Done-when

- The build is green, the readiness review passed (or was consciously
  skipped), versions/changelog are consistent, the release is tagged, and
  post-release verification is scheduled or done.

---
