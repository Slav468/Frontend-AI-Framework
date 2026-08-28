---
name: Dependency Optimization
description: Perform a focused performance task based on measurement, bottleneck analysis and validation.
tags:
  - optimization
---

# Dependency Optimization

## Purpose

Deliver the outcome for **Dependency Optimization** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- A measured performance problem: LCP/CLS/INP, bundle size, re-renders, images, fonts, network.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the performance optimization checkpoints below inside each step.

## Checkpoints (performance optimization)

- Measure before/after with the project's tooling (Lighthouse, profiler, bundle analysis).
- Focus on the dominant bottleneck; no speculative optimization.
- Ship source-level fixes: images, fonts, code-splitting, caching — only where justified.

## Done-when

- Improvement validated by measurement; no regression elsewhere.
