---
name: Render Debug
description: Diagnose wrong output or excessive React re-renders — profiler evidence, memoization, keys, and effect dependencies.
tier: extended
tags:
    - debugging
---

# Render Debug

## Purpose

Find why output is wrong or rendering is excessive: props,
state, keys, memoization, or effect dependencies — proved
with profiler evidence.

## When To Use

- Output is wrong, stale, or flickers between values.
- A component re-renders far more than expected.
- A memo boundary or list key is suspect.
- An effect runs in a loop or misses an update.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the render checkpoints below.

## Render triage

- Profile with React DevTools Profiler before touching code:
  which components render, how often, and with what props.
- Confirm the trigger: parent re-render, context change, store
  selector returning a new reference, or an effect writing state
  it also reads.
- Check the usual suspects in order: unstable props breaking
  memo, missing or index-based keys in lists, wrong effect
  dependencies, and a stale closure capturing an old value.
- Isolate the smallest tree that still reproduces it; fix that
  slice before widening the change.

## Checkpoints (render)

- Profiler recording attached to the diagnosis.
- Trigger named: props, context, store reference, or effect.
- Fix is the smallest slice; no blanket memo sprayed around.
- Re-profiled after the fix with before and after numbers.

## Done-when

- Wrong or excessive render explained with profiler proof; fix
  verified by re-profile; a guard covers deps or keys.
