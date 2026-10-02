---
name: Root Cause Analysis
description: Investigate and resolve a focused frontend problem using evidence, root-cause analysis and regression prevention.
tier: core
tags:
  - debugging
---

# Root Cause Analysis

## Purpose

Deliver the outcome for **Root Cause Analysis** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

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

## Done-when

- Reproduction + root cause stated; fix verified to remove the symptom; regression guard added.
