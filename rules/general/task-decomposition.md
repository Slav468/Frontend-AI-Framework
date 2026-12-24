# Task Decomposition

Break a non-trivial task into subtasks before writing code, and route each
subtask to the persona that owns its domain.

## When it applies

- Non-trivial only: the task spans multiple files, several domains (e.g.
  form + a11y + API), or more than one verification cycle.
- A single-file, single-change task is done directly — decomposing a trivial
  task is overhead, not rigor.

## How to decompose

- Split by outcome, not by file: each subtask states what will be true when it
  is done and how that is verified.
- Split where one part can fail without invalidating the rest.
- Recurse only until each subtask is directly executable, then stop — further
  splitting is coordination overhead, not rigor.
- Keep the dependency order explicit: a subtask may only consume what an
  earlier subtask delivers.
- Name the smallest subtask set that covers the requirement; if two subtasks
  always change together, they are one subtask.
- If execution disproves the decomposition — a subtask keeps failing its
  verification or reveals hidden coupling — re-split and say what changed
  instead of pushing through a stale plan.

## Persona per subtask

- Route each subtask through `triggers/INDEX.md` (paths win, then keywords) to
  select its persona; merge include sets when a subtask spans topics.
- No trigger matches — default persona per `triggers/INDEX.md`:
  `personas/senior-frontend-engineer.md`.
- State the persona choice per subtask in the plan or handoff, so review can
  check the lens matched the domain.

Operationalized by `skills/planning/task-decomposition.md`.
