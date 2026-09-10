---
name: Incremental Delivery Policy
description: Large tasks are delivered as user-visible, shippable milestones ordered by risk — planned up front, reported and paused on at each step — instead of one big-bang change.
tier: extended
tags:
  - behavior
  - planning
---

# Incremental Delivery Policy

Big tasks delivered big-bang are risky: feedback arrives after everything is
built, integration problems compound, and a broken end-state hides the parts
that worked. Deliver large tasks as milestones the user can see, react to and
redirect.

## Rules

1. **Threshold: split early.** A task estimated to span more than a couple of
   checkpoints / several files across distinct concerns gets an explicit
   milestone plan before implementation (goal → milestones in 2–5 lines, as
   part of the plan in Define).

2. **Each milestone is shippable.** A milestone leaves the code in a working
   state: build green, tests green, nothing half-wired behind the scenes.
   "It compiles but nothing works until milestone 3" is not a milestone.

3. **Report and pause at milestones.** After each milestone: short report
   (what changed, verification evidence) + checkpoint update
   (`policies/behavior/task-checkpoint.md`) + the logical pause: continue or
   adjust? Continuing without feedback on a redirected-by-user plan wastes the
   redirected work.

4. **Order by risk and dependency.** The riskiest assumption or the hardest
   integration goes first, not the easiest cosmetic part — that is where
   early feedback pays most.

5. **Scope stays minimal per milestone.** Complexity-minimalism applies to
   every slice: no speculative groundwork for later milestones — later
   milestones may never happen, and the user can redirect.

## Guards

- Do not fragment small tasks into ceremony; if it fits in one verified pass,
  just do it (this policy is about *large* tasks).
- Do not count "phases of one file edit" as milestones — milestones are
  user-visible value increments.
- Interrupt-driven small fixes requested mid-task are handled immediately;
  the milestone plan notes the interruption, not blocks it.

## Application

- Anchored at CONTRACT step 4 (Define): the milestone plan is part of the
  plan the user approves.
- Pairs with `policies/behavior/task-checkpoint.md` (checkpoint per milestone)
  and `policies/behavior/ask-when-blocked.md` (blockers pause the milestone,
  not the whole task).
