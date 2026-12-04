---
name: Vue Component Basics
description: Vue 3 single-file components — typed props/emits, slots, lifecycle, async components and scoped styles.
tier: core
tags:
  - vue
  - javascript
---

# Vue Component Basics

SFC discipline: typed contract at the top (`<script setup lang="ts">`), one
responsibility per component, explicit events, slots for composition.

## When To Use

- Creating or reviewing a Vue SFC: props/emits contract, slots, lifecycle,
  scoped styling, async loading.

## The contract that matters

- **Props**: declared with `defineProps<{ … }>()` (type-based) or the runtime
  object form when defaults/validation are needed (`withDefaults` /
  `defineProps({ … })`). Props are one-way — a component never mutates them;
  "two-way" goes through `defineModel` or emit-up.
- **Emits**: declared with `defineEmits<{ (e: 'change', value: T): void }>()`.
  Every emitted event is in the declaration; payload types explicit.
- **v-model**: `defineModel<T>()` (3.4+) for a component-level model;
  name the model when there is more than one (`defineModel('title')`).
- **Slots**: default, named (`<template #header>`) and scoped (`#item="{ row }"`).
  Prefer scoped slots for list/item rendering so the parent keeps data and the
  child keeps markup. An unnamed catch-all slot in a structured component is a
  review flag — name the slots.
- **Lifecycle**: `onMounted` for DOM-dependent setup, `onUnmounted`/scope
  auto-cleanup for teardown (observers, timers, listeners — see
  `skills/javascript/browser-apis`). No data fetching in lifecycle hooks when a
  composable can own it.
- **Async components**: `defineAsyncComponent(() => import('./Heavy.vue'))` for
  below-the-fold / route-heavy parts, with `loadingComponent` and
  `errorComponent` states designed (see `skills/ui/loading-states`,
  `skills/ui/empty-states`).

## Rules

- `<script setup lang="ts">` is the default; Options API only in legacy code
  being migrated, not in new files.
- Scoped styles (`<style scoped>`) by default; `:deep()` sparingly and with a
  comment naming the child contract being styled.
- Component does one job; >3 props with booleans switching behavior is a split
  signal (see `skills/architecture/split-component`).
- Templates stay declarative: complex logic lives in `computed`, not in
  template expressions.

## Checkpoints

- Props and emits fully typed; no undeclared emit and no prop mutation.
- Slots named and scoped where data flows child→parent markup.
- Teardown of every side effect (or scope-managed equivalence).
- Async components have loading and error states.

## Done-when

- The component's contract is typed and explicit (props, emits, slots,
  exposed), side effects clean up, and complex logic is outside the template.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
