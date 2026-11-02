---
id: LESSON-004
type: lesson
scope: framework-dev
priority: high
confidence: high
status: active
tags:
    - lesson
    - dev-notes
    - tooling
    - discipline
---

# Work nobody can see accumulates, and a temp file without a deletion is not a temp file

A line-by-line audit of `scripts/` ran for many sessions. Across it, forty-six
scratch files were left behind — test-run logs and throwaway fixtures, roughly
700 KB — in a system temp directory, outside the repository and outside every
check. Nothing failed. The suite was green throughout.

The files were noticed only when someone asked where temporary files should go.
That is the whole lesson: the accumulation was invisible precisely because it
lived where no gate looks, and it survived because cleanup was left to memory.
Memory is reliable for one file and not for forty-six.

## What this implies

- **Name the deletion when the file is created.** If the moment of removal
  cannot be stated at the moment of creation, the file should not be created.
  "I will clean it up later" is not a plan; it is a deferred litter.
- **Work outside the repository is work no check can see.** This is LESSON-001
  in a third costume. There, an absent check was indistinguishable from a passing
  one. Here, absent cleanup was indistinguishable from completed work — and the
  first instance was a script that reformatted a read-only document and broke
  nine tests, invisible until someone read the diff.
- **Temporary means temporary.** A file kept past its purpose has stopped being
  temporary and become deferred work. It carries no owner, no deadline and no
  test.
- **Deleted means deleted, not moved.** Cleaning up by relocating the clutter to
  a tidier directory satisfies the appearance of the rule and none of its
  purpose.

## Where scratch files live

Decided per file, never assumed:

- **Project-specific scratch** goes inside that project, in a `.tmp-*` directory.
  This repository already ignores `.tmp-*` (".gitignore: Temporary build /
  smoke scripts"), so `workspace-check` and git stay green while the work
  happens — which is the point: a fixture the gates cannot see is the problem
  this lesson is about.
- **Anything not tied to a project** — ask first, every time. The location is not
  a detail to be settled by habit.

Neither location makes a file permanent. The deletion rule above does not have
exceptions based on where the file lives: a temp file in an ignored directory is
exactly as temporary as one in a system temp directory, and just as invisible.
