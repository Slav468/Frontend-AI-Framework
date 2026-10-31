---
name: Brand Guidelines
description: Apply official brand colors and typography to artifacts. Use when brand colors, style guidelines, visual formatting, or company design standards must be
followed.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags:
  - brand
  - branding
  - typography
  - colors
  - design
  - ui
category: ui
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,html,md,mdx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT substitute brand colors with similar-looking alternatives — use exact hex values.'
  - 'Do NOT mix brand fonts with non-brand fonts in the same artifact.'
  - 'Do NOT apply brand colors without checking contrast ratios.'
examples:
  - label: 'Apply Anthropic brand to a landing page'
    input: 'Landing page needs Anthropic brand styling'
    output: 'Brand colors (#141413, #faf9f5, #d97757, etc.) and typography (Poppins headings, Lora body) applied consistently'
---

# Brand Guidelines

## Purpose

Apply official brand identity — colors, typography, and visual style — to artifacts so they match company or project design standards. Ensures consistency and brand
fidelity across all outputs.

## When To Use

- Brand colors or style guidelines must be applied
- Visual formatting must follow company design standards
- An artifact needs a specific company's look-and-feel
- Typography must match brand specifications

## Method

1. **Identify the brand specification** — brand colors (hex values), typography (font families, sizes, weights), and visual rules.
2. **Apply brand colors** — use exact hex values for main colors (text, backgrounds) and accent colors.
3. **Apply brand typography** — headings use the brand heading font, body text uses the brand body font, with appropriate fallbacks.
4. **Apply text styling** — smart color selection based on background (light text on dark backgrounds, dark text on light backgrounds).
5. **Apply shape and accent colors** — non-text shapes use accent colors, cycling through the brand accent palette.
6. **Verify contrast and readability** — ensure all text meets accessibility standards.

## Checkpoints

- Brand colors applied with exact hex values (no approximations)
- Brand fonts applied (headings and body with appropriate fallbacks)
- Text hierarchy preserved (heading sizes, body sizes, weights)
- Contrast ratios verified (WCAG AA minimum)
- Brand visual identity consistent across the artifact

## Done-when

- All brand colors and typography applied consistently
- User has confirmed the branding matches their specification
- Accessibility contrast requirements met

## See also

- `skills/ui/frontend-design.md` — Choosing a distinctive aesthetic direction
- `skills/ui/theme-factory.md` — Applying preset themes to artifacts
- `skills/scss/tailwind-theme-builder.md` — Token-driven Tailwind theming
- `skills/ui/typography-review.md` — Typography review
