---
name: systematic-debugging
description: 4-phase root cause debugging — reproduce, isolate, fix, verify. Never guess at the cause; measure, trace, and confirm before applying any fix.
tier: core
tags:
    - debugging
    - root-cause
    - troubleshooting
    - systematic
category: debugging
allowed-tools: [browser-use, cline]
composes: [rules/*/debugging.yml]
requires: [rules/*/general.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT guess at the root cause — reproduce first, then measure.'
    - 'Do NOT apply fixes without verifying they resolve the issue.'
    - 'Do NOT skip the verification step — a fix that breaks something else is not fixed.'
    - 'Do NOT fix only the symptom — trace to the actual root cause.'
examples:
    - label: 'Production bug fix'
      input: 'Users report checkout fails on mobile with a 500 error'
      output: 'Reproduced on iOS Safari → traced to missing CSRF token in mobile API call → added token header → verified fix on staging and production'
---

# Systematic Debugging

A repeatable 4-phase process for finding and fixing the root cause of any bug. Never guess — reproduce, measure, trace, verify.

## When To Use

- Any bug report or unexpected behavior
- Production incidents and regressions
- Flaky or intermittent issues
- Before applying any fix to confirm you understand the problem

## When NOT To Use

- Feature development without a known bug
- Performance optimization (use `performance/performance-audit.md`)
- Refactoring without a bug to fix

## Phase 1: Reproduce

Before investigating, reproduce the issue reliably:

1. **Write down the exact steps** to trigger the bug — every click, input, API call, timing
2. **Capture the environment** — browser/OS/device, app version, network conditions, user account
3. **Observe the actual behavior** — error messages, stack traces, console output, network failures
4. **Compare against expected behavior** — what should happen vs what does happen

If you cannot reproduce, you do not have a bug — you have a story. Ask for more details or wait until it happens again with better information.

## Phase 2: Isolate

Narrow down the root cause systematically:

1. **Check recent changes** — what was deployed or modified around when the bug started?
2. **Binary search the code** — comment out or disable halves of the code path until the bug disappears, then narrow further
3. **Add instrumentation** — logging, breakpoints, network inspection to trace data flow
4. **Test hypotheses** — each hypothesis gets an experiment that confirms or rejects it
5. **Find the minimal reproduction** — the smallest input or sequence that triggers the bug

## Phase 3: Fix

Apply the smallest fix that resolves the root cause:

1. **Fix the root cause, not the symptom** — if a null check hides a missing initialization, fix the initialization
2. **Prefer deleting code over adding** — remove dead code, unused branches, speculative features
3. **No new layers, frameworks, or config** — the problem likely doesn't need them
4. **The fix should be reviewable** — small enough that a reviewer can verify it in under 5 minutes

## Phase 4: Verify

Confirm the fix actually works:

1. **Re-run the reproduction steps** — the bug must not recur
2. **Run the full test suite** — no regressions
3. **Run type check and lint** — clean
4. **Check edge cases** — empty inputs, boundary values, error states
5. **Add a regression test** — a test that fails without the fix and passes with it
6. **Verify in production-like environment** — staging or canary before full rollout

## Gotchas

| Assumption                        | Reality                                                              |
| --------------------------------- | -------------------------------------------------------------------- |
| "It works on my machine"          | Environment differences matter — reproduce in the target environment |
| "It's probably the library"       | Most bugs are in your own code or integration                        |
| "One fix is enough"               | Related bugs often cluster — check adjacent code                     |
| "No tests needed for a quick fix" | A fix without a regression test will likely regress                  |

## Checkpoints

- [ ] Bug reproduced with exact steps captured
- [ ] Root cause isolated — not just symptoms
- [ ] Fix applied to root cause, minimal change
- [ ] Reproduction steps confirmed — bug no longer occurs
- [ ] Full test suite passes (no regressions)
- [ ] Type check and lint pass clean
- [ ] Regression test added for the fix
- [ ] Edge cases verified

## Done-when

- The bug is fixed at its root cause
- The fix is verified against the original reproduction
- No regressions introduced
- A regression test exists that would catch this bug returning
- The fix is small enough to be reviewed in under 5 minutes

## See also

- `debugging/root-cause-analysis.md` — deep-dive root cause techniques
- `debugging/bug-investigation.md` — structured bug investigation workflow
- `quality/verification-before-completion.md` — quality gate after fix
- `quality/code-review.md` — peer review of the fix
