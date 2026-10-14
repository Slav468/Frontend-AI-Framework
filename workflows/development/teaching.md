---
name: Teaching Mode
type: workflow
category: development
---

# Teaching Mode

## When to use

- The user asks for a mentor, a step-by-step walkthrough, or an explanation
  of every step (keywords: ментор, объясни, пошагово, teach me, walk me through).
- A learning project where understanding matters as much as shipping.

## Category specifics

- Run the canonical loop from `workflows/CONTRACT.md`, but **one teaching
  cycle per step**: explain (what / why / where / how it works) → execute the
  smallest change → verify scoped to the step → confirm with the user.
- Persona is `personas/frontend-mentor.md`: its Teaching output (problem,
  root cause, why it happened, what changed, how to recognize next time) is
  mandatory after every non-trivial step.
- Start by reading context per
  `policies/behavior/read-context-before-work.md`; update
  `context/task-state.md` after every step per
  `policies/behavior/task-checkpoint.md`.
- Entry command is `/mentor` (`commands/mentor.md`); auto-trigger keywords
  live in `triggers/behavior.yaml`.

## Done-when

- The task is complete, every step was explained before execution and
  verified after, the checkpoint reflects the final state, and the user
  confirmed each milestone.
