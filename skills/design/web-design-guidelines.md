---
name: Web Design Guidelines
description: Provides a set of concrete design guidelines for the web — spacing systems, color palettes, typography scales, and component patterns. Helps maintain design consistency across pages and products.
tier: core
tags:
    - design
    - guidelines
    - visual-design
    - consistency
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT create guidelines without enforcement — unenforced guidelines are suggestions.'
    - 'Do NOT skip token integration — guidelines must map to design tokens for implementation.'
    - 'Do NOT document without examples — abstract rules are hard to follow.'
examples:
    - label: 'E-commerce design guidelines'
      input: 'New e-commerce website'
      output: 'Guidelines: 4-step spacing scale, primary #0066ff with contrast, typography scale, component patterns'
---

# Web Design Guidelines

## Purpose

Establish and maintain concrete web design guidelines: spacing systems, color palettes, typography scales, and component patterns for consistency across pages and products.

## When To Use

- Establishing design guidelines for a new project
- Documenting existing design systems
- Onboarding new team members to design conventions
- When you need consistency across multiple pages or products

## Method

1. **Define spacing systems** — Establish consistent spacing scales and units (e.g., 4px base: 4, 8, 16, 24, 32)
2. **Create color palettes** — Define primary, secondary, accent colors with hex values, contrast ratios, and usage rules
3. **Establish typography scales** — Set font sizes, line heights, and hierarchical typography (H1-H6, body, caption)
4. **Document component patterns** — Create guidelines for reusable UI components with usage examples

## Output Includes

- Complete spacing system with scale and application rules
- Color palette with hex values, contrast ratios, and usage guidelines
- Typography scale with font sizes, line heights, and hierarchical usage
- Component pattern library with usage examples and conventions
- Guidelines document ready for team adoption
- Reference implementation examples

## Checkpoints

- Spacing system uses consistent base unit and scale
- Color palette includes contrast ratios and usage rules
- Typography scale defines hierarchy (H1-H6, body, caption)
- Component patterns have usage examples and conventions
- Guidelines are integrated with design tokens for implementation

## Done-when

- Spacing system with scale is documented
- Color palette with contrast ratios is complete
- Typography scale with hierarchy is established
- Component pattern library with examples is created
- Guidelines document is ready for team adoption
- Design token integration is verified

## See also

- `skills/design/brandkit.md` — Brand identity
- `skills/design/design-taste-frontend.md` — Design evaluation
- `skills/design/frontend-design.md` — Frontend design creation
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming
