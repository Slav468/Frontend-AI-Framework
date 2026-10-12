---
name: Skill: Review CSS/SCSS
description: Review CSS/SCSS — hands-on reference with concrete steps, evidence-first checks and a finish checklist.

---

# Skill: Review CSS/SCSS

## When to Use

- Reviewing styles for quality and consistency.

## Steps

- Check for hard-coded values that duplicate existing design tokens.
- Check specificity — flag `!important` and deeply nested/over-qualified selectors.
- Check responsive behavior is mobile-first and uses shared breakpoints.
- Check for unused/dead styles introduced or left behind.
- **Check variables have fallbacks** — every `var(--x)` consumed in component styles must include a fallback (`var(--x, <value>)`); flag bare `var()` calls that would
  break if the theme scope is missing.
- **Check SCSS variables use `!default`** — token definitions must be overridable; flag `$var: value` without `!default` in token partials.

## Checklist Before Finishing

- All flagged issues resolved or explicitly justified.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
