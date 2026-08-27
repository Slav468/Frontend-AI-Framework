---
name: Skill: Production-Readiness Review
description: Skill reference for: **Skill: Production-Readiness Review**.
---

# Skill: Production-Readiness Review

Skill reference for: **Skill: Production-Readiness Review**.

## When to Use

- Final review before a change ships to production.

## Steps

- Verify against `rules/general/production.md`: error handling, no debug logs, secrets in env vars, observability hooks present.
- Verify the change is easy to roll back if something goes wrong.
- Verify tests exist for new logic and the full test suite passes.

## Checklist Before Finishing

- All production-readiness checklist items pass before merge.
