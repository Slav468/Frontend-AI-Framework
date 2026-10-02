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

A temporary file that outlives its task is not neutral. It is read by the next
person, counted by the next inventory, and either committed or mistaken for
something deliberate.

## Rules

1. **Remove what you created and no longer need.** A file written to answer a
   question, prove a bug, or inspect state is deleted once it has done its job.
   This holds whether or not it is tracked by git, and it is not conditional on
   the task being finished cleanly.

2. **Cleanup is part of the task, not a follow-up.** The work is not done while
   the scratch file is still on disk. Reporting "done" with leftovers is the same
   defect as reporting "done" without running the tests.

3. **Prefer not to create the file.** Use `node -e` for a one-line inspection, a
   heredoc piped to `node`, or the repository's own fixture helpers (`makeTmp`,
   `fixtureScript`) before writing a file to the working tree. A probe that never
   touches disk cannot be left behind.

4. **Never delete a file you did not create.** Untracked files in a working tree
   are somebody's draft. This repository currently carries
   `.release-v1.6.0.md` and `.release-v1.6.1.md`, which are not mine and stay.
   When unsure of provenance, leave it and say so.

5. **Check the tree before finishing.** `git status --short` is part of the
   completion gate. Every untracked entry must be either removed, or named in the
   summary as something deliberately left behind and why.

6. **A rewritten copy of a tracked file is a temporary file.** When patching a
   validator to run an experiment, write to a scratch path and delete it — do not
   modify the tracked file in place and hope to revert. An experiment that
   overwrote a gate and failed to restore it ships the experiment.

7. **Redirect to a real path.** Shell redirection quirks create files where none
   was intended: in Git Bash, `2>nul` creates a file named `nul`, and a `dir`
   command with `if exist` can hang a non-interactive shell. Check what the
   platform actually did before concluding that nothing was written.

## Why this is a rule and not a habit

The failure is silent and it compounds. A leftover file does not announce itself:
`git status` shows it among a dozen other untracked entries, an inventory counts
it as a module, and the next session has no way to know whether it is a fixture,
a draft, or evidence of a half-finished refactor.

Observed in this repository's own history: a scratch `_probe.js` survived a
failed `git stash`, and a `nul` file created by shell redirection sat in the root
until a cleanup sweep found it. Both were invisible to every gate — the
validators do not look for untracked files, and neither does the audit.

## Application

- Final gate, alongside `behavior/verification-before-completion`: the diff review
  there catches debug leftovers in changed code; this catches files that were
  never meant to change anything.
- Applies to every task type, including read-only investigation. A task that
  changes no source file can still leave four.
- Reinforced by `git/git-policy` ("review the diff before commit or PR") and
  `behavior/complexity-minimalism` (do not build what the task does not need).
