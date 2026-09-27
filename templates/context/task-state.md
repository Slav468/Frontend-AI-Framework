# Task State (checkpoint)

The live checkpoint for **the current task**: what is done, what is next, what
is blocked. This is the _Task Context_ level — it is temporary and describes
work in progress, not the project.

- Framework Context describes FAIF itself and never appears here.
- Host Project Context (`stack.md`, `architecture.md`, …) is referenced, not
  restated.
- A checkpoint describes verified state, never intended state.

## Purpose

Let a fresh session resume without re-deriving what already happened.

## Required information

```text
Goal: <one sentence>

Done:
- <step> — <what exists now, and how it was verified>

Next: <exactly one actionable step>

Decisions:
- <decision> — <one-line reason> (pointer to decisions.md when it matters)

Open questions:
- <question that blocks progress>
```

## Confirmed facts

_Empty at task start. Add an entry only after the corresponding verification
passed._

## Constraints

1. Append to _Done_; never rewrite a finished line to look better.
2. `Next` holds one step that is actionable without re-reading the task.
3. Record the state that is **verified**, not the state you intended.
4. Keep the checkpoint short — it is a handover, not a log.

## Unknowns

Anything unresolved belongs in _Open questions_; an unknown stays visible
instead of being guessed away.

## Update rules

1. Checkpoint after each verified milestone, not at the end of a session only.
2. Delete or replace the file when the task is finished — a stale checkpoint
   misleads the next task.
3. Never carry a checkpoint across projects; it is project-local by definition.

## Referenced by

- Policy: `policies/behavior/task-checkpoint.md`

---

> Sourcing: `confirmed from` the last green verification run in this project.
