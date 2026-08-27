---
name: Shadcn Blocks
description: Reuse battle-tested, accessible UI sections/blocks (buttons, dialogs, dropdowns, data tables, complex forms) from shadcn/ui-style component libraries, choosing over building from scratch.
tags:
  - ui
---

# Shadcn Blocks

## Purpose

Build UI faster and more consistently by reusing existing accessible components
and section blocks rather than recreating them — while keeping the design specific
(tie into frontend-design).

## Workflow

1. Identify the UI pattern needed: button, dialog, dropdown/select, data table,
   form, card, nav, hero, pricing, dashboard section, e-commerce flow.
2. Prefer existing project components (design-system) first; then a known
   shadcn/ui-style block library if present/thematized; else build the minimal
   custom component.
3. Integrate the block with the project's design tokens/theme (button variants,
   radii, spacing via the theme).
4. Wire behavior: data table → sorting/filtering/pagination; form → RHF + Zod;
   dialog → focus trap + Esc; dropdown → position handling.
5. Validate a11y (focus, keyboard, aria-expanded), responsive, reduced-motion.

## Guidelines

- One button/tooltip/dropdown/modal style per project — reuse the same base.
- Do not copy a block's inline colors; restyle via tokens so it matches the brand.
- Prefer the smallest section that satisfies the requirement (see
  complexity-minimalism policy).

## Guardrails

- Don't add a heavy component library if a lighter existing pattern works.
- Keep accessible by default (semantics, labels, keyboard) — don't rely on the
  library alone for a11y.
- Validate behavior, not just appearance, on integration.
