---
name: Theme
type: playbook
version: 0.7.0
---

# Theme

## Purpose

Theming (light/dark/custom) implemented through tokens.

## Scenario specifics

- Token sets (light/dark) mapped to the same component consumers; no component-level color switching.
- Theme source: system preference, manual toggle, persisted choice — with fallback order.
- Contrast compliance in both themes; `color-scheme` set; images needing theme variants.
- No flash on load (inline early theme script) and no layout shift switching themes.

## Common pitfalls

- Hardcoded colors in components; theme-class detection before hydration (FOUC).

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
