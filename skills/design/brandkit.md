---
name: Brand Kit
description: Defines and maintains a brand's visual identity — logo, color palette, typography, and visual assets. Ensures consistency across all touchpoints and materials.
tier: core
tags:
    - brand
    - design
    - identity
    - visual-assets
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT skip contrast verification — inaccessible colors exclude users.'
    - 'Do NOT use inconsistent color naming — causes implementation drift.'
    - 'Do NOT omit clearspace rules — logo integrity requires protected space.'
examples:
    - label: 'Eco-friendly startup brand kit'
      input: 'Green primary, earth tones, system font stack'
      output: 'Complete brand kit: palette, typography, logo variations, usage guidelines, web/print specs'
---

# Brand Kit

## Purpose

Define and maintain a brand's visual identity — logo, color palette, typography, and visual assets — ensuring consistency across all touchpoints.

## When To Use

- Creating a new brand from scratch
- Refreshing or updating an existing brand identity
- Onboarding to a project with brand guidelines
- Designing new materials that must match the brand

## Method

1. **Define color palette** — Create primary, secondary, and accent colors with usage guidelines (hex, RGB, HSL, contrast ratios)
2. **Select typography** — Choose font families, weights, establish typographic hierarchy (headings, body, captions)
3. **Specify visual assets** — Document logo variations, icon styles, clearspace rules, minimum sizes
4. **Ensure consistency** — Provide guidelines for applying brand identity across web, mobile, print, and other touchpoints

## Output Includes

- Complete color palette with primary, secondary, accent colors, hex/RGB values, contrast ratios, usage rules
- Typography specification with font families, weights, sizes, line heights, hierarchical usage
- Logo usage guidelines (clearspace, minimum size, variation rules, unacceptable uses)
- Brand asset inventory and status
- Guidelines for consistent application across web, mobile, print, and other media

## Checkpoints

- Color palette includes primary, secondary, accent with hex/RGB and contrast ratios
- Typography scale defines font families, weights, sizes, line heights for all levels
- Logo variations documented with clearspace and minimum size rules
- Usage guidelines cover web, mobile, print, and other touchpoints
- Asset inventory is complete and current

## Done-when

- Complete color palette with contrast ratios is documented
- Typography specification with hierarchy is complete
- Logo usage guidelines include clearspace and variation rules
- Brand asset inventory is complete
- Guidelines cover all required touchpoints
- Team can implement brand consistently across all materials

## See also

- `skills/design/web-design-guidelines.md` — Web design guidelines
- `skills/design/design-taste-frontend.md` — Design evaluation
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming
- `skills/ui/frontend-design.md` — Frontend design
