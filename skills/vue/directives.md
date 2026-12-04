---
name: Vue Directives
description: Vue directives — built-in list/conditional/model directives used correctly and custom directives with proper lifecycle hooks and cleanup.
tier: extended
tags:
  - vue
---

# Vue Directives

Directives attach imperative DOM behavior to elements. Built-ins cover most
needs; a custom directive is for raw DOM access that composables can't own.

## When To Use

- Using `v-for`/`v-if`/`v-model` correctly, or writing/reviewing a custom
  directive (`v-focus`, `v-tooltip`, third-party widget mounting).

## Built-ins — the traps that matter

- **`v-for`**: always with a stable key from the item (`:key="item.id"`),
  never the array index when the list reorders (index keys corrupt state and
  DOM reuse — same rule as React, `skills/react/component-composition`).
  `v-for` with `v-if` on the same element is a smell: `v-if` is evaluated
  per iteration — filter the source list with a `computed`, or wrap.
- **`v-if` vs `v-show`**: `v-if` mounts/unmounts (costly toggle, zero idle
  cost), `v-show` toggles `display` (cheap toggle, always rendered).
  Frequently toggled = `v-show`; rarely toggled / heavy subtree = `v-if`.
  `v-if`/`v-for` precedence: in Vue 3 `v-if` has higher precedence — a
  `v-if` referencing the loop variable errors, which is the framework
  protecting you.
- **`v-model`**: sugar for `:value` + `@update:modelValue` — knows its
  per-input semantics (`.lazy` on change instead of input, `.number`
  coercion, `.trim`). Component `v-model` is `defineModel`
  (`skills/vue/component-basics`); more than one model needs named models.
  Native `v-model` on custom inputs requires emitting the right event —
  mismatch silently produces nothing.

## Custom directives

- Registered `const vFocus = { mounted(el) { el.focus() } }` in `<script
  setup>` (local) or app-level for shared ones. Hook set: `created`,
  `beforeMount`, `mounted`, `beforeUpdate`, `updated`, `beforeUnmount`,
  `unmounted` — bind behavior in `mounted`, clean up in `unmounted`.
- **Cleanup is mandatory**: a directive adding document/window listeners,
  observers or third-party widgets must remove them in `unmounted` — with
  the same references it stored at bind time (arrow-function mismatch is the
  classic leak).
- **Value/object arguments**: `v-permission="'admin'"`,
  `v-permission="{ role: 'admin', fallback: 'hide' }"` — read via
  `binding.value`, react to updates in `updated`. Directive args are not
  reactive to directive *usage* — if behavior needs reactive app state,
  that's a composable's job, not a directive.
- **Scope**: directives are imperative DOM — the escape hatch. Before
  writing one, check a composable + template can do it declaratively
  (`skills/vue/composables`): direct DOM writes bypass reactivity and
  conflict with patching.
- SSR: directive hooks don't run server-side — guard with
  `getSSRProps` or keep directives client-only concerns.

## Rules

- Every custom directive documents its cleanup contract in a comment.
- No directive writes that fight the virtual DOM (replacing children,
  mutating bound reactive objects directly).
- Third-party widget directives own init/update/destroy lifecycle explicitly.

## Checkpoints

- `v-for` keys stable; `v-if`+`v-for` not combined without computed filter.
- Directive listeners/observers removed in `unmounted`.
- Imperative escape hatch justified over a declarative composable.

## Done-when

- Built-ins used with correct keys/conditions/model semantics, custom
  directives clean up everything they attach, and any DOM imperfection is
  scoped, documented and SSR-safe.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
