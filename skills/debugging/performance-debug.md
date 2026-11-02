---
name: Debug a Performance Issue
description: Profile first, fix the measured bottleneck, re-profile —
    prove every optimization with before/after numbers.
tier: extended
tags:
    - debugging
---

# Debug a Performance Issue

Never optimize on feeling: measure, fix the biggest number, prove the
gain, repeat.

## Purpose

Replace guesswork (`memo` everywhere) with a profile-driven loop that
removes the actual bottleneck instead of moving it.

## When To Use

- Interactions feel slow: laggy input, janky scroll, heavy first paint.
- A performance budget or user report points at a specific surface.

## Method

1. **Profile on throttled hardware** — mid-tier mobile CPU/network;
   dev-machine profiles lie.
2. **Classify the cost** — load-time (bundle, initial fetch,
   render-blocking) vs runtime (re-renders, heavy loops, thrash).
3. **Fix the biggest bar first** — bundle, hot-path re-renders, sync
   main-thread loops, unthrottled handlers, fetch waterfalls.
4. **Re-profile after each fix** — one variable at a time; confirm the
   delta before touching the next suspect.
5. **Lock the gain** — add the measurement to CI/budget so the next
   PR cannot silently regress it.
6. **Attribution beats memory**: when the regression is "recent", bisect
   commits with the same profile scenario (two builds, one measurement)
   instead of diffing current code against intuition — the cause is often
   a dependency bump or data change, not the rendering code you suspected.

## Checkpoints

- Bottleneck named from a profile, not from intuition.
- Each fix verified by a before/after number.
- No speculative complexity added for unmeasured gains.
- Recent regressions bisected with identical scenarios on both builds.

## Done-when

- Target interaction meets budget on throttled hardware with numbers
  attached; guard prevents regression.
