---
name: Code Review
description: Conduct a structured code review — findings with severity and evidence, correctness/a11y/perf/security dimensions, no preference-driven nits and no edits.
tier: core
tags:
  - quality
---

# Code Review

Produce a review a senior engineer would sign: every finding is actionable,
evidenced and prioritized; style preferences don't masquerade as issues.

## When To Use

- Reviewing a diff/PR/changeset before merge.
- Auditing an existing module for correctness and maintainability.

## Method

1. Read the **task/goal first**, then the diff — judge changes against intent,
   not against how you'd have written it.
2. Skim structure → read hot paths line-by-line. Focus budget on: state
   management, error handling, boundary (auth/validation) code, tests.
3. Run the project's checks (`lint`, `typecheck`, tests) — anything they
   catch is context, not a substitute for reading.

## Finding categories (ordered by weight)

- **Correctness**: unhandled states (loading/error/empty), race conditions,
  stale closures, wrong dependency arrays, missing cleanup, off-by-one and
  falsy traps (`0`, `""` treated as missing).
- **Security/a11y** (see dedicated review skills): trust boundaries, focus
  management, contrast, keyboard reachability.
- **Design**: hidden coupling, duplicated logic that already exists elsewhere,
  components doing three jobs, props that will sprout boolean flags.
- **Tests**: do they assert *behavior* or implementation? Is the regression
  this change could cause covered at all?
- **Nits** (naming, order, formatting): batch at the end, mark explicitly as
  optional. Never block a PR on them.

## Report format

- Per finding: `file:line` — severity (blocker / major / minor / nit) —
  what breaks and when — concrete suggested fix.
- Lead with what's good and why it's correct; reviews that only list faults
  teach nothing about what to keep.
- Do not edit code during a review task unless explicitly asked.

## Checkpoints

- Every finding has severity + evidence + remediation; nits separated.
- Correctness, security, a11y, performance, test dimensions all visited.
- Findings reference intent: would this code fail its actual requirement?

## Done-when

- The review gives a clear verdict (approve / request changes) where the
  blockers, if fixed, are sufficient for merge.
