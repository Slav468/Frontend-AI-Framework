# CSS Rules

Baseline CSS conventions, framework-independent.

## Structure

- Prefer class selectors over IDs and element selectors for styling hooks.
- Keep specificity low and flat: `:where()` for zero-specificity defaults, `@layer` to order the cascade (base < components < utilities) instead of specificity wars;
  avoid deep selector nesting and `!important` (justify the rare exception in a comment).
- Group related declarations logically (box model, typography, color, positioning).
- Use logical properties (`margin-inline`, `padding-block`, `inset-inline-start`) so layouts survive RTL/localization.

## Variables (Custom Properties)

- **Prefer CSS custom properties (`--var`) for all themeable and reusable values** — colors, spacing, typography, radii, shadows, z-index. Raw values in component styles
  are the exception, not the rule. Media-query breakpoints are the documented exception: they stay Sass variables, because custom properties are not allowed in
  media-query conditions (see `rules/styling/scss.md`, "Which variable for which concern").
- **Every `var()` must include a fallback** when the property has no defined initial value or when the custom property may be undefined: `var(--color-text, #333)`,
  `var(--space-md, 1rem)`. The fallback is the safe default that keeps the layout readable if the theme layer is missing.
- **Fallbacks match the value type and intent**: a spacing fallback is a valid spacing value, a color fallback is a valid color — not `none` or `initial` unless that is
  genuinely the desired default.
- **Group custom properties on `:root` / theme scopes** — never redefine per component unless the value is truly component-local. Component-local custom properties still
  get fallbacks when consumed in calculations.
- **Derived values reference other custom properties with fallbacks**: `var(--color-primary, #0066dd)` → `var(--color-primary-hover, color-mix(in srgb,
  var(--color-primary, #0066dd) 80%, black))`.

## Layout

- Use Flexbox/Grid for layout instead of floats or manual positioning hacks.
- **All lengths in `rem`** — sizes, spacing, radii, shadows, hairlines
  (`0.0625rem` for a 1px line) and media-query breakpoints (`48rem`, not
  `768px`): everything scales with the user's root font-size, which is the
  accessibility win. `%`/`fr` where the reference is the container, not the
  root. **No `px` in stylesheets** — the browser's default 16px root is a
  device/browser fact, not a value components may write.
- Responsive by capability, not only width: container queries for component-level adaptation, `clamp()` for fluid type/spacing, `:has()` for parent-responds-to-child
  state — with a graceful fallback where the target browsers require it.

### Units in existing codebases

The rem rule is the default bar, not a license to silently diverge from the
codebase. When working in a project you did not start, resolve units by the
same protocol as naming (`rules/styling/naming-methodology.md`):

1. **Detect** — what the codebase actually uses: `rem`-based (apply the rule
   above, no question), `px`-legacy, or a mix; and whether
   `context/stack.md` already records a "Styling units" decision (recorded →
   follow it, no re-asking).
2. **Ask** — if the project is `px`-legacy and no decision is recorded, do
   not pick silently: ask the owner whether new blocks follow the rem rule
   (consistent with this framework, inconsistent with the legacy code,
   migration becomes a separate task) or match legacy `px` (consistent
   codebase, framework rule explicitly overridden).
3. **Record** — write the decision into `context/stack.md`, row
   "Styling units" (e.g. `px-legacy (new blocks: rem)`), with the source
   marker. Later agents read it and don't re-ask.

An explicit user instruction in the current chat overrides this rule for that
task — mark the deviation in code (`/* unit-override: <reason> */`) rather
than editing the rule silently (`policies/behavior/ask-when-blocked.md`).

## Naming

- Follow the project's methodology — chosen by the protocol in `rules/styling/naming-methodology.md` (detect → ask → record). Don't mix conventions within one codebase;
  document allowed combos (e.g. BEM + utility helpers).
