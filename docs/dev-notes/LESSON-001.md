---
id: LESSON-001
type: lesson
scope: framework-dev
priority: high
confidence: high
status: active
tags:
    - lesson
    - dev-notes
    - gates
---

# An absent check is indistinguishable from a passing one

Three failures in one session had the same shape: something that was supposed
to be verified was not, and nothing said so.

**A gate that degraded to a no-op.** `mdcheck` compares table alignment against
a baseline read from `origin/main`. The CI checkout was shallow, so the ref did
not exist, `git ls-tree` threw, and the `catch` returned an empty baseline —
which means "nothing is pre-existing", the strictest possible reading. The gate
then reported 135 violations the branch had never introduced. It had been green
locally for weeks because the ref existed locally.

**A green run that never ran the step.** A PR added a `Markdown lint` step and
passed CI. The commit behind it contained only the staged file — the workflow
edit was never added to the index. The run was green because the gate was not in
it. Status told you nothing; the step list would have.

**A gate that does not reach the artifact.** The new markdownlint step walks
the repository. PR descriptions written in `%TEMP%` are outside it, and two
shipped with a bare fence and a missing final newline — the two errors the gate
exists to catch. The gate is only as wide as the tree it walks.

## What this implies

- A degraded gate is not a soft failure; it can be louder than the bug it
  guards. Check that a gate is still _doing_ something, not merely passing.
- Verify the mechanism, never the status: read the step list, read the exit
  path, read what the tool actually ran.
- When a tool's scope is the repository, anything authored outside it needs the
  same check run by hand before it is submitted.
