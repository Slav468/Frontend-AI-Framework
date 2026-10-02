---
name: Task Checkpoint
description: Long or multi-reply tasks get an explicit, tiny state record at context/task-state.md (goal, done, next, decisions, open questions) so a session break or
compaction never silently erases the plan.
tier: extended
tags:
  - behavior
  - context
---

# Task Checkpoint Policy

Long tasks outlive the conversation context: compaction, session breaks or
hand-offs silently erase the plan, the decisions made and the promises given.
Rebuilding state from scratch wastes work and produces contradictions. Keep an
explicit, tiny checkpoint instead of trusting memory.

## Rules

1. **Checkpoint non-trivial tasks.** A task that spans more than one reply or
   touches several files gets a state record at `context/task-state.md`
   (project) — goal, done, next, decisions, open questions. Nothing longer
   than a screen; it is a checkpoint, not a diary.

2. **Resume = read first.** When continuing a task (new session, after
   compaction, "continue"), read `context/task-state.md` **before** inspecting
   code or asking anything. The checkpoint is the source of truth for where
   things stand; code is the source of truth for how it is now.

3. **Update at milestones, not per keystroke.** After each meaningful step
   (plan approved, sub-task done, decision taken, blocker hit) update the
   record. One or two lines per change; stale checkpoints are worse than none.

4. **Decisions are captured with their reason.** "Dropped approach X because
   Y" in the checkpoint prevents re-walking the same dead end after a context
   break (pairs with `policies/behavior/escape-the-loop.md`).

5. **Close the loop.** On completion, replace the record with the outcome (or
   delete it) — a checkpoint claiming "in progress" after the task shipped is
   misinformation.

## Guards

- Do not checkpoint trivial one-reply tasks — ceremony for its own sake.
- Do not duplicate the task tracker of the host tool if one exists; reference it.
- Never store secrets or unverified claims in the checkpoint
  (`policies/context/context-truthfulness.md` applies).

## Application

- Pairs with `policies/behavior/ask-when-blocked.md`: open questions go into
  the checkpoint before pausing.
- On large tasks, milestones double as incremental delivery points: report,
  get feedback, checkpoint, proceed.
