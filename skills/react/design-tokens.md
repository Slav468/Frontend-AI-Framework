---
name: React Design Tokens
description: Integrating design tokens with React — theme provider, type-safe token access, SCSS !default → CSS variable bridge, runtime theme switching.
tier: extended
tags:
    - react
    - scss
---

# React Design Tokens

Tokens are the single source of visual truth: components must never hardcode
a raw color or spacing value. The senior bar: one token source, typed access,
and runtime theming that costs nothing per render.

## When To Use

- Building/designing components that need colors, spacing, typography.
- Migrating hardcoded values to a token system; adding dark mode.

## Method

1. **Three-layer consumption**: primitives (`$color-blue-500`, defined in
   SCSS with `!default`) → semantic tokens (`--color-primary`, mapped in
   `:root` per theme) → components consume semantic CSS variables only.
   Components referencing primitives directly skip the indirection that makes
   theming and brand swaps possible (`skills/scss/design-tokens.md`).
2. **Theme provider as context, reads as hooks**: a `ThemeProvider` publishes
   the theme object; components read through a `useTokens()` hook so the
   access shape is typed and greppable. React 19 renders `<ThemeContext>`
   directly; on React ≤ 18 use `<ThemeContext.Provider>`
   (`rules/frontend/react-18.md`). Token reads must be pure — Strict Mode
   double-invokes render, so never mutate shared token objects there.

```tsx
const ThemeContext = createContext<Theme>(null!);

function ThemeProvider({ theme, children }: { theme: Theme; children: ReactNode }) {
    return <ThemeContext value={theme}>{children}</ThemeContext>;
}
```

1. **Runtime theming through CSS variables, not JS re-render**: switch themes
   by setting custom properties on `document.documentElement` (or a `data-*`
   attribute selecting a variable block) — every consumer updates with zero
   React re-renders. Looping components to set inline styles per theme is the
   anti-pattern: O(components) work on every switch.

```tsx
// Light/dark as variable blocks selected by an attribute
const themes = {
    light: { '--color-background': '#ffffff', '--color-text': '#1a1a1a' },
    dark: { '--color-background': '#1a1a1a', '--color-text': '#ffffff' },
};

// Theme switcher sets the vars once on the root element
Object.entries(themes.dark).forEach(([key, value]) => {
    document.documentElement.style.setProperty(key, value);
});
```

1. **SCSS bridge with fallbacks**: SCSS `!default` primitives feed `:root`
   variables; component styles use `var(--token, $fallback)` so pre-variable
   browsers and tests still render. Fallback values must match the token
   source — diverged fallbacks are a second, drifting palette.
2. **Typed access, no `string` escapes**: token maps typed as interfaces
   (`DesignTokens`), hook returns the narrowed type; inline
   `style={{ backgroundColor: tokens.colors.primary }}` only for genuinely
   dynamic values — static styling belongs in classes/CSS vars.

## Checkpoints

- Components reference semantic tokens only; no raw hex/px in component
  files.
- Theme distributed via context + CSS variables; switching re-renders nothing.
- SCSS `!default` fallbacks mirror the token source; token access typed.

## Done-when

- Toggling the theme restyles the whole running app from one root-level
  change, a grep for raw color values in components comes back empty, and
  `skills/scss/design-tokens.md` conventions hold for the SCSS side.
