---
name: Root Cause Analysis
description: Prove the real cause behind a symptom chain — hypothesis tests, evidence ladder, and 5-whys before any fix.
tier: core
tags:
    - debugging
---

# Root Cause Analysis

## Purpose

Prove the real cause behind a symptom chain: one hypothesis at
a time, evidence ladder, and 5-whys — before any fix.

## When To Use

- Narrowing points at several competing explanations.
- A fix is proposed but its causal link is unproven.
- The symptom chain spans layers or time (async, race, cache).
- The team needs the cause written down, not just patched.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the analysis checkpoints below.

## Evidence ladder

- Write the symptom chain: user-visible effect plus every
  intermediate link down to the suspect root.
- One hypothesis, one test: state the belief, predict the
  observation, run the least invasive check — then keep or
  discard before the next hypothesis.
- Climb the ladder: log hint, breakpoint proof, trace proof,
  repro-toggle proof — stop only when removing the cause
  removes the symptom.
- Ask why five times: each answer must cite evidence, and the
  chain must end at a controllable cause, not at luck or timing.

## Checkpoints (analysis)

- Symptom chain written with links, not a single leap.
- Each discarded hypothesis named with its disproving check.
- Root proven by removal test, not by correlation.
- Fix target is the root, never a middle link.

## Done-when

- Root stated with the removal proof; discarded paths logged;
  the fix aims at the root with a guard attached.
