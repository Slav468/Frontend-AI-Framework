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

## Application

- Final gate in the runtime model: `... → Workflow → Validation`.
- Applies to fix, refactor, feature, docs, and release tasks.
- Complements `context-truthfulness` (don't state unverified facts) and
  `cli/framework` ≥ any rule: if a check fails, fix before "done".
