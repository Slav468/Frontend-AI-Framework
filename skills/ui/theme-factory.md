---
name: Theme Factory
description: Apply consistent, professional color and font themes to artifacts (slides, docs, reports, landing pages). Choose from preset themes or generate a custom
theme on-the-fly.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags:
  - theme
  - styling
  - design
  - ui
  - color
  - typography
category: ui
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,html,md,mdx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT mix themes within a single artifact — pick one theme and apply it consistently.'
  - 'Do NOT use inline colors copied from a theme; apply through design tokens.'
  - 'Do NOT skip contrast and readability verification after applying a theme.'
examples:
  - label: 'Apply Ocean Depths theme to a slide deck'
    input: 'Slide deck needs professional maritime styling'
    output: 'Theme applied: Ocean Depths palette with consistent colors and fonts across all slides'
---

# Theme Factory

## Purpose

Apply consistent, professional styling to artifacts using curated themes. Each theme includes a cohesive color palette, complementary font pairings, and a distinct visual
identity suitable for different contexts and audiences.

## When To Use

- Styling slide decks, docs, reports, or HTML landing pages
- Applying a consistent visual identity across an artifact
- When a preset theme matches the desired aesthetic better than custom styling
- Generating a custom theme when none of the presets fit

## Method

1. **Show the theme options** — present available themes so the user can choose visually.
2. **Ask for theme selection** — get explicit confirmation before applying.
3. **Read the theme specification** — colors (hex codes), font pairings (headings + body), visual identity notes.
4. **Apply the theme consistently** — colors and fonts throughout the artifact, maintaining the theme's visual identity.
5. **Verify contrast and readability** — ensure text is legible on all backgrounds.
6. **If no preset fits, generate a custom theme** — name it descriptively based on its color/font character, then apply it.

## Checkpoints

- One theme selected and applied consistently across the entire artifact
- Colors from the theme specification (hex codes) used, not approximated
- Font pairings applied (headings and body)
- Contrast and readability verified after application
- Custom theme named descriptively when generated

## Done-when

- Theme applied to all relevant elements in the artifact
- Visual identity is consistent and matches the chosen theme
- Accessibility contrast ratios meet WCAG AA minimum
- User has confirmed the theme choice

## See also

- `skills/ui/frontend-design.md` — Choosing a distinctive aesthetic direction
- `skills/scss/tailwind-theme-builder.md` — Token-driven Tailwind theming
- `skills/scss/design-tokens.md` — Design token system
- `rules/styling/design-tokens.md` — Design token rules
