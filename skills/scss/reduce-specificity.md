---
name: Reduce Specificity
description: Perform a focused CSS/SCSS task while preserving maintainable selectors, responsive behavior and design tokens.
tags:
  - scss
---

# Reduce Specificity

## Purpose

Deliver the outcome for **Reduce Specificity** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- SCSS/Sass styles, tokens, responsive layout or theming work.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the scss / styling checkpoints below inside each step.

## Checkpoints (scss / styling)

- Design tokens used; no magic values; file/partial architecture respected.
- Responsive approach (breakpoints/container queries) and `prefers-reduced-motion` handled.
- Focus-visible and interaction states styled consistently.

## Done-when

- Styles follow token/architecture conventions; no style regressions.
