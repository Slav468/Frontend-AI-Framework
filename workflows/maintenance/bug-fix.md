---
name: Bug Fix
type: workflow
category: maintenance
---

# Bug Fix

## When to use

- An observable failure exists — a symptom, not a refactor request.

## Category specifics

- Reproduce first and confirm the failure is real; then isolate the cause to a
  mechanism before fixing (`skills/debugging/debug-process.md`).
- Fix the root cause, not the symptom: a `useEffect` band-aid over a stale
  state bug is a finding.
- Add or adjust the test that would have caught this bug — a fixed bug without
  a regression test stays "fixed" only until the next refactor.
- The report must teach: symptom → proven root cause → mechanism → fix
  rationale → recurrence guard (`skills/debugging/debug-explainer.md`).

## Done-when

- The symptom is gone, the cause is proven (not guessed), the regression test
  is in, and the root cause is explainable from the evidence.
