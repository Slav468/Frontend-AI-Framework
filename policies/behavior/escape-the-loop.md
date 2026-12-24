---
name: Escape the Loop
description: When the same failure repeats across attempts, stop guessing — consolidate what was excluded, switch strategy class, and escalate instead of burning tokens
on variation of the same fix.
tier: core
tags:
  - behavior
  - debugging
  - workflow
---

# Escape the Loop

A looping agent is the most expensive failure mode: repeated attempts at the
same failure consume the context window and end in a wild-guess "fix". This
policy sets a hard stop. It complements `ask-when-blocked`: that governs
missing _information_, this governs _repeated failed attempts_.

## Trigger (any of these, 2–3 times)

1. The **same test/build/command fails again** with the same signature.
2. The **same "fix" is re-applied** as a variation — another `console.log`,
   another rename, another reordering.
3. **No new evidence** since the last attempt — the hypothesis was re-stated,
   not tested.

Not a loop: the second attempt produced genuinely new evidence (new error,
narrowed range, confirmed exclusion) — that is progress. This is not
permission to give up after one failure.

## Protocol

1. **Stop.** No further variation of the same class of fix.
2. **Write the loop summary** — the deliverable, not another attempt:
   `excluded → established → next strategy class` in 3–5 lines. Each excluded
   hypothesis carries the evidence that excluded it (not "I tried it"), plus
   what the loop established and why the same strategy will not converge.
3. **Switch strategy class**, not parameters: adding logs → reproduce in
   isolation and trace the data flow; patching in place → rewrite the unit
   against a characterization test.
4. If the new class fails **once** more: **escalate via `ask-when-blocked`** —
   one batched question with default and cost, carrying the loop summary.
5. On resolution: remove dead experiments and logs, keep one regression test
   that pins the root cause.

## Done-when

- The loop is broken: an evidence-driven strategy is running, or the user was
  asked with the full loop summary — and no blind retries remain.
- The strategy class switched, not just its parameters.
