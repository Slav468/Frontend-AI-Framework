---
name: Shadcn Blocks
description:
    Reuse battle-tested, accessible UI sections/blocks (buttons, dialogs, dropdowns, data tables, complex forms) from shadcn/ui-style component libraries,
    choosing over building from scratch.
tags:
    - ui
tier: extended
---

# Shadcn Blocks

Build UI faster and more consistently by reusing existing accessible
components and section blocks rather than recreating them — while keeping the
design specific (tie into frontend-design).

## When To Use

- The screen needs a standard pattern: button, dialog, dropdown/select, data
  table, form, card, nav, hero, pricing, dashboard or e-commerce section.
- Building from scratch would duplicate a component the ecosystem already
  solves accessibly.

## Workflow

1. Identify the UI pattern needed: button, dialog, dropdown/select, data
   table, form, card, nav, hero, pricing, dashboard section, e-commerce flow.
2. Prefer existing project components (design-system) first; then a known
   shadcn/ui-style block library if present/thematized; else build the minimal
   custom component.
3. Integrate the block with the project's design tokens/theme (button
   variants, radii, spacing via the theme).
4. Wire behavior: data table → sorting/filtering/pagination; form → RHF + Zod;
   dialog → focus trap + Esc; dropdown → position handling.
5. Validate a11y (focus, keyboard, aria-expanded), responsive, reduced-motion.

## Guidelines

- One button/tooltip/dropdown/modal style per project — reuse the same base.
- Do not copy a block's inline colors; restyle via tokens so it matches the
  brand.
- Prefer the smallest section that satisfies the requirement (see
  complexity-minimalism policy).

## Checkpoints

- Lookup order respected: project design system → themed block library →
  minimal custom build.
- Block restyled through theme tokens; no inline colors copied from the
  library.
- Behavior wired and keyboard-tested (focus trap, Esc, aria-expanded), not
  just visually placed.

## Done-when

- The pattern renders with the project's visual identity (a stranger cannot
  tell it was a stock block), keyboard/ARIA behavior passes the interface
  review gate (`skills/ui/interface-guidelines.md`), and no duplicate
  one-off variant of an existing component was introduced.

## Guardrails

- Don't add a heavy component library if a lighter existing pattern works.
- Keep accessible by default (semantics, labels, keyboard) — don't rely on the
  library alone for a11y.
- Validate behavior, not just appearance, on integration.
