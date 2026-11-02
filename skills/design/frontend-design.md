---
name: Frontend Design
description: Creates websites and interfaces with thoughtful visual design. Selects colors, fonts, grid system, and writes ready code. Suitable for landing pages, cabinets, forms, and product screens.
tier: core
tags:
    - design
    - ui
    - visual
    - colors
    - typography
    - layout
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT use generic "AI slop" aesthetics — purple gradients, centered-only layouts, uniform rounded corners, Inter-only typography.'
    - 'Do NOT skip design tokens — hardcoded colors/fonts cause drift.'
    - 'Do NOT ignore responsive behavior — design must work at all breakpoints.'
examples:
    - label: 'Landing page for coffee shop'
      input: 'Warm palette, readable typography, grid layout'
      output: 'Complete landing page: header, hero, features, testimonials, footer with CSS variables and responsive grid'
---

# Frontend Design

## Purpose

Create websites and interfaces with thoughtful visual design — from aesthetic direction to ready-to-use code. Covers color selection, typography, layout, and implementation.

## When To Use

- Creating landing pages, marketing sites, or product showcases
- Designing cabinet/administrator interfaces
- Building forms and product screens
- When you need a website with thoughtful visual design but don't want to focus on aesthetics alone

## Method

1. **Select color palette** — Choose appropriate colors based on project design system, brand, or create a new distinctive palette
2. **Choose typography** — Pick fonts and establish typographic hierarchy (headings, body text, captions)
3. **Design block layout** — Determine overall page structure using semantic HTML blocks and grid system
4. **Write ready code** — Generate actual HTML/CSS/JS code for the designed interface with CSS variables and responsive grid

## Anti-slop Guard Principles

- Distinctive palette, type, signature element — avoid generic "AI slop"
- No purple gradients, centered-only layouts, uniform rounded corners, Inter-only
- Design tokens for colors/spacing — no hardcoded values
- Responsive by default — mobile-first breakpoints

## Checkpoints

- Color palette is distinctive and documented with hex values
- Typography hierarchy is established (headings, body, captions)
- Layout uses semantic HTML and responsive grid
- Code uses CSS variables, not hardcoded values
- Responsive behavior verified at all breakpoints (320/768/1024/1440)
- Accessibility: contrast, focus, keyboard navigation

## Done-when

- Complete landing page/interface code is generated
- Visual direction passes anti-slop checks
- Code uses design tokens (CSS variables) not hardcoded values
- Responsive behavior works at all breakpoints
- Accessibility fundamentals verified

## See also

- `skills/design/design-taste-frontend.md` — Design evaluation
- `skills/design/web-design-guidelines.md` — Design guidelines
- `skills/ui/frontend-design.md` — UI frontend design
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming
