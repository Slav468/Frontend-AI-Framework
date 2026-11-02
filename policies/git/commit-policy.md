---
name: Commit Policy
description: Commit messages describe intent and follow the project's convention; unrelated features, refactors and formatting-only changes are never mixed in one commit.
tier: extended
tags:
    - git
    - workflow
---

# Commit Policy

Commit messages must describe intent and follow the project's convention.

Do not mix unrelated features, refactors and formatting-only changes.

## Branches

Work never lands on `main` directly. Cut a branch named for what it delivers —
`feat/…` for a feature, `fix/…` for a bug — and merge through a pull request.
The branch name is the first line of the change's description, so it carries the
intent, not a ticket number or a date.

The default branch is `main`. A host that still has git's `master` is renamed,
never kept alongside.
