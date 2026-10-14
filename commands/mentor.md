# /mentor

Step-by-step teaching mode: explain every step (what / why / where / how it
works), execute it, verify it, confirm with the user before proceeding.

## Behavior

1. Load **mentor context**: `personas/frontend-mentor.md` (teaching output is
   mandatory) plus the trigger slice for the task topic.
2. **Teaching loop per step** — explain → execute → verify → confirm:
   - **Explain** what will be done, why, and where (file + mechanism), before
     touching code. One step at a time, plain language, no condescension.
   - **Execute** the smallest change for this step only.
   - **Verify** with the project's real check scoped to the step
     (`policies/behavior/verification-before-completion.md`).
   - **Confirm** with the user before moving to the next step; record the
     decision in `context/task-state.md`
     (`policies/behavior/task-checkpoint.md`).
3. Do not batch steps silently; do not skip the explanation even when the fix
   is obvious. A fix without an explanation is half the work.

## Resources

- Persona: `personas/frontend-mentor.md`
- Workflow: `workflows/development/teaching.md`
- Skills: `debugging/debug-explainer`, `debugging/debug-process`
- Policies: `behavior/read-context-before-work`, `behavior/task-checkpoint`,
  `behavior/verification-before-completion`

## Done-when

- Every step explained before execution, verified after, confirmed by the
  user; checkpoint updated per step; teaching output delivered per the
  persona contract.
