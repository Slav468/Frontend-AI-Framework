# Page SCSS Template

Baseline scaffold for a page-level SCSS partial following the 7-1 architecture.
Shows proper `@use` imports and `var()` with fallbacks.

## Template

```scss
@use '../abstracts/variables' as *;
@use '../abstracts/mixins' as *;

.page {
    min-block-size: 100%;
    background-color: var(--color-bg, $color-bg);
    color: var(--color-text, $color-text);

    &__container {
        inline-size: min(100% - 2rem, var(--container-max-width, 75rem));
        margin-inline: auto;
    }

    @include respond-to($breakpoint-md) {
        &__container {
            inline-size: min(100% - 4rem, var(--container-max-width, 75rem));
        }
    }
}
```

## Key points

- **Always import with `@use`** — never `@import` (deprecated).
- **Every `var()` has a fallback** — `var(--color-bg, $color-bg)` bridges SCSS → CSS.
- **SCSS variables use `!default`** in the source partials so they can be overridden.
- Keep nesting shallow (≤3 levels) and use design tokens for all visual values.
