---
name: Admin Panel
type: playbook
version: 0.7.0
---

# Admin Panel

## Purpose

Internal management UI: list, edit, audit, permissions.

## Scenario specifics

- Focus on table-heavy listing, bulk actions, inline edit, filtering, exports.
- Role-based visibility of admin controls; every action server-authorized.
- Audit log of admin actions; confirmation for destructive operations.
- Performance for large datasets: virtualized tables, deferred charts.

## Common pitfalls

- Admin-only routes guarded only client-side; expensive list queries without pagination.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
