---
name: Create Custom Hook
description: Perform a focused React implementation task using project conventions and applicable Rules and Standards.
tags:
  - react
---

# Create Custom Hook

## Purpose

Deliver the outcome for **Create Custom Hook** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- Components, hooks, context or state work in a React app.
- Re-render/optimization or state-management decisions are being made.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the react checkpoints below inside each step.

## Checkpoints (react)

- Component structure matches project conventions; props typed; one component per file.
- State as local as possible; derived values computed, not duplicated; Rules of Hooks.
- Stable list keys; memoization only where profiling shows a cost.

## Done-when

- Component/hook follows conventions; build/typecheck/tests pass.
