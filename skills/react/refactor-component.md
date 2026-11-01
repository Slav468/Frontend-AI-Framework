---
name: Refactor Component
description: Restructure an existing component without changing behavior — extract hooks/subcomponents, untangle props and state — with a characterization safety net
first.
tags:
  - react
tier: extended
---

# Refactor Component

Refactoring changes how the code explains itself, not what the app does.
Behavior is frozen; the safety net proves it.

## When To Use

- A component is too long/mixed (data + formatting + markup) to review
  safely.
- Adding a feature to it requires holding too much in your head.

## Method

1. **Freeze behavior first**: characterization tests around the current
   behavior (render states, interactions) — `testing/component-testing`.
   Refactoring without a net is rewriting with extra steps.
2. **One move at a time, verified between moves**: extract custom hook →
   run tests; extract subcomponent → run tests. A 10-move commit is
   unreviewable and unrevertable.
3. **Extract logic before markup**: hooks first (`useThing` for state+
   effects), then presentational subcomponents. A component under ~100
   lines of clear JSX is usually the right end state.
4. **Props don't change silently**: keep the public props API stable in the
   refactor commit; needed prop changes are a separate, announced commit —
   consumers updated explicitly.
5. **Don't generalize while moving**: the extracted piece takes today's
   shape, not a speculative `config` API. Abstraction is earned later
   (`rules/architecture/refactoring.md`).
6. **Stop at legible, not perfect**: the refactor ends when the component
   reads top-to-bottom without scroll archaeology — a component split
   into seven 15-line files traded one problem for another.

## Checkpoints

- Characterization tests pass before AND after; diff is structure-only.
- Each extraction step independently verified; public API unchanged.
- End state legible, not atomized; no file split for its own sake.

## Done-when

- Tests green, build/lint clean, the diff shows moves not rewrites, and the
  component (or its parts) is legible without scrolling archaeology.
