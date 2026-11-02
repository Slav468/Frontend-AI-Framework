---
name: Create Provider
description: Compose app providers deliberately — one composed component, typed props, env-gated dev-only providers — not a JSX pyramid of twenty nested wrappers.
tags:
    - react
tier: extended
---

# Create Provider

The provider stack is app plumbing: every feature adds one, and the entry
file becomes an unreadable pyramid. Compose it once, on purpose.

## When To Use

- A new context/query/theme provider is added to the app shell.
- The root file's provider nesting is unreadable or order-dependent.

## Method

1. **One composed `AppProviders` component** (`snippets/provider.tsx`):
   the entry file renders it once; ordering lives in one place with
   comments on why the order matters (e.g. router before theme, auth before
   feature flags).
2. **Order is a contract**: providers that depend on others (query client
   before hooks that use it, i18n before components that translate) are
   ordered explicitly; a reorder regression is worse than the verbosity it
   saved.
3. **Props threaded, not assumed**: providers needing config (API base,
   keys) get it via props from the entry — no env reads deep inside
   provider files.
4. **Dev-only and conditional providers gated**: devtools, mock service
   worker, storybook decorators — included by env check, not by comment
   toggling.
5. **Keep each provider thin**: a provider that fetches its own data or
   owns business logic becomes a god object; it should provide state /
   utilities and let consumers fetch.
6. **Value stability decides render cost**: an inline object/function in
   `value` re-renders every consumer on each parent render — `useMemo` the
   value, pass stable callbacks. High-frequency state (cursor, input) goes
   to a selector-based store or split context, not into this provider.

## Checkpoints

- Single composed provider at the entry; order documented for dependencies.
- Config via props; dev-only providers env-gated.
- Provider values are referentially stable; high-churn state lives outside
  the context tree.

## Done-when

- The app boots identically after the change, the provider list is legible
  in one screen, and removing the new provider breaks nothing but its own
  feature.
