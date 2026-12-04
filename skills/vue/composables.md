---
name: Vue Composables
description: Designing Vue 3 composables — use-prefixed functions that encapsulate state, stay instance-independent, typed and testable.
tier: core
tags:
  - vue
  - javascript
---

# Vue Composables

A composable is the Vue unit of logic reuse — a `use*` function built on
Composition API. The design bar: stateful per call, typed, testable in
isolation, SSR-safe.

## When To Use

- Extracting reactive logic shared by components (data fetching, form state,
  observers, feature flags) or reviewing an existing `use*` function.

## Design checkpoints

- **Naming**: `use<CamelCase>` (`useApi`, `useFormState`). A `use*` function
  that creates no reactive state and binds no lifecycle is a util — rename or
  refactor.
- **State encapsulation**: create state *inside* the composable call so each
  caller gets an independent instance. Module-level singleton state is only for
  genuinely global app state (and then say so in the name/docs).
- **Inputs/outputs**: accept refs or getters for reactive inputs
  (`useApi(() => props.url)`), return `refs` (not raw values) so callers keep
  reactivity — `toRefs()` for object-shaped returns.
- **Lifecycle bindings** (`onMounted`, `onUnmounted`, watchers) only when
  called inside a component `setup()` — document this requirement; guard with
  `getCurrentInstance()` or an explicit options param when the composable must
  also work outside components.
- **Async**: expose `{ data, error, loading, run }` instead of throwing inside
  `onMounted`; cancel in-flight work on re-run/teardown (`AbortController`).
- **Typing**: generic over the payload (`useApi<T>`); typed return object, no
  `any` (see `skills/typescript/api-contracts` for the request/response shape).

## Testing

- Test composables in isolation with `@vue/test-utils` or an effect scope:
  wrap in a component `setup()` or `effectScope()` so lifecycle and reactivity
  work; assert on returned refs over time (`nextTick` for flush points).
- Cover the async paths: pending → success and pending → error, plus teardown
  mid-flight (no state writes after unmount).

## Rules

- One concern per composable; composition over god-composables.
- No direct DOM or global mutations hidden inside — effects belong to the
  caller or are bound to the component scope and cleaned up.
- Composable returns are stable in shape: callers can destructure without
  breakage across refactors.

## Checkpoints

- Each call site gets independent state unless the composable is documented as
  a singleton.
- Reactive inputs accepted as refs/getters; outputs returned as refs.
- Async work cancels on re-run and on unmount; tests cover both.

## Done-when

- The composable is `use*`-named, instance-independent, typed, cancels its own
  async work, and passes isolation tests including the error and teardown
  paths.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
