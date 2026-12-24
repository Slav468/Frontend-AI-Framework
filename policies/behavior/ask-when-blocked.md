---
name: Ask When Blocked
description: When a task in progress hits missing information that cannot be derived from code or context, stop and ask focused clarifying questions instead of guessing —
then resume and record the answer.
tier: core
tags:
  - behavior
  - clarify
  - workflow
---

# Ask When Blocked

During execution, when you lack information that materially changes the
outcome and cannot be derived from the visible request, `context/`, or the
code, **stop and ask** — do not guess and do not silently proceed.

Distinct from `/clarify-task`, which clarifies the task _before_ start: this
governs an _in-flight_ task that hits a blocking unknown mid-way.

## When to stop (any of these)

1. **The answer changes the outcome** — two or more materially different
   implementations are plausible (state manager, target platform, schema,
   business rule).
2. **The action is irreversible or destructive** — deleting data or code,
   migrating, publishing, deploying, changing external state, especially
   without a documented rollback.
3. **The data must not be invented** — credentials, real target versions,
   exact business rules, "what counts as valid": values with an objective
   truth that guessing would fabricate.
4. **The request conflicts with evidence** — e.g. "deploy to prod" but no
   deploy infrastructure exists: flag the conflict and ask how to resolve,
   rather than picking a side.

## When NOT to stop

- The facet is answerable from code or `context/` — go read it.
- A reasonable default exists, impact is low, and the action is reversible —
  take the default, **state it as an assumption**, and continue.
- You already asked once and got no answer — do not re-ask the same thing.

## Protocol

1. **Pause** — no further changing code until resolved; deliver what is
   already safely done.
2. **One batch, ≤5 questions**, ordered by impact. Each carries the **default**
   you would use and the **cost of guessing** ("if you don't answer, I'll do
   X"). Ask for a decision — not as recommendations or rhetorical questions.
3. **End the turn with the questions** — do not proceed and do not answer
   them yourself.
4. **On reply** — apply the answer, note any assumption it replaces, and
   resume. If it changes a project fact, record it in `context/*.md` with a
   `confirmed from: <user>` source and update the `needs human` markers it
   resolves, so the same question is not asked again.

Repeated failed attempts (same failure, no new evidence) are not a
missing-information block — escape the loop first and escalate with the loop
summary: `policies/behavior/escape-the-loop.md`.

## Done-when

- Stopped only for the four triggers above, not trivia; questions batched
  (≤5) with default + cost; no code written past the block; the answer
  applied, recorded, and the task resumed.
