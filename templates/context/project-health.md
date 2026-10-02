# Project Health

What is green, what is broken and what is knowingly unresolved **in this
project**. This is not a stack description (`stack.md` owns that) and not a
report about the framework that installed the agent.

## Purpose

Give the next session an honest starting point: which gates were run, when,
and what is still open.

## Required information

| Field             | What to record                                        |
| ----------------- | ----------------------------------------------------- |
| Gates             | command, result, date last run                        |
| Known limitations | what is deliberately not fixed, and why               |
| Open findings     | reproducible defect with evidence                     |
| Resolved findings | what was found, how it was fixed, how it was verified |

## Confirmed facts

_Gates: not run yet — record them with the command you actually executed and the
date. Do not copy a result from another project or assume a gate is green._

## Project decisions

Anything that intentionally deviates from a clean bill of health (a skipped
gate, a pinned dependency, a deferred migration) belongs in `decisions.md` with
a reason; this file only points at it.

## Constraints

- One line per finding, each with evidence: command output, file path, test
  name. A suspicion is not a finding.
- A resolved finding stays visible for a while — it explains why a guard exists.

## Unknowns

Anything not yet verified stays here as `needs human`. Do not promote an
unknown into a fact to make this file look complete.

## Update rules

1. Re-verify before trusting this file; stale health is worse than none.
2. Never describe the framework's own health here.
3. A change to a gate command (e.g. a new test suite) is a decision, not a
   silent edit.

## Referenced by

- Command: `/analyze-project`, `/doctor`
- Policy: `policies/production/production-policy`

---

> Sourcing: `confirmed from` a verification run performed in this project.
