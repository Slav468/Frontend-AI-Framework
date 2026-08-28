---
name: Role Management
type: playbook
version: 0.7.0
---

# Role Management

## Purpose

Admin UI for managing users, roles and permissions.

## Scenario specifics

- Model: users ↔ roles ↔ permissions; assignable scopes (org/project).
- UI: user list, role editor with permission matrix; conflict detection (inheritance).
- All mutations server-authorized; audit trail; prevent lockout (can't remove own admin).
- Preview effect of changes before save where helpful.

## Common pitfalls

- Client-side permission checks as the only guard; cascading role deletion without review.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
