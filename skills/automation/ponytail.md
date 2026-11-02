---
name: ponytail
description: Ponytail — a lightweight, zero-dependency CSS-in-JS solution for scoped, performant styling. Generate unique class names, handle media queries, and extract critical CSS at build time.
tier: extended
source: dietrichgebert/ponytail
license: unknown - verify
modified: 2026-10-31
tags: [css-in-js, styling, ponytail, scoped-css, build-time, zero-dependency]
categories: [automation, frontend, styling, build]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT use for global styles — use CSS modules or global CSS instead.'
    - 'Do NOT skip the build step — runtime extraction defeats the purpose.'
    - 'Do NOT mix with other CSS-in-JS solutions — pick one approach.'
examples:
    - label: 'Style a button component with Ponytail'
      input: 'Component needing scoped styles with hover/active states'
      output: 'Unique class names generated, critical CSS extracted, zero runtime overhead'
---

# Ponytail (CSS-in-JS)

## Purpose

Ponytail is a lightweight, zero-runtime CSS-in-JS library that generates unique scoped class names at build time.
It extracts critical CSS during compilation, eliminating runtime overhead while providing full TypeScript support and a familiar CSS syntax.

## When To Use

- Component-scoped styling without CSS Modules
- Projects wanting zero-runtime CSS-in-JS
- Type-safe styling with Theme UI compatible tokens
- Migration from styled-components/emotion seeking smaller bundle

## Installation & Setup

```bash
npm install ponytail
# or
pnpm add ponytail
```

```typescript
// vite.config.ts or webpack.config.js
import { defineConfig } from 'vite';
import ponytail from 'ponytail/vite';

export default defineConfig({
    plugins: [ponytail()],
});
```

## Basic Usage

### Styled Components

```tsx
import { css } from 'ponytail';

const buttonStyles = css`
    padding: 8px 16px;
    border-radius: 4px;
    background: var(--color-primary);
    color: white;
    border: none;
    cursor: pointer;
    transition: background 150ms ease;

    &:hover {
        background: var(--color-primary-hover);
    }

    &:active {
        background: var(--color-primary-active);
    }

    &:focus-visible {
        outline: 2px solid var(--color-focus);
        outline-offset: 2px;
    }
`;

export function Button({ children, ...props }) {
    return (
        <button
            className={buttonStyles}
            {...props}
        >
            {children}
        </button>
    );
}
```

### With Theme Tokens

```tsx
import { css } from 'ponytail';
import { theme } from '@/theme';

const cardStyles = css`
    padding: ${theme.space[4]};
    background: ${theme.colors.surface};
    border-radius: ${theme.radii.md};
    box-shadow: ${theme.shadows.sm};

    @media (min-width: ${theme.breakpoints.md}) {
        padding: ${theme.space[6]};
    }
`;
```

### Variants with `cx` (classnames helper)

```tsx
import { css, cx } from 'ponytail';

const base = css`
    font-weight: 500;
    border-radius: 4px;
    padding: 8px 16px;
`;

const variants = {
    primary: css`
        background: var(--color-primary);
        color: white;
    `,
    secondary: css`
        background: var(--color-secondary);
        color: white;
    `,
    ghost: css`
        background: transparent;
        color: var(--color-text);
    `,
};

function Button({ variant = 'primary', ...props }) {
    return (
        <button
            className={cx(base, variants[variant])}
            {...props}
        />
    );
}
```

## Key Features

| Feature            | Description                              |
| ------------------ | ---------------------------------------- |
| **Zero Runtime**   | All CSS extracted at build time          |
| **Scoped Classes** | Unique hashes prevent collisions         |
| **TypeScript**     | Full type inference for theme tokens     |
| **Media Queries**  | Standard CSS syntax in template literals |
| **Critical CSS**   | Auto-extracted for above-the-fold        |
| **Source Maps**    | Debug original CSS in DevTools           |

## Build Output

```css
/* Generated .ponytail.css */
._buttonStyles_abc123 { padding: 8px 16px; border-radius: 4px; ... }
._buttonStyles_abc123:hover { background: var(--color-primary-hover); }
._cardStyles_def456 { padding: 16px; background: var(--color-surface); ... }
@media (min-width: 768px) { ._cardStyles_def456 { padding: 24px; } }
```

## Migration from styled-components

```tsx
// Before (styled-components)
import styled from 'styled-components';
const Button = styled.button`...`;

// After (Ponytail)
import { css } from 'ponytail';
const buttonStyles = css`...`;
const Button = ({ children, ...props }) => (
    <button
        className={buttonStyles}
        {...props}
    >
        {children}
    </button>
);
```

## Anti-patterns

- Do NOT use for global styles — use CSS modules or global CSS instead
- Do NOT skip the build step — runtime extraction defeats the purpose
- Do NOT mix with other CSS-in-JS solutions — pick one approach
- Do NOT use for dynamic styles that require runtime computation — use CSS variables instead

## Checkpoints

- [ ] CSS is extracted at build time with zero runtime overhead
- [ ] Scoped class names are unique — no collisions across components
- [ ] TypeScript types are available for theme tokens and generated classes
- [ ] Media queries compile correctly inside template literals
- [ ] Critical CSS is extracted for above-the-fold content
- [ ] Bundle size impact is within budget

## Done-when

- All component styles produce unique scoped classes at build time
- No runtime CSS-in-JS engine in the browser bundle
- Theme tokens are type-safe and swappable
- Critical CSS is inlined for first render
- Component compiles without errors

## Combines With

- `scss/create-component-styles` for styling patterns
- `react/create-component` for component creation
- `scss/design-tokens` for token integration
- `optimization/css-refactor` for CSS optimization
