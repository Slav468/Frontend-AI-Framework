---
name: Migration
type: workflow
category: maintenance
---

# Migration

## When to use

- Moving from one version/technology/API to another while keeping the product
  working through the transition.

## Category specifics

- Write the migration plan with phases and a rollback condition per phase
  (`skills/architecture/migration-plan.md`) — never one irreversible step.
- Keep both paths live as long as feasible (feature flag / old-new switch);
  the cutover is a decision, not a surprise.
- Migrate data with verifiable counts: rows/documents/users moved vs. total,
  and a cleanup step for the old path.
- Verify each phase in the real environment before promoting the next.

## Done-when

- Every phase ran with its rollback defined, old state is verifiably gone
  (data + code + docs), and the new path is the only one documented.
