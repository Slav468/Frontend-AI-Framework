---
name: Dependency Update
type: workflow
category: maintenance
---

# Dependency Update

## When to use

- Upgrading a dependency (patch/minor/major), adding a new package, or
  answering "is this dependency still justified?".

## Category specifics

- Check the changelog/breaking changes before a major: highlight breaking
  usage in THIS codebase, not the whole release notes
  (`skills/api/..., dependency policy`).
- Run the package manager's audit and review `postinstall` scripts for new
  packages — an audit pass does not mean a new package is safe
  (`skills/quality/security-review.md`).
- Keep version bumps as their own commit; verify the app (types, build,
  affected tests) against the new version before considering it done.

## Done-when

- The dependency is on the target version, breaking changes assessed against
  this codebase, audit findings addressed, and the app verified.
