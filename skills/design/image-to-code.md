---
name: Image to Code
description: Converts design files (Figma, Sketch, etc.) to HTML/CSS/JSX code. Extracts measurements, colors, typography, and generates responsive code from design files.
tier: extended
tags:
    - design
    - figma
    - code-generation
    - handoff
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT guess measurements — extract exact values from design files.'
    - 'Do NOT hardcode design tokens — use CSS variables for colors/spacing.'
    - 'Do NOT ignore responsive behavior — design must adapt across breakpoints.'
examples:
    - label: 'Landing page from Figma'
      input: 'Figma file https://figma.com/file/abc123'
      output: 'HTML/CSS for hero: 40px padding, 320px button, #1976d2 primary, Roboto 16px/24px'
---

# Image to Code

## Purpose

Convert design files (Figma, Sketch, Adobe XD, etc.) into HTML/CSS/JSX code by extracting exact measurements, colors, typography, and generating responsive code.

## When To Use

- Converting Figma/Sketch designs to code
- Handoff from designers to development teams
- Rapidly prototyping from design files
- Reducing manual implementation time from designs

## Method

1. **Extract design measurements** — Pull exact spacing, dimensions, and layout information
2. **Extract colors and typography** — Get color values (hex, RGB) and font specifications (family, size, weight, line-height)
3. **Generate responsive code** — Create HTML/CSS or JSX that matches the design visually
4. **Maintain design consistency** — Ensure code follows original design specifications using CSS variables

## Output Includes

- HTML structure matching the design layout
- CSS with design-specific colors, typography, and spacing (using CSS variables)
- Component structure (JSX if React-based)
- Responsive breakpoints and media queries
- Notes on design decisions or assumptions
- Layer organization and naming conventions

## Checkpoints

- Exact measurements extracted from design files
- Colors captured as hex/RGB and implemented as CSS variables
- Typography specifications include font family, size, weight, line-height
- Responsive code generated with proper breakpoints
- Visual fidelity maintained against original design

## Done-when

- HTML/CSS/JSX code matches design visually
- Responsive behavior works across breakpoints
- Design tokens (CSS variables) used for colors/spacing
- Code is customizable and extensible
- Layer organization and naming conventions documented

## See also

- `skills/design/brandkit.md` — Brand identity
- `skills/design/frontend-design.md` — Frontend design creation
- `skills/ui/figma-to-code.md` — Figma to code
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming
