---
name: Hydration Debug
description: Investigate and resolve a focused frontend problem using evidence, root-cause analysis and regression prevention.
tags:
    - debugging
tier: extended
---

# Hydration Debug

## Purpose

Deliver the outcome for **Hydration Debug** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- A focused bug exists: UI misbehavior, hydration, memory leaks, perf or network issues.
- A systematic root-cause pass is required instead of a drive-by patch.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the debugging
checkpoints below inside each step.

## Checkpoints (debugging)

- Reproduce first; isolate the smallest failing case.
- Confirm root cause with evidence (profiler, network trace, snapshot) before fixing.
- Fix the smallest slice; add a regression guard (test or check).
- Mismatch traced to the first diverging ancestor, not just the reported leaf.

## Hydration triage order

A hydration mismatch is not always a code bug. Diagnose in this order:

1. **Browser extensions first.** Attributes injected into `<body>` before React
   hydrates (`cz-shortcut-listen` from ColorZilla, `grammarly-*`, password
   managers) produce a false mismatch on clean code. Re-check in incognito /
   with extensions disabled before touching the code.
2. **Non-deterministic render next.** `Date.now()`, `Math.random()`, locale or
   timezone formatting, `typeof window` branches, invalid HTML nesting
   (`<p>` inside `<p>`, `<div>` inside `<span>`).
3. **Only then the component tree.** If 1–2 are excluded, the mismatch is real:
   server/client props diverge — fix the data, not the symptom.
4. **Conditional rendering around the hydration boundary.** Divergence
   often lives in a parent that renders differently before client state
   initializes (`<html data-theme>` painted from localStorage, auth-gated
   shell). Confirm which ancestor first disagrees — patching the leaf that
   merely reports the mismatch relocates it.

`suppressHydrationWarning` is a last resort and belongs only on the narrow
element that truly differs (never blanket-applied to `<body>` to hide an
extension inject).

## Done-when

- Reproduction + root cause stated; fix verified to remove the symptom; regression guard added.
