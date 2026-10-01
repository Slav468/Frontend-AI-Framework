# Task State (checkpoint)

Live checkpoint for the current task — where things stand across session
breaks and compaction. Governed by `policies/behavior/task-checkpoint.md`.

## Rules

- Exists only while a non-trivial task is in progress; replaced with the
  outcome (or deleted) when the task completes.
- Never a diary: goal, done, next, decisions, open questions — one or two
  lines each, updated at milestones.
- The checkpoint is the source of truth for *where things stand*; the code is
  the source of truth for *how things are now*.

## Fill-in template

```txt
Goal: <what "done" looks like, one line>
Done: <completed steps, newest last>
Next: <the single next step>
Decisions: <decision — because <reason>>
Open questions: <question, or "blocked on: X">
```
