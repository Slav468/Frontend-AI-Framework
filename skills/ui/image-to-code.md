---
name: image-to-code
description: Convert design images to production-ready code — extract layout, colors, typography, and components from screenshots/Figma exports and generate clean, accessible markup.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [image-to-code, design-to-code, figma, automation, frontend]
categories: [ui, automation, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT copy pixel values directly — map to design tokens.'
    - 'Do NOT ignore responsive behavior — design for all breakpoints.'
    - 'Do NOT skip accessibility — semantic HTML, alt text, focus order.'
examples:
    - label: 'Convert a landing page screenshot to React'
      input: 'Figma frame export of hero section'
      output: 'Semantic HTML structure, CSS variables for colors/spacing, responsive breakpoints, accessible heading hierarchy, optimized images'
---

# Image to Code

## Purpose

Transform design artifacts (screenshots, Figma exports, design files) into production-ready, accessible, maintainable code.
Bridge the design-development gap with automated extraction and intelligent code generation.

## When To Use

- Implementing designs from Figma/Sketch/Adobe XD
- Converting screenshots to code for legacy redesigns
- Rapid prototyping from design comps
- Design system component extraction

## Workflow

### 1. Prepare the Design

- Export assets at 2x/3x for raster images
- Use Figma's "Copy as SVG" for vectors
- Organize layers with semantic names (not "Rectangle 42")
- Mark components for reuse

### 2. Extract Design Tokens

```javascript
// Colors
const colors = {
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    background: '#ffffff',
    text: '#1f2937',
    // Map to tokens: color-primary-600, etc.
};

// Spacing
const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

// Typography
const typography = {
    h1: { size: 48, weight: 700, lineHeight: 1.1 },
    body: { size: 16, weight: 400, lineHeight: 1.5 },
};
```

### 3. Generate Semantic Structure

```tsx
// ❌ Div soup
<div className="hero">
  <div className="title">Welcome</div>
  <div className="subtitle">Get started</div>
  <button>Sign up</button>
</div>

// ✅ Semantic HTML
<header className="hero">
  <h1>Welcome</h1>
  <p>Get started with our platform</p>
  <button type="button">Sign up</button>
</header>
```

### 4. Implement Responsive Behavior

- Mobile-first CSS
- Container queries where appropriate
- Fluid typography with `clamp()`
- Flexbox/Grid for layout (not absolute positioning)

### 5. Accessibility by Default

- Alt text for all images (empty for decorative)
- Heading hierarchy (h1 → h2 → h3)
- Focus management
- ARIA labels where semantics insufficient
- Color contrast (WCAG AA minimum)

### 6. Optimize Assets

- WebP/AVIF with fallbacks
- `srcset`/`sizes` for responsive images
- Lazy loading for below-fold
- SVG optimization (SVGO)

## Tools & Automation

| Tool                  | Best For                            |
| --------------------- | ----------------------------------- |
| Figma DevMode         | Inspect, copy CSS, export assets    |
| Figma to Code plugins | Automated React/Vue/HTML generation |
| Anima, Locofy         | Full page conversion                |
| Custom scripts        | Team-specific token mapping         |

## Anti-patterns

- Do NOT copy pixel values directly — map to design tokens
- Do NOT ignore responsive behavior — design for all breakpoints
- Do NOT skip accessibility — semantic HTML, alt text, focus order
- Do NOT generate class names like `.hero-title-text` — use utility classes or CSS modules
- Do NOT hardcode colors — use CSS variables / design tokens

## Checkpoints

- [ ] Design tokens are extracted (colors, spacing, typography)
- [ ] Semantic HTML structure is generated (not divs everywhere)
- [ ] Accessibility (a11y) attributes are included (aria, alt, roles)
- [ ] Responsive breakpoints are defined and tested
- [ ] Component is styled via tokens, not hardcoded values
- [ ] No inline styles that bypass the design system

## Done-when

- Generated code passes HTML validation
- Component is accessible (WCAG 2.1 AA minimum)
- Responsive behavior matches design mock across breakpoints
- Code is production-ready (no TODOs, no placeholder logic)

## Combines With

- `ui/figma-to-code` for Figma-specific workflows
- `ui/frontend-design` for design decisions before coding
- `scss/create-component-styles` for styling approach
- `accessibility/implementation` for a11y validation
- `optimization/images` for asset optimization
