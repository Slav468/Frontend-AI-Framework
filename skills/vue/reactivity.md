---
name: Vue Reactivity
description: Vue 3 reactivity system done right — ref/reactive/computed/watch discipline, shallow variants, destructuring traps and effect cleanup.
tier: core
tags:
  - vue
  - javascript
---

# Vue Reactivity

Vue 3 reactivity is proxy-based: mutations tracked at property access time.
Most Vue bugs are reactivity bugs — a lost ref, a destructured prop, a watcher
that never stops.

## When To Use

- Writing or reviewing Composition API state: `ref`/`reactive`/`computed`/
  `watch`/`watchEffect`, and deciding which primitive fits.

## The primitives that matter

- **`ref`** for primitives and for anything reassigned wholesale; `.value` in
  script, unwrapped in template. Return refs from composables; never destructure
  a reactive object into plain values — the link to the proxy is lost. Use
  `toRefs()` when a composable must return a reactive object as destructureable
  refs.
- **`reactive`** for grouped object state (forms, config objects). Limitations:
  no reassignment of the whole object, no destructuring, primitives unsupported.
- **`computed`** for derived values — sync, pure, cached by dependency change.
  Never perform side effects or async work inside; that is `watch`/`watchEffect`
  territory. A computed that writes state is a review blocker.
- **`watch(source, cb)`** for explicit reactions: async work, cross-component
  effects. Know the sources — a getter, a ref, an array of both. Default is
  lazy + shallow (does not fire on nested mutation unless `{ deep: true }`).
- **`watchEffect`** for effects that read many dependencies and should rerun on
  any of them; dependencies tracked implicitly, so keep the body small and free
  of conditional dependencies that flicker.
- **Shallow variants** (`shallowRef`, `shallowReactive`) for large structures
  where deep tracking is waste (big lists, external data trees) — mutate by
  replacement (`shallowRef.value = { ...next }`) and trigger explicitly with
  `triggerRef` when needed.

## Rules

- One reactivity primitive per job: state → `ref`/`reactive`, derivation →
  `computed`, reaction → `watch`/`watchEffect`. No `watch` that only copies one
  value into another — that is a `computed`.
- Watchers created in a component or composable scope stop automatically;
  watchers created outside (e.g. in a module singleton) must be stopped
  explicitly — keep the handle and call it on teardown.
- `watch` callbacks that race (async fetches keyed by id) use the `onCleanup`
  argument to abort the previous run (`AbortController`).
- Props are reactive, read-only and must not be destructured in `watch`
  sources without wrapping in a getter: `watch(() => props.id, …)`.

## Checkpoints

- No `.value` forgotten in script code and no `.value` added in templates.
- No destructured reactive state that silently stopped updating.
- Async watchers cancel the in-flight previous run.
- Deep watchers (`deep: true`) justified by list size — or replaced by
  `shallowRef` + explicit triggers.

## Done-when

- State, derivation and effects each use the fitting primitive, teardown stops
  every watcher (implicitly via scope or explicitly), and no watcher/computed
  performs hidden side effects or uncancelled async work.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
