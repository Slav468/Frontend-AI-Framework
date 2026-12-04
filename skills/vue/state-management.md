---
name: Vue State Management
description: Vue state strategy — local state first, Pinia for shared stores, provide/inject for scoped DI, async actions with typed stores.
tier: core
tags:
  - vue
  - javascript
---

# Vue State Management

Escalation ladder: component-local state → `provide`/`inject` for a subtree →
Pinia for app-wide shared state. Vuex is legacy — do not add it to new code.

## When To Use

- Deciding where a piece of state lives, creating a store, or reviewing
  cross-component state flow in a Vue app.

## The ladder

- **Component-local** (`ref`/`reactive`) is the default. State moves up only
  when a second non-child consumer appears.
- **`provide`/`inject`** for subtree-scoped dependencies: theme, feature
  config, a component family's shared controller. Always `provide` a typed
  injection key (`InjectionKey<T>`) from a separate module; consumers import
  the key, not string-match it. Provide a default or throw a clear error when
  injected outside the provider.
- **Pinia** for app-global state: auth/session, cart, feature flags, shared
  domain caches. One store per domain concept (`useCartStore`), not one
  god-store.

## Pinia discipline

- Define with `defineStore('cart', () => { … })` (setup syntax): state as
  `ref`s, derivations as `computed`, mutations as plain functions, async work
  in actions.
- State is changed only inside the store — components call actions, they do
  not reach into `store.items.push(...)`.
- Async actions own loading/error per slice (`loading`, `error` refs) or
  delegate to a composable (`skills/vue/composables`); retry/abort policy is
  explicit, not incidental.
- Stores are typed end-to-end; no `any` state slices.
- Persisted state (localStorage) is versioned and validated on read
  (`skills/javascript/browser-apis` storage rules).

## Rules

- Server-owned data lives in the query/cache layer pattern (or a store action
  with the same discipline) — never duplicated hand-synced into multiple
  stores.
- No cross-store imports forming cycles; a store needing another store's data
  receives it via action parameters or `computed` composition.
- Devtools traceability: every state change goes through a store function or
  action — no silent mutation of shared objects passed around.

## Checkpoints

- Each piece of state sits at the lowest rung that satisfies its consumers.
- Injection keys typed; missing-provider case handled.
- Store async actions expose loading/error and cancel or debounce where
  re-entry is possible.

## Done-when

- State placement follows the ladder, Pinia stores are domain-scoped with
  typed state/actions and owned async, and no component mutates shared state
  directly.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
