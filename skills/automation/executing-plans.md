---
name: executing-plans
description: Execute an implementation plan task-by-task — read each task, implement, verify, commit, then move to the next. Native execution method for plans created with writing-plans.
tier: extended
tags:
    - execution
    - plan-implementation
    - task-by-task
    - native
category: automation
allowed-tools: [browser-use, cline]
composes: [rules/*/planning.yml]
requires: [rules/*/general.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT skip task verification — each task must pass its own tests before moving on.'
    - 'Do NOT implement multiple tasks at once — finish one before starting the next.'
    - 'Do NOT deviate from the plan without updating it — changes need re-approval.'
    - 'Do NOT skip commits — each task deserves its own commit.'
examples:
    - label: 'Execute feature plan'
      input: 'Implement the user profile plan from docs/superpowers/plans/2024-01-15-user-profile.md'
      output: 'Executed 6 tasks sequentially, each verified and committed, plan marked complete with all checkboxes checked'
---

# Executing Plans

Execute an implementation plan task-by-task. Read each task, implement it, verify it passes its own tests, commit,
then move to the next. This is the native execution method for plans created with `planning/writing-plans.md`.

## When To Use

- You have a completed implementation plan (from `planning/writing-plans.md`)
- The user chose the native execution method
- You're implementing tasks yourself in the current session
- Tasks have clear dependencies and sequence

## When NOT To Use

- No plan exists yet — create one with `planning/writing-plans.md` first
- The user chose subagent-driven execution — use `automation/subagent-driven-development.md` instead
- Tasks are fully independent and parallelizable — consider dispatching-parallel-agents

## Method

### Step 1: Read and Understand the Plan

1. Read the plan header — Goal, Architecture, Tech Stack, Spec path, Global Constraints
2. Read all tasks and their Interfaces blocks
3. Confirm you understand each task's Goal, Files, Tests, and Verification
4. Identify task dependencies — which tasks must complete before others can start

### Step 2: Execute Task-by-Task

For each task in order:

1. **Read the task** — Goal, Files to create/modify, Interfaces, Tests, Verification command
2. **Write the failing test first** (TDD) — the test defined in the task's Tests block
3. **Run the test** — confirm it fails (red)
4. **Implement minimal code** — just enough to make the test pass
5. **Run the test again** — confirm it passes (green)
6. **Run the Verification command** — the command specified in the task
7. **Run type check and lint** — clean on changed files
8. **Commit** — `git add` and `git commit` with a descriptive message
9. **Check off the task** — mark the checkbox in the plan document

### Step 3: Cross-Task Verification

After all tasks complete:

1. **Run the full test suite** — no regressions across all tasks
2. **Run integration tests** — verify cross-task flows work
3. **Run the plan's final verification** — if the plan specifies one
4. **Review the whole change** — all files, all commits, coherent whole

### Step 4: Handoff

1. Present the completed work to your human partner
2. List what was done (all tasks, all commits)
3. Note any deviations from the plan and why
4. Recommend next steps or follow-up work

## Guardrails

- **One task at a time** — finish one task completely before starting the next
- **No scope creep** — implement exactly what the task defines, no more
- **No plan deviation without update** — if you need to change the plan, update it and get re-approval
- **Every task gets a commit** — atomic commits per task for clean history
- **Verification before commit** — tests must pass before committing

## Checkpoints

- [ ] Plan read and understood — all tasks, dependencies, constraints
- [ ] Each task executed: test written, implemented, verified, committed
- [ ] Full test suite passes after all tasks
- [ ] Integration/cross-task flows verified
- [ ] Plan marked complete — all checkboxes checked
- [ ] Work presented to human partner with summary

## Done-when

- All tasks in the plan are implemented, verified, and committed
- Full test suite passes with no regressions
- Plan document shows all tasks complete
- Human partner has been briefed on the completed work

## See also

- `planning/writing-plans.md` — create the plan to execute
- `automation/subagent-driven-development.md` — alternative subagent-driven execution
- `automation/dispatching-parallel-agents.md` — parallel agent execution
- `quality/verification-before-completion.md` — quality gate after execution
