---
name: Lessons Loop Policy
description: Record lessons learned while working — a stated preference, a gotcha the tests revealed, a tool the repo actually requires — into context/lessons.md so they are not lost between sessions.
tier: extended
tags:
  - context
  - learning
---

# Lessons Loop Policy

Project facts live in `context/*.md` (synced from code). But the lessons
learned *while working* — a preference the user stated, a gotcha the tests
revealed, a tool the repo actually requires — are not facts of the codebase
and are lost between sessions unless recorded. Record them once, reuse them
forever.

## Rules

1. **Where.** Confirmed lessons go to `context/lessons.md` — one line each:
   date, the lesson, and the source (`user:`, `code:`, `evidence:`).

2. **What qualifies.** A lesson is *confirmed* only by an explicit user
   statement or by code/test evidence. "I think the user prefers pnpm" is not
   a lesson; "user: tests run via pnpm, not npm" is.

3. **What does not.** Do not record task-specific trivia, one-off debugging
   paths, or anything `sync-context` already extracts from code. If a
   "lesson" is really a fact of the stack, put it in the right `context/*.md`
   instead.

4. **Dedup and decay.** Before adding, check the file — update an existing
   line instead of appending a near-duplicate. If a lesson is contradicted by
   newer evidence, rewrite it with the new date; never keep both.

5. **Needs human stays out.** Unverified suspicions go through
   `/clarify-task` or `needs human` markers, not into lessons.

## Application

- At task end (Report step): if something was learned that a future session
  would otherwise rediscover the hard way, add it — then stop. One line.
- Pairs with `policies/behavior/task-checkpoint.md`: decisions with project-wide
  value graduate from the checkpoint into lessons when confirmed.
