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

During execution, when you lack information that materially changes the outcome
and cannot be derived from the visible request, `context/`, or the code, **stop
and ask** — do not guess and do not silently proceed.

This is distinct from `/clarify-task`: that clarifies the task _before_ start.
This policy governs an _in-flight_ task that hits a blocking unknown mid-way.

## When to stop (any of these)

1. **Answer changes the outcome.** Two or more materially different
   implementations are plausible and produce different results (state manager,
   target platform, schema, business rule).
2. **Action is irreversible / destructive.** Deleting data or code, migrating,
   publishing, deploying, or changing external state — especially when there is
   no rollback documented.
3. **Data you must not invent.** API keys/credentials, real target versions,
   exact business rules, or "what counts as valid" — values with an objective
   truth that guessing would fabricate.
4. **Request conflicts with evidence.** The request contradicts code/`context/`
   (e.g. "deploy to prod" but no deploy infra exists) — flag the conflict and
   ask how to resolve, rather than picking a side.

## When NOT to stop

- The facet is answerable from code/`context/` — go read it.
- A reasonable default exists, the impact is low, and the action is reversible —
  pick the default, **state it as an assumption**, and continue.
- You already asked once and got no answer — do not re-ask the same thing.

## Protocol

1. **Pause** — stop the current implementation step; do not write further
   changing code until resolved. Deliver what is already safely done.
2. **One batch, ≤5 questions**, ordered by impact. For each question give:
    - the **default** you would use, and
    - the **cost of guessing** ("if you don't answer, I'll do X").
3. **Wait for the answer.** End your turn with the questions; do not proceed and
   do not answer them yourself.
4. **On reply** — apply the answer, note any assumption it replaces, and
   continue. If a reply changes a project fact, record it.

## Record answers

On resolution, write the confirmed facts into the relevant `context/*.md` with a
`confirmed from: <user>` / `provided by user` source, so the same question is not
asked again. Update `needs human` markers that the answer resolves.

## Output shape

- Blocked: state the single blocking unknown; the 1-line reason it is not
  derivable; then the batch of questions.
- Do not present the batch as recommendations or rhetorical questions — ask for
  a decision, with a default and a cost.

## Checkpoints

- Stopped only for the 4 triggers above; not for trivia.
- Questions batched (≤5), each with default + cost.
- No code written past the block before the answer; no guessing.
- Answer recorded in `context/*.md`.

## Done-when

- The blocking unknown is resolved by the user (not guessed), the answer is
  applied and recorded, and the task resumes.

## Related

- Repeated failed attempts (same failure, no new evidence) are **not** a missing
  information block — escape the loop first and escalate with the loop summary:
  see `policies/behavior/escape-the-loop.md`.
