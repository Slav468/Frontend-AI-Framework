---
name: Debug Explainer
description: Mentor-style debugging report — symptom → proven root cause → why it happened → what changed and why it works → how to recognize it next time. A silently fixed bug is an unfinished task.
tags:
  - debugging
  - mentoring
tier: extended
---

# Debug Explainer

## Purpose

Deliver the outcome for **Debug Explainer** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- Always, as the closing step of any debugging task (pair with
  `debugging/debug-process` or `debugging/root-cause-analysis`).
- The user asked "why did this break?" — or didn't, and still deserves the answer.

## Process

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step.

## Checkpoints

- Reproduce first; isolate the smallest failing case.
- Confirm root cause with evidence (profiler, network trace, snapshot) before fixing.
- Fix the smallest slice; add a regression guard (test or check).

## The report (mandatory format)

1. **Symptom** — what the user saw, in user terms ("button does nothing on
   mobile"), not in code terms.
2. **Root cause** — the actual reason, with the evidence that proved it
   (which check/log/trace confirmed it). Distinguish root cause from
   symptom-chain: list intermediate links if they matter.
3. **Why it happened** — the mechanism in 1–3 sentences: what condition
   triggered it, when it was introduced (if traceable), why it surfaced
   now. This is the teaching payload — write it so a teammate would catch
   the same class of bug.
4. **What changed & why it works** — the fix and the causal link to the
   root cause; rejected alternatives with their trade-offs when the choice
   wasn't obvious.
5. **How to recognize it next time** — the recognizable symptom/pattern,
   plus the recurrence guard that was added (regression test, lint rule,
   checklist entry) or an explicit statement why none is feasible.

## Style rules

- Plain language; no condescension; no filler transitions.
- Evidence over assertion: every causal claim is backed by what was
  observed, not "probably".
- If the root cause is still a hypothesis (couldn't fully prove it), say so
  explicitly and name what would prove/disprove it — never fake confidence
  (`policies/context/context-truthfulness.md`).

## Done-when

- The user can retell: what broke, why, what was changed, and what will
  catch a recurrence — and the guard from step 5 exists or its absence is
  explained.
