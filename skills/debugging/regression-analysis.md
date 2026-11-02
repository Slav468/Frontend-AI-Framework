---
name: Regression Analysis
description: Find the change that broke working behavior — git bisect, release diff, and the missing guard test.
tier: core
tags:
    - debugging
---

# Regression Analysis

## Purpose

Find the change that broke working behavior: bisect to the
commit, diff the release, and add the guard that was missing.

## When To Use

- It worked before and broke after a change.
- A release diff or dependency bump is suspect.
- The failure is deterministic on new code, green on old.
- A guard test should have caught it but did not exist.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the regression checkpoints below.

## Regression triage

- Lock the reliable repro first: same steps, same data, same
  environment on old and new code.
- Bisect mechanically: `git bisect` between the last green and
  the first red commit — no code reading until bisect names it.
- Diff the culprit: behavior change, flag flip, dependency bump,
  or contract shift — name which one moved.
- Distinguish real regression from flake: rerun both ends; a
  flake flips without code change and needs quarantine, not
  a revert.
- Check the change's own tests first: the commit that broke
  behavior usually shipped without a guard for that behavior —
  the missing-test pattern names where the next one hides.

## Checkpoints (regression)

- Green-versus-red endpoints recorded with the shared repro.
- Culprit commit or bump named by bisect evidence.
- Flake excluded by reruns before any revert.
- Missing guard added: fails on red, passes on green.
- The culprit commit's test gap noted for the next audit.

## Done-when

- Culprit change named with bisect proof; revert or fix chosen
  explicitly; the guard test locks the behavior.
