---
name: Vue Performance
description: Vue app performance — render optimization (v-memo, keep-alive, shallow), lazy loading, and profiling with Vue DevTools before optimizing.
tier: extended
tags:
  - vue
  - performance
---

# Vue Performance

Vue's reactivity is fine-grained; most Vue perf problems are "too many
components re-render on one change" or "everything loads eagerly". Profile
first, then apply the two levers.

## When To Use

- Slow updates on large lists/forms, heavy first load, or a profiler trace
  showing long component render/update phases.

## Profiling first

- Vue DevTools → Timeline/Components: find which component re-renders and
  *why* (which reactive dep changed). Browser Performance panel for long
  tasks. A fix without an identified culprit component is guessing
  (`skills/performance/profiling`).

## Render optimization levers

- **`v-memo="[depA, depB]"`** — skip a subtree's re-render unless deps
  change; the tool for big list rows: `v-for` + `v-memo="[item.updatedAt]"`
  renders only changed rows. Memo array must be complete — a missed dep is a
  stale-UI bug, so memo small and explicit.
- **`keep-alive`** — cache component state across tab switches (`<KeepAlive>`
  around `<RouterView>`/dynamic component): preserves form state, avoids
  remount cost. Cached components manage their own lifecycle hooks
  (`onActivated`/`onDeactivated`) for refresh work; `include`/`max` bound the
  cache.
- **`shallowRef`/`shallowReactive`** for big read-mostly structures
  (`skills/vue/reactivity`) — deep tracking of a 10k-item dataset is waste.
- **Computed chunking**: one giant computed depending on 50 sources recomputes
  on any change — split derivations so each depends on its real inputs.
- Component granularity: a page-level component with everything inline
  re-renders wholesale — extract expensive subtrees so `v-memo`/`v-if`
  boundaries work.

## Load performance

- Route-level code splitting (dynamic import in router defs — default in
  Nuxt), async components for below-fold heavies with loading/error states
  (`skills/vue/component-basics`).
- Virtualize long lists (`virtual-scrolling` pattern) — >100 rows means DOM
  cost dominates, not Vue.
- Lazy hydration on SSR/Nuxt per route rules (`skills/vue/ssr-nuxt`).

## Rules

- Every `v-memo`/`keep-alive`/`shallow*` usage names the measured problem in
  a nearby comment — premature memoization hides bugs (stale props) and
  complicates review.
- Large lists virtualized before memo games.
- Optimization claims come with before/after from the profiler.

## Checkpoints

- Culprit component identified by profiler; fix targeted at it.
- List rows memo'd on stable per-row deps; keep-alive cache bounded.
- Eager imports audited on the critical path.

## Done-when

- Profiler shows the targeted re-render/load cost gone (before/after), lists
  scale via virtualization, and each optimization carries its justification
  instead of cargo-cult config.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
