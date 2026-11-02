---
name: diagnosing-bugs
description: Systematic bug diagnosis — reproduce, isolate, hypothesize, and verify root causes using scientific debugging methodology rather than guesswork.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [debugging, diagnosis, root-cause, troubleshooting, methodology]
categories: [debugging, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT guess — form hypotheses and test them systematically.'
    - 'Do NOT fix symptoms — find and fix the root cause.'
    - 'Do NOT debug in production without safety nets (feature flags, rollback).'
examples:
    - label: 'Diagnose a race condition in data fetching'
      input: "Intermittent 'undefined' errors when loading user dashboard"
      output: "1. Reproduce with network throttling\n2. Add logging to trace request order\n3. Identify: useEffect cleanup not cancelling previous request\n4. Fix: AbortController in cleanup function\n5. Verify: stress test with rapid navigation"
---

# Diagnosing Bugs

## Purpose

Apply a systematic, scientific approach to bug diagnosis. Move beyond guesswork by forming hypotheses, designing experiments to test them,
and verifying root causes before implementing fixes.

## When To Use

- Intermittent or hard-to-reproduce bugs
- Complex systems with many interacting parts
- Production issues requiring rapid but safe diagnosis
- When "it works on my machine" but fails elsewhere

## Scientific Debugging Method

### 1. Reproduce Reliably

- Minimal reproduction case
- Document exact steps, environment, data
- If intermittent: increase logging, add tracing, stress test

### 2. Gather Evidence

- Stack traces, logs, network requests
- Browser DevTools: Console, Network, Performance, Memory
- Application metrics, error tracking (Sentry, etc.)

### 3. Form Hypotheses

- List _all_ plausible causes (brainstorm, don't filter yet)
- Prioritize by: likelihood, impact, ease of testing
- Each hypothesis must be falsifiable

### 4. Test Hypotheses (Experiments)

- Design minimal test to confirm/deny each hypothesis
- One variable at a time
- Use binary search: "Does it happen before or after X?"

### 5. Verify Root Cause

- Fix implements the _actual_ cause, not a workaround
- Test passes in reproduction case
- Regression test added to prevent recurrence

### 6. Reflect & Document

- What was the root cause?
- Why wasn't it caught earlier?
- What process/practice would prevent this class of bug?

## Debugging Techniques by Category

| Category        | Techniques                                            |
| --------------- | ----------------------------------------------------- |
| Logic errors    | Console logging, debugger, unit tests                 |
| Race conditions | Network throttling, AbortController, request ordering |
| Memory leaks    | Heap snapshots, allocation timelines, retention paths |
| Performance     | Profiling, flame graphs, Core Web Vitals              |
| Rendering       | React DevTools, why-did-you-render, paint flashing    |
| Network         | HAR files, request/response inspection, mocking       |

## Anti-patterns

- Do NOT guess — form hypotheses and test them systematically
- Do NOT fix symptoms — find and fix the root cause
- Do NOT debug in production without safety nets (feature flags, rollback)
- Do NOT skip the reproduction step — you can't fix what you can't see

## Checkpoints

- [ ] Bug is reproduced with a minimal, reliable test case
- [ ] Exact steps and environment are documented
- [ ] Evidence is gathered (stack traces, logs, network, metrics)
- [ ] Multiple plausible hypotheses are listed and prioritized
- [ ] Each hypothesis is tested with one-variable experiments
- [ ] Root cause is verified — fix targets the actual cause

## Done-when

- Bug no longer reproduces in the original scenario
- Regression test is added to prevent recurrence
- Root cause is documented (what, why, how it slipped through)
- Prevention practice is identified (what would catch this class of bug)

## Combines With

- `debugging/debug-process` for overall debugging workflow
- `debugging/root-cause-analysis` for deeper cause analysis
- `debugging/regression-analysis` for preventing recurrence
- `testing/test-strategy` for adding regression tests
