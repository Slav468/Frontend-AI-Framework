---
name: UI UX Pro Max
description: Creates professional UI/UX designs with advanced patterns and best practices. Covers complex layouts, interaction design, accessibility, and visual polish for premium product experiences.
tier: extended
tags:
    - ui
    - ux
    - design
    - professional
    - accessibility
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT skip accessibility — premium design must be inclusive by default.'
    - 'Do NOT over-animate — motion must serve purpose, not decoration.'
    - 'Do NOT ignore design tokens — hardcoded values prevent system scaling.'
examples:
    - label: 'SaaS dashboard redesign'
      input: '4 screens: overview, analytics, user management, settings'
      output: 'Pro design system: WCAG AA, micro-interactions, contrast ratios, type scale, component library'
---

# UI UX Pro Max

## Purpose

Create professional UI/UX designs for premium products with advanced patterns: complex layouts, interaction design, WCAG accessibility, and visual polish.

## When To Use

- Creating designs for premium products or client projects
- When you need advanced UI/UX patterns beyond basic layouts
- To ensure designs meet accessibility standards (WCAG)
- For complex product experiences requiring thoughtful interaction design

## Method

1. **Design complex layouts** — Create sophisticated page structures and information architectures
2. **Design interactions** — Define micro-interactions, transitions, animated states with purpose
3. **Ensure accessibility** — Implement WCAG AA compliance and inclusive design patterns throughout
4. **Add visual polish** — Refine details for premium, professional finish

## Output Includes

- High-fidelity screens for key product screens
- Interaction design specifications (animations, transitions, states)
- Accessibility compliance report (WCAG AA standards met)
- Color palette with contrast ratios
- Typography scale and hierarchy
- Component library overview
- Design system recommendations for development handoff

## Checkpoints

- Complex layouts are designed with clear information architecture
- Micro-interactions and transitions are defined with purpose
- WCAG AA compliance is verified throughout
- Color palette includes contrast ratios
- Typography scale and hierarchy are established
- Component library is documented

## Done-when

- High-fidelity screens for key screens are created
- Interaction specifications are documented
- WCAG AA compliance is verified
- Color palette with contrast ratios is complete
- Typography scale and hierarchy are established
- Component library overview is provided
- Design system recommendations are ready for development

## See also

- `skills/design/frontend-design.md` — Frontend design creation
- `skills/design/design-taste-frontend.md` — Design evaluation
- `skills/ui/accessibility-audit.md` — Accessibility audit
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming
