---
name: General Debugging Process
description: Run the universal bug loop — reproduce, isolate, hypothesize,
    fix the root cause, and lock it with a regression test.
tier: core
tags:
    - debugging
---

# General Debugging Process

A framework-agnostic loop for any bug: reliable reproduction, minimal
isolation, one hypothesis at a time, verified fix.

## Purpose

Replace ad-hoc patching with a repeatable cycle that finds the true
cause and proves it stays fixed.

## When To Use

- Any bug needs systematic handling rather than a quick guess.
- A failure is flaky, environment-dependent, or resists the first fix.

## Method

1. **Reproduce reliably** — exact steps plus environment; on-demand
   trigger is mandatory before any fix attempt.
2. **Isolate minimally** — smallest input/page/config that still fails;
   bisect halves the search faster than reading code.
3. **One hypothesis, one test** — state the belief, predict the
   observation, check with the least invasive probe (breakpoint,
   logpoint, toggle).
4. **Fix the cause** — patch the root, not the symptom; prefer the
   debugger over scattered `console.log` noise.
5. **Verify and guard** — confirm the fix on the reproduction, then
   add a regression test so refactors cannot revive it.
6. **Escape loops early** — same failure 2–3 times with no new
   evidence → summarize (excluded → established → next strategy),
   switch class, escalate per `ask-when-blocked`.
7. **Leave the trail** — write down what was excluded and why, even
   after the fix: the next similar bug starts from your notes, and an
   undocumented root cause gets re-discovered by the whole team.

## Checkpoints

- Reproduction repeatable by a teammate from written steps.
- Hypothesis tested before code changed; single variable per test.
- Loop-escape triggered on repetition, not endless guessing.
- Exclusions and root cause recorded where the team will find them.

## Done-when

- Confirmed root cause fixed, verified on reproduction, regression
  coverage blocks its return.
