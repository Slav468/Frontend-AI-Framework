# SCSS Rules

Conventions for projects using SCSS/Sass.

## Organization

- One partial per component/section; import through a single entry point (`main.scss`).
- Use variables for colors, spacing, and typography instead of repeating raw values.

## Nesting

- Limit nesting to 3 levels deep — deeper nesting signals the selector should be split or the markup restructured.
- Use `&` for state/modifier selectors (`&:hover`, `&.is-active`), not full re-declarations.

## Mixins/Functions

- Extract repeated patterns (media queries, common layouts) into mixins — but avoid mixins for single-use styles.
