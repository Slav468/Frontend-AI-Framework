---
name: Clarify Task
type: workflow
category: analysis
---

# Clarify Task (before work)

## Purpose

Ensure the task is understood correctly before executing, via a short, disciplined
set of questions — avoiding both assumption and analysis-paralysis.

## When to use

Start of any non-trivial task: feature, refactor, fix, review, doc writing.

## Workflow

1. **Classify** — split the request into known vs unknown facets.
2. **Check evidence** — consult `context/` and visible code for answers.
3. **Ask** — one batch of ≤5 high-impact questions, only for unknown facets:
    - goal / outcome;
    - scope (in/out);
    - acceptance criteria;
    - stack / convention implications;
    - constraints (a11y, perf, security, targets).
4. **Confirm** — restate a short plan; get the green light.
5. **Record** — feed answers into `context/*.md` if they add project facts.

## Guards

- Do not ask what is answerable from code/context — rely on evidence.
- Do not ask the same question twice; group into one batch.
- If a reasonable interpretation exists and nothing is blocking, confirm and proceed
  instead of turning it into an interview.

## Mid-task block

This workflow covers the task _start_. If a blocking unknown arises _during_
execution (outcome-changing, destructive, must-not-invent data, or a conflict
between the request and evidence), stop and ask again — see
`policies/behavior/ask-when-blocked.md` (batched questions with default + cost
of guessing).

## Completion criteria

- Goal, scope, acceptance understood; only essential questions asked; task confirmed.
