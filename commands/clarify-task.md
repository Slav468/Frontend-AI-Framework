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
4. Confirm a 1-line plan reflecting the answers, then continue the pipeline
   (Trigger → Context → Persona → Rules → Skill → Workflow → Validation).
5. If an answer changes a project fact, update the relevant `context/*.md`.

## Activated by

- `/clarify-task`
- Runs at the start of any non-trivial task (before planning/building).

## Resources

- Rules: `policies/context/context-truthfulness.md`
- Context templates (dose a fact changes): `context/*.md`

## Done-when

- Task understood (goal, scope, acceptance); only essential questions asked; plan confirmed.
