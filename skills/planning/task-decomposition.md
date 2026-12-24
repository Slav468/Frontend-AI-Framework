---
name: task-decomposition
description: Use when a task spans multiple files, domains or verification cycles — split it into dependency-ordered subtasks and route each to its owning persona before implementation
tier: core
tags: [planning, routing]
category: planning
composes: [rules/*/planning.yml]
requires: [rules/*/general.yml]
anti-patterns:
  - Do NOT decompose a trivial single-file task — direct execution is correct there
  - Do NOT split by file or layer — split by outcome, each subtask with its own verification
  - Do NOT pick personas by taste — route each subtask through triggers/INDEX.md
  - Do NOT keep two subtasks that always change together — they are one subtask
  - Do NOT decompose to a fixed depth — recurse until each leaf is directly executable, stop there
  - Do NOT plan failure handling as main-line subtasks — recovery runs when a failure actually happens
  - Do NOT push through a stale map — re-decompose when execution disproves the plan
  - Do NOT create subtasks that share inputs, acceptance and owner — separate state is what makes a subtask, not a separate agent
---

# Task Decomposition

## Overview

Turn one large task into an ordered set of subtasks, each with a done-state, a
verification and a routed persona. The decomposition **is** the plan:
implementation then proceeds subtask by subtask, each under the lens that owns
its domain, and a subtask is not left before its own verification passes.
A subtask needs **separate state** — distinct inputs, its own acceptance
check, its own failure path — not necessarily a separate agent or session.

**Announce at start:** "I'm using the task-decomposition skill to split this
into routed subtasks."

## When To Use

- The task spans multiple files, several domains (e.g. form + a11y + API) or
  more than one verification cycle (`rules/general/task-decomposition.md`).
- The work will span more than one reply or session — pair with
  `policies/behavior/task-checkpoint.md`.
- The user asks to decompose, split a task into subtasks, or plan the work.

## When NOT To Use

- Quick, clear tasks that take minutes — do them directly.
- A full plan document already exists (`planning/writing-plans.md`) — execute
  it; that skill produces the plan document, this one produces the subtask map
  itself.

## Delta over the contract

1. **Bound before splitting** (extends step 4 Define): state the whole task's
   in/out and final verification first. If you cannot state the done-state,
   stop and ask (`policies/behavior/ask-when-blocked.md`) — decomposing an
   unclear task invents scope.
2. **Split by outcome**: each subtask = what becomes true when it is done +
   how that is verified. Split where one part can fail without invalidating
   the rest. Dependency-ordered: a subtask consumes only what earlier
   subtasks deliver. Granularity test per leaf: "could I execute this
   directly, in one go, without further planning?" — recurse only while the
   answer is no, stop as soon as it is yes (guide: 3–7 top-level subtasks;
   too fine is coordination overhead).
3. **Route each subtask**: match it in `triggers/INDEX.md` (paths win, then
   keywords) → persona + include set; merge and deduplicate include sets when
   a subtask spans topics; no match → default persona
   (`personas/senior-frontend-engineer.md`).
4. **Order and present the map** (extends step 8 Report): the subtask most
   likely to invalidate the plan runs first (unknowns and riskiest parts
   before polish). Present a table — subtask, done-when, verification,
   persona — and mark which subtasks are parallelizable (no dependency
   between them): those are the candidates
   `automation/subagent-driven-development.md` can run concurrently. Then
   implement in order, running each subtask's verification before starting
   the next.
5. **Re-decompose when reality disagrees** (extends step 6 Validate): if a
   subtask fails its verification twice, or work reveals hidden coupling or
   missing scope that the map got wrong — stop, update the map, state what
   changed and why, then continue on the new map. A plan that survives
   contact with the code unexamined is not a plan (`policies/behavior/
   escape-the-loop.md`).

## Checkpoints

- [ ] The whole task's done-state is stated before splitting
- [ ] Every leaf passes the granularity test — directly executable, no fixed depth
- [ ] Each subtask has a done-when and its own verification
- [ ] Subtasks are dependency-ordered; no pair depends on each other
- [ ] Parallelizable subtasks are marked
- [ ] Every subtask has a routed persona (trigger match or documented default)
- [ ] The persona choice is stated per subtask in the report/handoff
- [ ] The map was updated when execution disproved it, with the change stated

## Done-when

- Subtask map presented; every subtask verified before the next begins
- Personas routed via `triggers/INDEX.md`, not picked by taste
- No subtask exists that is not covered by the whole task's final verification

## See also

- `planning/writing-plans.md` — when the decomposition must become a full plan
  document for another executor
- `behavior/incremental-delivery.md` — shipping subtasks as separate milestones
- `automation/subagent-driven-development.md` — executing subtasks via fresh
  subagents with per-task review
- `rules/general/task-decomposition.md` — the always-on bar this skill
  operationalizes
