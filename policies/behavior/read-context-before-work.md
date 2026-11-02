---
name: Read Context Before Work
description: Before any implementation, read the task checkpoint and relevant project context so decisions are grounded in evidence, not memory.
tier: core
tags:
    - behavior
    - context
---

# Read Context Before Work Policy

Do not start implementation on assumption. "Evidence over claims" applies to
reading context, not only to verification.

## Rules

1. **Read before implementing.** Before writing or editing code on any
   non-trivial task, read `context/task-state.md` (when it exists) plus the
   relevant `context/*.md` (stack, conventions, decisions) and the applicable
   trigger's include set. Code is the source of truth for how it is now; the
   checkpoint is the source of truth for where things stand.

2. **Resume = read first.** When continuing a task (new session, after
   compaction, "continue"), read `context/task-state.md` **before** inspecting
   code or asking anything — same rule as
   `policies/behavior/task-checkpoint.md`, made non-skippable here.

3. **No partial reads.** Reading one context file and assuming the rest is a
   violation: task-state, conventions and decisions move together. If a file
   is missing, say which one and proceed on the remaining evidence —
   do not silently skip.

4. **Report what was read.** In the task summary, state which context files
   were read and what was not available, labelled `confirmed` / `inferred` /
   `assumed` per `skills/CONTRACT.md`.

## Application

- First gate in the runtime model: `... → Context Engine → Implement`.
  Applies before `skills/CONTRACT.md` step 1 (Inspect) on every non-trivial
  task.
- Complements `policies/behavior/task-checkpoint.md` (write side) and
  `policies/behavior/verification-before-completion.md` (verify side):
  checkpoint writes the state, this policy reads it, verification proves it.
- Pairs with `checklists/before-coding.md` (Context section): the checklist
  is the hands-on sequence, this policy is the always-on requirement.
