# /clarify-task

Before starting work, ask focused clarifying questions to make sure the task is
understood correctly. Then proceed (and optionally update context).

## Behavior

1. Given a task, classify what is **clear** vs **unclear** from the request.
2. Check the already-known fact (from `context/` or the visible request):
    - goal / desired outcome;
    - scope & boundaries (what's included, what's not);
    - acceptance criteria ("done" definition);
    - stack/convention implications;
    - constraints (a11y, perf, security, browser targets).
3. Ask **only the unclear, high-impact questions** in one batch (≤5):
    - if a criterion is missing or ambiguous → ask;
    - if answerable from code/context → do NOT ask, proceed on evidence.
4. **State the scope explicitly before building** (one line each):
    - `In scope:` — the acceptance criteria and what will be changed;
    - `Out of scope:` — what is intentionally NOT changed (refactors, adjacent
      modules, extra polish). This is the anti-scope-creep anchor: the user can
      correct the boundary before code is written.
5. Confirm a 1-line plan reflecting the answers, then continue the pipeline
   (Trigger → Context → Persona → Rules → Skill → Workflow → Validation).
6. If an answer changes a project fact, update the relevant `context/*.md`.

## Activated by

- `/clarify-task`
- Runs at the start of any non-trivial task (before planning/building).

## Resources

- Rules: `policies/context/context-truthfulness.md`
- Context templates (dose a fact changes): `context/*.md`

## Done-when

- Task understood (goal, scope, acceptance); scope stated (`In`/`Out of scope`);
  only essential questions asked; plan confirmed.

## Mid-task

If a blocking unknown appears while executing (not at start), do not guess —
stop and ask per `policies/behavior/ask-when-blocked.md` (batched ≤5 questions,
each with default and cost of guessing).
