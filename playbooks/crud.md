---
name: Crud
type: playbook
version: 0.7.0
---

# Crud

## Purpose

Typed CRUD feature for one resource with all async states.

## Scenario specifics

- API surface: list (params/pagination/sort/filter), get, create, update, delete.
- Domain types + request/response schemas; optimistic vs refetch-on-mutate decision.
- States: loading (initial + loading-more), empty, error (per action), success/invalidated.
- Invalidate or update the list cache scoped to the resource after mutations.
- Delete confirmations, irreversible-action warnings, optimistic rollback.

## Common pitfalls

- List cache not invalidated after mutations; stale data shown.
- Forms that lose data when a validation error re-renders.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
