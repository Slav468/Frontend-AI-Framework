---
name: Vanilla Patterns
description: Structure framework-free JS with modules, state and lifecycle patterns — event-driven code that stays testable and dependency-free.
tier: core
tags:
    - javascript
---

# Vanilla Patterns

Framework-free JS that doesn't rot: small modules, explicit wiring, no
globals, predictable teardown.

## When To Use

- Standalone scripts, widgets, landing pages, or framework-free parts of an app.
- Choosing whether a feature needs a framework at all.

## Method

- **Module per concern**: ES modules with named exports; one `init(scope)`
  entry point per widget — no side effects at import time (they break
  testability and execution order).
- **State explicitly**: a single state object per widget + one `render()`
  (or targeted update) — instead of state smeared across DOM classes and
  closures. DOM as output, not as database (reading values back from
  classes/data-attrs is a smell except for true UI state).
- **Events**: delegation (see `javascript/dom-performance`); custom events
  (`CustomEvent` with `detail`) for cross-widget communication instead of
  direct function calls between modules — keeps them decoupled.
- **Lifecycle discipline**: every `addEventListener`, timer, observer and
  fetch has a matching teardown; widget exposes `destroy()`. Re-init on
  hot reload / SPA reuse must not stack listeners.
- **No framework envy**: don't hand-roll a component framework (no
  `createElement` DSL, no mini-VDOM). If a view tree grows stateful and
  conditional, say out loud that this is the point to reach for the
  project's framework — or Web Components for true reuse.
- **Escape hatches**: `<template>` for repeated markup; `data-*` attributes
  as the JS↔markup contract (never parse class names).
- **Progressive enhancement floor**: core content and the primary action
  work without JS (real links, real form actions); the widget upgrades
  behavior, not existence — a script error must not blank the page.

## Checkpoints

- No globals/side effects at import; single init entry per widget.
- State explicit; DOM is render output; custom events between modules.
- Full teardown (listeners, observers, timers) verified on re-init.
- Baseline content/action survives with JS disabled or failed.

## Done-when

- The widget re-initializes cleanly (no duplicated listeners), its state
  flows one direction, and another dev can find every behavior in one
  module.
