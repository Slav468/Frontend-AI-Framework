---
name: Multi Step Form
type: playbook
version: 0.7.0
---

# Multi Step Form

## Purpose

Long forms split into steps with guarded navigation and a summary.

## Scenario specifics

- Step model: ordered steps, current index, per-step validity, visited set.
- Navigation guards: cannot advance past an invalid step; back preserves values.
- State: single source (form store) vs per-step; persistence across refresh if required.
- Final review step before submit; submit progress visible from any step.
- Accessibility: step indicator semantics; focus moved on step change.

## Common pitfalls

- Data loss on back/refresh; fields validated at the wrong time.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
