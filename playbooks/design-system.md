---
name: Design System
type: playbook
version: 0.7.0
---

# Design System

## Purpose

Cohesive component library shared across the product.

## Scenario specifics

- Tokens first (color/type/space/radius) — components consume tokens, not literals.
- Component inventory per pattern (button/input/modal/table/…) with states and variants.
- Documentation: props table, usage examples, a11y notes per component.
- Versioning of shared package; breaking-change policy and migration path.

## Common pitfalls

- Forking components per feature instead of extending the system; token drift.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
