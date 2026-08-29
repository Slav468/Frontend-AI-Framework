# SCSS Standard

Verifiable styling conventions: tokens, architecture, responsive behavior.

## Requirements

1. **Tokens, not magic values.** Colors, spacing, radii, shadows and type scale
   come from the design-token layer (variables/CSS custom properties). No
   ad-hoc hex/rgb in components. **Every `var()` must include a fallback**
   (`var(--color-text, #1a1a1a)`) — the fallback is the safe default if the
   theme scope is missing. SCSS token variables must use `!default`.
2. **Architecture.** Follow the project's file structure (partials: tokens,
   base, components, utilities; or `@use` modules). No deep nesting beyond
   3 levels; prefer explicit class names and low specificity.
3. **Naming.** Follow the project's methodology chosen per
   `rules/styling/naming-methodology.md` (BEM `block__element--modifier` /
   ITCSS / CSS Modules / utility-first — detect → ask → record). Consistent,
   descriptive, no single-letter/generic names; never mix methodologies in
   one codebase.
4. **Selectors.** No tag selectors (`p`, `a`) outside content-specific rules;
   no ID selectors for styling; no inline combinations (`.content-box.wide-box`);
   media queries placed inside the selector block they modify.
5. **Mixins/functions.** Extract repeated patterns into mixins with default
   argument values; use dash notation for names; prefer `@function` for value
   computation; use `%` placeholder for extend-only styles.
6. **File naming and imports.** Partials start with `_`, lowercase with dash
   notation; no direct `.css` imports; mixin/function partials emit no CSS.
7. **Responsive.** Mobile-first; use breakpoints from tokens. Prefer modern
   approaches where supported (container queries, `clamp()` for fluid type) over
   copy-paste media-query stacks.
8. **Motion.** Animation on compositor-only properties (`transform`, `opacity`);
   respect `prefers-reduced-motion` (disable/scale down non-essential).
9. **Focus and states.** Visible `:focus-visible` styles; hover/active/disabled
   states defined for every interactive element.
10. **Scoping.** Leave styles scoped to their component; no global resets inside
    feature components.

## Verification

- Build passes with stylelint (or equivalent); no unknown vars/undefined tokens
  (`stylelint-config` + `selector-class-pattern`).
- Visual regression or responsive review on the changed components.
- No `!important` (unless token-level override) and no inline `style` for
  themable values.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.

See `rules/styling/scss.md`, `rules/styling/scss-architecture.md`,
skills `scss/*`, snippets `scss/*`.
