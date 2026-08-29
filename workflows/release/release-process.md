# Workflow: Release

Run when preparing a release/deployment to production.

## Steps

- Confirm all planned changes for the release are merged and the build is green.
- Run the production-readiness review (`skills/quality/production-review.md`).
- Bump version numbers/changelog per the project's convention.
- Deploy to a staging environment first if available; verify critical flows before promoting to production.
- Tag the release in git.
