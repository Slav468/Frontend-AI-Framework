---
name: Verification Before Completion
description: Never declare a task done on assumption: run the relevant verification (type-check/lint/build/tests/behavioral check) scoped to the change, and report what
was verified and how.
tier: core
tags:
  - behavior
  - verification
---

# Verification Before Completion Policy

Do not declare a task done until the result is actually verified. "Evidence over
claims."

## Rules

1. **Never claim completion on assumption.** Only mark done after running the
   relevant verification for the change (type-check, lint, build, tests, or
   behavioral check), scoped to the edited code.

2. **Verify the actual thing.** Confirm the outcome the task asked for, not just
   "it compiles". Reproduce and confirm a fix actually fixes the symptom.

3. **Report evidence.** In the completion summary, state what was verified and how
   (command used, result), and what was not.

4. **Scoped verification.** Run checks on the edited scope unless a full check is
   justified; do not silently skip verification.

5. **Unverifiable → say so.** If you cannot verify (no tests, no build step),
   state it and the risk, rather than pretending it passed.

6. **Re-read the full diff at the final gate.** Verification is not only running
   checks: before declaring done, re-read your own complete diff — unintended
   files and scope creep are removed or explicitly explained (mid-skill this is
   step 7 Review; this rule makes it non-skippable at the completion gate).
   Temporary files left on disk are governed by `behavior/workspace-cleanliness`,
   which this rule points at rather than restates.

## Application

- Final gate in the runtime model: `... → Workflow → Validation`.
- Applies to fix, refactor, feature, docs, and release tasks.
- Complements `context-truthfulness` (don't state unverified facts) and
  `cli/framework` ≥ any rule: if a check fails, fix before "done".
- Read side is `behavior/read-context-before-work`: verification proves the
  result, read-context grounds the start — neither is skippable.
