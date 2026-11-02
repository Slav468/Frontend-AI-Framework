---
name: Shadcn
description: Uses shadcn/ui components to build beautiful, accessible React applications. Leverages Radix UI primitives with Tailwind CSS for modern, responsive design patterns.
tier: extended
tags:
    - shadcn-ui
    - react
    - design
    - components
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT override component colors with inline styles — use Tailwind theme tokens.'
    - 'Do NOT skip accessibility — Radix primitives provide it, but you must use them correctly.'
    - 'Do NOT install all components — add only what you need to minimize bundle size.'
examples:
    - label: 'Button with primary/secondary variants'
      input: 'Need button component for React app'
      output: 'npx shadcn-ui@latest add button → component with variants, Tailwind classes, Radix accessibility'
---

# Shadcn

## Purpose

Build React applications using shadcn/ui components — accessible, customizable components built on Radix UI primitives with Tailwind CSS.

## When To Use

- Building new React applications with modern UI
- Adding components to an existing React project
- When you need accessible, beautifully designed UI components
- To quickly implement common UI patterns (buttons, inputs, dialogs, etc.)

## Method

1. **Select appropriate components** — Choose the right shadcn/ui components for your use case
2. **Implement with Tailwind CSS** — Apply responsive design patterns using Tailwind utilities
3. **Leverage Radix UI primitives** — Use accessible, unopinionated primitives under the components
4. **Customize and extend** — Modify components to fit your design requirements

## Method Details

- Use `npx shadcn-ui@latest add <component>` to install components
- Customize via Tailwind theme tokens (colors, radii, spacing)
- Extend components by composing Radix primitives
- Follow Radix accessibility patterns (focus management, ARIA)

## Checkpoints

- Components installed via shadcn CLI, not copied manually
- Tailwind theme tokens used for customization
- Radix accessibility patterns followed (focus, ARIA, keyboard)
- Only needed components installed (minimize bundle)
- Variants and customization follow project design tokens

## Done-when

- Required components are installed and configured
- Tailwind theme matches project design tokens
- Accessibility verified (focus, ARIA, keyboard navigation)
- Bundle size is minimal (only used components)
- Components integrate seamlessly with project

## See also

- `skills/ui/shadcn-blocks.md` — Reusable shadcn blocks
- `skills/ui/shadcn-migrate-radix-to-base.md` — Migration to Base UI
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming
- `skills/ui/frontend-design.md` — Frontend design
