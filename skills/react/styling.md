---
name: React Styling
description:
    Styling React components — CSS Modules discipline, className composition, dynamic styles via CSS variables, theming hooks, animation and responsive
    integration.
tier: extended
tags:
    - react
    - scss
---

# React Styling

Styling in React is CSS's job; components decide classes, not declare
appearance inline. The senior bar: scoped, cacheable styles with one path for
every dynamic value.

## When To Use

- Creating or refactoring component styles; adding dynamic visuals
  (progress, theme, position) or animation/responsive behavior.

## Method

1. **CSS Modules as the default**: `*.module.scss` imports give scoped,
   cacheable class maps (`styles.root`); global CSS only in the app shell
   (`layout.tsx` / `_app.tsx`) for resets and root variables. A plain
   non-module `.scss` import inside a component file leaks globally — lint
   against it. CSS-in-JS (Emotion/styled-components) only when the project
   already runs it and styles genuinely derive from runtime props; static
   styles in CSS-in-JS pay render-time cost for nothing.
2. **ClassName composition through one helper**: a `cn(...classes)` utility
   (project's `clsx`/`tailwind-merge` or local) filters `false`/`undefined`
   and joins — no raw template literals with `.trim()` hacks in JSX. One
   helper, used everywhere, keeps conditional-class bugs in one reviewable
   place.

```tsx
// ✅ Filtered composition
<div className={cn(styles.card, isActive && styles.active)} />

// ❌ Unfiltered template string
<div className={`${styles.card} ${isActive ? styles.active : ''}`.trim()} />
```

1. **Dynamic values as CSS variables, not inline style objects**: pass the
   varying number/position as a custom property via inline `style`
   (`{ '--progress':`${progress}%`} as CSSProperties`) and let the
   stylesheet consume `var(--progress, fallback)`. Inline style objects for
   whole rule sets bypass the cascade, defeat media queries, and re-create
   style objects every render.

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
```

1. **Theming via tokens, not prop drilling**: runtime theme switches ride
   CSS custom properties set at the root (see
   `skills/react/design-tokens.md`); components never receive a `theme` prop
   just to pick colors.
2. **Animation and responsiveness stay in CSS**: enter/exit/loop animations
   via SCSS classes and toggled state (`skills/scss/animations.md`); JS
   orchestration (framer-motion) only for gesture/sequence work CSS cannot
   express. Breakpoints via the project's mixin, mobile-first
   (`skills/scss/responsive-layout.md`); container queries for components
   whose layout depends on their container, not the viewport.

```scss
.card {
    padding: var(--space-sm, 0.5rem);

    @include breakpoint(md) {
        padding: var(--space-lg, 1rem);
    }
}
```

## Checkpoints

- Component styles scoped via `*.module.scss`; no component-level global
  imports.
- Conditional classes via one `cn` helper; dynamic values via CSS variables,
  not inline style objects.
- Theming through root-level CSS variables; animation/breakpoints in CSS.

## Done-when

- Removing the component removes all its styles (no orphan globals), a grep
  finds no inline color/px style objects in the diff, and theme/breakpoint
  changes require no component edits.
