---
name: Modal System
type: playbook
version: 0.7.0
---

# Modal System

## Purpose

Consistent, accessible modals/drawers across the app.

## Scenario specifics

- Root API (context + portal): open/close by id, stacked modals, no DIY per-feature engines.
- Focus trap, initial focus, return focus, `Escape` close, scroll lock, backdrop click policy.
- Semantics: `role='dialog'` + `aria-modal`, labelled by title.
- Lifecycle: lazy content, clean unmount, callbacks on open/close.

## Common pitfalls

- Multiple uncoordinated modal implementations; focus escaping the dialog.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
