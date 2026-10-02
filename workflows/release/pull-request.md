---
name: Pull Request
type: workflow
category: release
---

# Pull Request

## When to use

- Opening or preparing a PR, and making sure it is reviewable.

## Category specifics

- Keep the PR focused (one concern), sized for review, and self-explaining:
  description states the problem, approach and how it was verified.
- Run the author's own pre-merge checks: lint/typecheck/tests, plus the
  project's review skills for the touched area.
- Reference the issue and note remaining risks/assumptions; no debug leftovers.
- Rename/restructure and behavior changes are separate PRs.

## Done-when

- The PR has a clear description, a focused diff, green checks, and a summary
  of what changed, why, and what remains risky.
