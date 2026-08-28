---
name: Forms
type: playbook
version: 0.7.0
---

# Forms

## Purpose

Validated forms with submission states and accessible errors.

## Scenario specifics

- Field model: typed values, per-field validation, cross-field rules (e.g. password match).
- Submission machine: idle → submitting → success | error (field + form errors).
- Accessible errors: `aria-invalid` + `role='alert'`, focus first invalid field.
- Use the project's form stack (react-hook-form + zod or equivalent); don't hand-roll state.
- Mode: client validation for UX, server validation as the real gate.

## Common pitfalls

- Clearing fields on an unrelated re-render; error text lost on resubmit.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
