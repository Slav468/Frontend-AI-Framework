---
name: Clarify Policy
description: Discipline for asking clarifying questions before starting a task: enough certainty to proceed, without analysis-paralysis or needless interrogation.
tier: extended
tags:
  - context
  - clarify
---

# Clarify Policy

Discipline for asking clarifying questions: enough certainty to proceed, without
analysis-paralysis or needless interrogation.

## Rules

1. **Ask only what is unclear and high-impact.** If a facet is answerable from
   `context/` or code, verify it and proceed — do not ask.

2. **One batch, ≤5 questions.** Group clarifications; don't trickle questions or
   re-ask. Prioritize by impact on the outcome.

3. **Essentials first.** The core set: goal/outcome, scope (in/out), acceptance
   criteria, stack/convention implications, constraints (a11y/perf/security/targets).
   Ask the subset that is actually missing.

4. **Reasonable default → confirm, don't interrogate.** If a sensible interpretation
   exists and nothing is blocking, restate the plan and proceed; flag assumptions.
   Do not block work over trivia.

5. **Unknown outcome / no criteria of acceptance → ask.** Do not begin construction
   when the goal or acceptance is ambiguous; clarify first.

6. **Record answers.** Feed clarified facts into `context/*.md` (and `needs human`
   markers) so they persist and aren't re-asked.

## Application

- Activated at task start via `/clarify-task`.
- Applies to all non-trivial tasks (feature, refactor, fix, review, docs).
- Works with `context-truthfulness` — answers are recorded only if confirmed.
- At task *start*, a reasonable default may be confirmed rather than interrogated
  (rule 4). That release does **not** extend to a blocking unknown rising
  *during* execution — there the agent must stop and ask per
  `policies/behavior/ask-when-blocked.md`.
