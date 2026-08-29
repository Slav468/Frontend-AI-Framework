# Template: SCSS Component Partial

Baseline scaffold for a component's SCSS partial following the 7-1 architecture.

## Template

```scss
@use '../abstracts/variables' as *;
@use '../abstracts/mixins' as *;

.thing {
  padding: $spacing-md;
  color: var(--color-text, $color-text);

  &__title {
    font-size: $font-size-lg;
  }

  &--active {
    color: var(--color-primary, $color-primary);
  }

  &:hover {
    opacity: 0.9;
  }

  @include respond-to('md') {
    padding: $spacing-lg;
  }
}
```
