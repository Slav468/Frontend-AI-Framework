---
name: Kanban
type: playbook
version: 0.7.0
---

# Kanban

## Purpose

Column/board view with drag-drop for workflow items.

## Scenario specifics

- Board model: columns (statuses), cards, ordering; server persistence (order index) on drop.
- Drag-drop a11y: keyboard alternative (move menu), focus management.
- Optimistic moves with rollback on failure; debounced persistence.
- Card details panel; column limits/warnings.

## Common pitfalls

- Ordering lost on refresh (no server column); drag unverifiable by keyboard.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
