---
name: Workspace Cleanliness
description: Every temporary file an agent creates is removed before the task ends — scratch scripts, probe fixtures, log dumps, patched copies of a validator, generated
reports that were only needed to answer a question.
tier: core
tags:
  - behavior
  - cleanliness
  - workflow
---

# Workspace Cleanliness Policy

A temporary file that outlives its task is not neutral: it is read by the next
person, counted by the next inventory, committed or mistaken for something
deliberate. The failure is silent and compounds — `git status` shows it among
a dozen untracked entries, and no validator looks for it.

## Rules

1. **Prefer not to create the file.** Use `node -e`, a piped heredoc, or the
   repository's fixture helpers (`makeTmp`, `fixtureScript`) before writing to
   the working tree. A probe that never touches disk cannot be left behind.
2. **Remove what you created and no longer need** — tracked or not, on success
   or failure. A file written to answer a question is deleted once it has
   answered it. Cleanup is part of the task, not a follow-up: reporting "done"
   with leftovers is the same defect as reporting "done" without running the
   tests.
3. **A rewritten copy of a tracked file is a temporary file.** Run experiments
   on a scratch path, never by patching a tracked validator in place and
   hoping to revert — an experiment that overwrote a gate and failed to
   restore it ships the experiment.
4. **Never delete a file you did not create.** Untracked files in a working
   tree are somebody's draft; when provenance is unclear, leave it and say so.
5. **Check the tree before finishing.** `git status --short` is part of the
   completion gate: every untracked entry is removed, or named in the summary
   as deliberately left behind and why.
6. **Watch shell redirection.** Platform quirks create files where none was
   intended (`2>nul` in Git Bash creates a file named `nul`); check what
   actually happened before concluding nothing was written.

Pairs with `behavior/verification-before-completion`: its diff review catches
debug leftovers in changed code, this catches files that were never meant to
change anything. Applies to every task type, including read-only
investigation — a task that changes no source file can still leave four.
