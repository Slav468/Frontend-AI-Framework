---
name: Requirements Analysis
type: workflow
category: analysis
---

# Requirements Analysis

## When to use

- A request is vague ("make it better", "add a dashboard") but the work
  needs verifiable acceptance criteria.
- The task implies constraints (perf, a11y, security) that nobody stated.

## Category specifics

- Ask the few high-impact questions in one batch (`policies/context/clarify-policy.md`)
  — never interrogate. Under 5 questions.
- Split the ask into scope (what must ship), constraints (what must hold) and
  non-goals (what is explicitly out).
- Write acceptance criteria as observable behaviors the user can check, not
  implementation details.
- State assumptions that remain unconfirmed as `needs human`, don't guess.

## Done-when

- Scope, constraints, acceptance criteria and non-goals are written down;
  remaining unknowns are listed as questions or `needs human`, not resolved
  silently.
