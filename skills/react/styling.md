---
name: React Styling
description: Styling React components — CSS Modules, SCSS, className composition, dynamic styles via CSS variables, theming, animation and responsive integration.
tier: core
tags:
  - react
  - scss
---

# React Styling

Patterns for styling React components with CSS, SCSS, and CSS-in-JS.

## CSS Import Strategies

### CSS Modules

```tsx
import styles from './Button.module.scss';

function Button({ children }: ButtonProps) {
    return <button className={styles.root}>{children}</button>;
}
```

### Global Styles

- Import global CSS only in `_app.tsx` or `layout.tsx` (Next.js)
- Never import `.scss` files in component files that aren't `.module.scss`

### CSS-in-JS

- Use Emotion or styled-components for dynamic styles that depend on props
- Avoid CSS-in-JS for static styles — CSS Modules/SCSS is more cacheable

## ClassName Composition

```tsx
// ✅ Good: utility function
function cn(...classes: (string | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

// Usage
<div className={cn(styles.card, isActive && styles.active)} />

// ❌ Avoid: inline expressions without filtering
<div className={`${styles.card} ${isActive ? styles.active : ''}`.trim()} />
```

## Dynamic Styles with CSS Variables

- Set CSS custom properties via inline styles for dynamic values
- Define base values in SCSS as fallbacks

```tsx
function ProgressBar({ progress }: { progress: number }) {
  return (
    <div
      className={styles.progress}
      style={{ '--progress': `${progress}%` } as React.CSSProperties}
    >
      <div className={styles.fill} />
    </div>
  );
}

/* SCSS */
.progress {
  background: var(--color-progress-bg, #e5e7eb);
  position: relative;

  .fill {
    width: var(--progress, 0%);
    background: var(--color-primary, #3b82f6);
  }
}
```

## Theming

- Pass theme context to components that need it
- Use CSS custom properties for runtime theme switches
- See `skills/react/design-tokens` for token-to-CSS-var mapping

## Animation Integration

- Define base animations in SCSS (see `skills/scss/animations`)
- Trigger animations via className toggles, not runtime JS
- Use `framer-motion` for complex orchestration, basic animations stay in CSS

## Responsive Patterns

- Use SCSS mixins for breakpoints (see `skills/scss/responsive-layout`)
- Mobile-first approach: start with base styles, add `@include breakpoint(md)` overrides
- Container queries for component-level responsiveness

```tsx
import styles from './Card.module.scss';

function Card({ children }: CardProps) {
    return <div className={styles.card}>{children}</div>;
}
```

```scss
.card {
    padding: var(--space-sm, 0.5rem);

    @include breakpoint(md) {
        padding: var(--space-lg, 1rem);
    }

    @include breakpoint(lg) {
        padding: var(--space-xl, 1.5rem);
    }
}
```
