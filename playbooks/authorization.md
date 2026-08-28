---
name: Authorization
type: playbook
version: 0.7.0
---

# Authorization

## Purpose

Role/scope-based access control applied at every boundary.

## Scenario specifics

- Model roles/permissions explicitly (RBAC roles vs permission claims); grants live in one module.
- Enforce server-side on every API/route; UI hides/shadows actions but never grants.
- Hierarchies: admin overrides, org-scoping of owned resources.
- Unauthorized UX: redirect to login vs forbidden page vs graceful disable.

## Common pitfalls

- Only hiding UI without server checks; permission drift after roles change.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
