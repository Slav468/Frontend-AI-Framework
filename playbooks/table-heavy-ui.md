---
name: Table Heavy Ui
type: playbook
version: 0.7.0
---

# Table Heavy Ui

## Purpose

Dense data tables: sort, filter, pagination, selection, edit.

## Scenario specifics

- Column model: definition, sortable/filterable, formatter; typed row data.
- Selection: single/multi, cross-page, select-all semantics and limits.
- Inline edit with cell-level validation vs row-form; bulk actions.
- A11y: table semantics, sort indicators, keyboard nav for row actions.

## Common pitfalls

- All rows rendered without virtualization; column sort state not in URL.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
