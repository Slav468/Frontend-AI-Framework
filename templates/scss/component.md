# Component SCSS Template

Baseline scaffold for a component's SCSS partial following the 7-1 architecture.
Shows proper `@use` imports, `var()` with fallbacks, and design token usage.

## Template

```scss
@use '../abstracts/variables' as *;
@use '../abstracts/mixins' as *;

.component {
    display: block;
    padding: $spacing-md;
    color: var(--color-text, $color-text);

    &__element {
        font-size: $font-size-md;
    }

    &--modifier {
        color: var(--color-primary, $color-primary);
    }

    &:hover {
        opacity: 0.9;
    }

    @include respond-to($breakpoint-md) {
        padding: $spacing-lg;
    }
}
```

## Key points

- **Always import with `@use`** — never `@import` (deprecated).
- **Every `var()` has a fallback** — `var(--color-text, $color-text)` bridges SCSS → CSS.
- **SCSS variables use `!default`** in the source partials so they can be overridden.
- Keep nesting shallow (≤3 levels) and use design tokens for all visual values.
