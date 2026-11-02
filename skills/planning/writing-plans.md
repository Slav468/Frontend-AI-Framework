---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
tier: core
tags: []
category: planning
composes: [rules/*/planning.yml]
requires: [rules/*/markdown.yml]
anti-patterns:
    - Do NOT write tasks without clear "done when" criteria — each task must have checkable results
    - Do NOT create tasks that are too large — each task should be the smallest unit with its own test cycle
    - Do NOT skip documenting file responsibilities — map out which files are created/modified before defining tasks
    - Do NOT ignore step granularity — each step should be one action with a checkable result
    - Do NOT ignore DRY and YAGNI — tasks should avoid duplication and not implement what's not needed
---

# Writing Plans

## Overview

Write implementation plans for an engineer who has not seen this codebase or this spec. Assume they write idiomatic
code in the project's language once they know the exact interface and the exact test, and that they will make a reasonable
choice wherever the plan leaves one open. What they cannot know is what you decided: which files, which names and signatures,
which values from the spec, which tests prove each task. Document those. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Context:** If working in an isolated worktree, it should have been created via the `automation/using-git-worktrees.md` skill at execution time.

**Save plans to:** `docs/superpowers/plans/YYYY-MM-DD-<feature-name>.md`

- User preferences for plan location override this default

## When To Use

- You have a spec or requirements for a multi-step task
- Before touching any implementation code
- The work spans multiple files or subsystems
- Another agent or person will implement the plan

## When NOT To Use

- Quick, clear tasks that take minutes — just do them
- Spike work (throwaway exploration) — use `planning/brainstorming.md` instead
- The user wants immediate implementation without planning

## Scope Check

If the spec covers multiple independent subsystems, it should have been broken into sub-project specs during `planning/brainstorming.md`.
If it wasn't, suggest breaking this into separate plans — one per subsystem. Each plan should produce working, testable software on its own.

## File Structure

Before defining tasks, map out which files will be created or modified and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- You reason best about code you can hold in context at once, and your edits are more reliable when files are focused.
  Prefer smaller, focused files over large ones that do too much.
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If the codebase uses large files, don't unilaterally restructure — but
  if a file you're modifying has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

## Task Right-Sizing

A task is the smallest unit that carries its own test cycle and is worth a fresh reviewer's gate. When drawing task boundaries: fold setup,
configuration, scaffolding, and documentation steps into the task whose deliverable needs them; split only where a reviewer could meaningfully
reject one task while approving its neighbor. Each task ends with an independently testable deliverable.

## Step Granularity

**Each step is one action with a checkable result:**

- "Write the failing test" — step
- "Run it to make sure it fails" — step
- "Implement the minimal code to make the test pass" — step
- "Run the tests and make sure they pass" — step
- "Commit" — step

## Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `automation/subagent-driven-development.md` (recommended) or `automation/executing-plans.md` to implement this plan
> task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the spec/design doc this plan implements — the plan argues from the spec, so the spec travels with it; executors read both]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits, naming and copy rules, platform requirements — one line each, with exact values copied verbatim
from the spec. Every task's requirements must not contradict these.]
```

## Task Definition

Each task must define:

- **Goal:** one sentence describing what this task builds
- **Files:** which files are created/modified and what each is responsible for
- **Interfaces:** exact names, signatures, types, constants the next task will consume
- **Tests:** exact test names and assertions that prove this task works — the test is written before the code
- **Verification:** the command to run and the output that means it passed
- **References:** another task's Interfaces block says what to use; the plan does not repeat that task's code

A plan is the set of decisions the implementer cannot make alone. A plan longer than the code it describes has written the code instead. Lines that decide nothing ("TBD",
"handle edge cases", "add appropriate validation", "write tests for the above", a type or function no task defines) are the opposite failure, and the self-review catches
both.

## Self-Review

After writing the complete plan, look at the spec with fresh eyes and check the plan against it. This is a checklist you run yourself — not a subagent dispatch.

1. **Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? List any gaps.
2. **Step scan:** Every step must let the implementer write exactly one reasonable thing, and no step may carry more than that: a line that decides nothing is a gap, a
   function body the signature and tests already determine is a transcript. Fix both.
3. **Type consistency:** Do the types, method signatures, and property names you used in later tasks match what you defined in earlier tasks? A function called
   `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.
4. **Review Focus:** For each input class or failure mode the spec implies, is there a task whose tests exercise it? The five uncovered ones most likely to bite a person
   go in the Review Focus section, and each line there gets its test added to the owning task. An empty section means you checked and found none, not that you skipped the
   check.
5. **Proportion:** Compare the plan's length to the spec's. A plan several times longer than the spec it implements is a transcript of the program, not a plan. If code
   blocks are most of the document, replace bodies with signatures, test names and assertions, and check that each step is still unambiguous.

If you find issues, fix them inline. No need to re-review — just fix and move on. If you find a spec requirement with no task, add the task.

## Execution Handoff

After saving and self-reviewing the plan, link it for your human partner to read. If they have already explicitly supplied an execution method, ask them to review the
plan and confirm it captures what they want; wait for that review before implementation, then use the preserved method. Otherwise, ask them to review the plan and choose
an execution method before implementation.

### When no execution method has already been supplied

> "Plan complete and saved to `docs/superpowers/plans/<filename>.md`. Please review the plan. Which execution approach would you prefer?"

- **Subagent-driven** - A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most
  thorough; costs a fresh context per task and per review.
- **Native** - I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch.
  Cheapest and fastest; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the design.

> For this plan I recommend <one of the two>, because <one sentence from the plan: how much the tasks depend on each other's interfaces, how many there are, what a
> shipped mistake would cost>. Does the plan capture what you want, and which approach should we use?"

### When an execution method has already been supplied

> "Plan complete and saved to `docs/superpowers/plans/<filename>.md`. Please review the plan. Does it capture what you want?"

### If Subagent-driven chosen

- **REQUIRED SUB-SKILL:** Use `automation/subagent-driven-development.md`

### If Native chosen

- **REQUIRED SUB-SKILL:** Use `automation/executing-plans.md`

## Checkpoints

- [ ] Plan header complete with Goal, Architecture, Tech Stack, Spec path, Global Constraints
- [ ] File structure mapped before task decomposition
- [ ] Each task has: Goal, Files, Interfaces, Tests, Verification, References
- [ ] Each step is one action with a checkable result
- [ ] Self-review completed: spec coverage, step scan, type consistency, Review Focus, proportion
- [ ] Human partner reviewed and execution method confirmed

## Done-when

- Plan document saved with complete header and task definitions
- Self-review passed with no gaps or TBD lines
- Human partner has reviewed and confirmed the plan captures what they want
- Execution method (subagent-driven or native) has been chosen

## See also

- `planning/brainstorming.md` — requirements clarification before planning
- `automation/subagent-driven-development.md` — subagent-driven execution method
- `automation/executing-plans.md` — native execution method
- `automation/using-git-worktrees.md` — isolated worktree context
