---
id: LESSON-003
type: lesson
scope: framework-dev
priority: high
confidence: high
status: active
tags:
    - lesson
    - dev-notes
    - git
    - tooling
---

# A commit tool that commits the index is not a commit tool

The MCP commit helper commits what is **staged**. A call made after a sequence
of file edits produced a commit containing exactly one file — the only one a
`git rm` had staged — and reported success. Five edits were left behind in the
working tree and went out in a follow-up commit.

Nothing about the call signalled the difference, and the commit that resulted
looked plausible: a clean message, a real file, a real diff. It was caught only
because the pull request it opened had a workflow change in the diff and its
CI run did not contain the step that change was supposed to add.

## What this implies

- `git add -A` before any commit made through a tool. Treat the index as an
  explicit argument to the commit, never as a leftover from the last command.
- Check what a commit contains before pushing it: `git show --stat` is one
  command, and the alternative was a forced push and an amended commit.
- This is LESSON-001 in a different costume: the failure mode is again an
  absence — the change was never in the commit — reported as a success.
