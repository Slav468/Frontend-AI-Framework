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
policy sets a hard stop on that loop and a protocol to leave it.

This complements `ask-when-blocked`: that policy governs missing _information_;
this one governs _repeated failed attempts_.

## Trigger (any of these, 2–3 times)

1. The **same test/build/command fails again** with the same signature — the
   error message, stack trace or failing assertion is essentially unchanged.
2. The **same "fix" is re-applied** — the change is a variation of the previous
   attempt (another `console.log`, another rename, another reordering).
3. **No new evidence** was produced since the last attempt — the hypothesis was
   not tested, only re-stated.

## When NOT to trigger

- The second attempt produced genuinely new evidence (new error, new trace,
  confirmed a narrowed range). That is progress, not a loop.
- The failure is deterministic and the strategy is obviously converging.

## Protocol

1. **Stop.** Do not attempt another variation of the same class of fix.
2. **Write the loop summary** (this is the deliverable, not another attempt):
    - hypotheses tested and **excluded** (with the evidence that excluded them);
    - what the loop established (a narrowed range, a non-cause);
    - why the same strategy will not converge.
3. **Switch strategy class** — not a variation of the same. Examples:
    - adding logs → replacing the component / binary-searching inputs;
    - tweaking the fix → reproducing in isolation and tracing the data flow;
    - patching in place → rewriting the offending unit against a characterization
      test.
4. If the new class fails **once** more: escalate via `ask-when-blocked` —
   hand the loop summary to the user with a batched question (default + cost),
   e.g. "try approach X, or do you know what changed recently?".
5. On resolution, clean up: remove dead experiments/logs, keep one regression
   test that pins the root cause.

## Output shape

- A loop summary: `excluded → established → next strategy class` in 3–5 lines.
- The sticky question to the user (see `ask-when-blocked`) is asked once, with
  the evidence, not as a list of guesses.

## Contradiction guard

- This is not permission to give up after one failure — it triggers after 2–3
  _non-progressing_ attempts, and always requires evidence to exclude a
  hypothesis.

## Checkpoints

- Stopped before the 4th blind attempt; loop summary written.
- Each excluded hypothesis has evidence (not "I tried it").
- Strategy class switched, not just parameters.
- Escalation goes through `ask-when-blocked` (batch, default, cost).

## Done-when

- The loop is broken: either a new evidence-driven strategy is running, or the
  user was asked with a full loop summary — and no blind retries remain.
