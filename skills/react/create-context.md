---
name: Create Context
description: Build a React context that solves one ambient problem — stable value identity, typed hook, no provider-nesting sprawl — following templates/react/context.md.
tags:
    - react
tier: extended
---

# Create Context

Context is for ambient data many levels deep (theme, auth, locale) — not a
prop-drilling bypass for everything. Build it so its consumers don't
accidentally re-render the world.

## When To Use

- Data genuinely needed by distant subtrees, changing rarely or owned at the
  top (theme, session, i18n).
- A prop is threaded through 4+ components that never use it themselves.

## Method

1. **Start from `templates/react/context.md`** (`snippets/context.tsx`):
   Provider + typed `useX()` hook thrown if used outside the provider —
   an unguarded `useContext` returning `undefined` is a runtime bomb.
2. **Split value and setters** when consumers differ: one context for
   state, one for actions — readers don't re-render when setters change
   (setter identity is stable anyway via `useCallback`).
3. **Value identity**: `useMemo` the value object; every inline object
   literal re-renders every consumer. Better: colocate state so the
   provider rarely re-renders (e.g. keep low-frequency state in context,
   high-frequency state in local components).
4. **One concern per context**: a "DataContext" with theme + user + cart +
   flags means every change re-renders everyone. Split by change frequency.
5. **Document the contract**: what the provider owns, when values change,
   and that consumers must not derive state from context into local state.
6. **Colocate and export from one module**: provider + hook + types ship as
   a single import (`ProfileProvider`, `useProfile`); consumers importing
   `createContext` directly or reaching for the raw Context object bypass
   the guard and the contract.

## Checkpoints

- Typed hook with out-of-provider guard; `useMemo`'d (or split) value.
- Contexts split by concern/change frequency; setter identity stable.
- One import site provides the context; no raw `useContext(Context)` outside.

## Done-when

- Consumers render correctly, and a profiler check confirms unrelated
  consumers don't re-render on unrelated context changes.
