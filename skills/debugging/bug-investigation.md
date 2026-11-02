---
name: Bug Investigation
description: Triage a focused frontend bug — reproduce reliably, narrow scope by bisect, and route to the right specialist debug skill.
tier: core
tags:
    - debugging
---

# Bug Investigation

## Purpose

Triage any focused frontend bug: get a reliable reproduction,
narrow the scope by bisect, form one hypothesis at a time,
and route to the specialist skill that owns the cause.

## When To Use

- The failing surface is unknown: network, render, state,
  build, style, or production-only are all still on the table.
- A systematic triage pass must precede specialist debugging.
- The reproduction is flaky or environment-dependent.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Triage first, then hand off to the specialist
skill named in the route table below.

## Triage route

- Reproduce reliably first: exact steps, browser and device,
  data, and state. A bug you cannot trigger on demand cannot
  be verified as fixed.
- Bisect the scope: smaller input, simpler page, extensions
  disabled, another browser, previous release. Each narrowing
  halves the search space, which beats reading code.
- One hypothesis, one change: state the belief, predict what
  you would observe, then check. Changing three things at once
  teaches nothing about the result.
- Route by evidence, not by guess:
    - Request fails or returns wrong data → `debugging/network-debug`.
    - Wrong output or excessive re-renders → `debugging/render-debug`.
    - Data correct here, stale there → `debugging/state-debug`.
    - Memory grows over repeated actions → `debugging/memory-leak-debug`.
    - Build, bundle, or CI-only failure → `debugging/build-debug`.
    - Layout, overlap, or stacking looks wrong → `debugging/css-debug`.
    - Cannot reproduce locally, prod-only → `debugging/production-debug`.
    - Worked before, broke after a change → `debugging/regression-analysis`.
    - Cause still unproven after narrowing → `debugging/root-cause-analysis`.

## Checkpoints (triage)

- Reproduction steps recorded and repeatable by a teammate.
- Scope narrowed by bisect before any code reading.
- Single hypothesis tested with the least invasive check
  (breakpoint, logpoint, or minimal toggle — not a rewrite).
- The owning specialist skill is engaged; no parallel guessing.

## Done-when

- Reliable reproduction plus narrowed scope plus the named
  suspect surface, handed off with evidence attached.
