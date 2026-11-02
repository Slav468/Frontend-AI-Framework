# /debug

Reproduce, isolate root cause (systematically), apply the smallest durable fix, add
regression coverage when appropriate.

## Behavior

1. Load **debug context**: `skills/debugging/*` (one relevant: `bug-investigation`,
   `root-cause-analysis`, `debug-react`, `debug-*`).
2. **Systematic root-cause (4 phases)**:
    - **Reproduce** — reliably trigger the failure; note exact conditions.
    - **Isolate** — trace symptom → cause (rollback-halving / search the change set);
      confirm the cause with a focused check before editing.
    - **Fix** — apply the smallest durable fix that addresses the cause, not the
      symptom; do not reformat or refactor unrelated code.
    - **Verify** — confirm the fix resolves the reproduction; add regression
      coverage when appropriate and aligned with policy.
3. Do not patch guesses; prove the cause before editing.

## Resources

- Skills: `debugging/bug-investigation.md`, `debugging/root-cause-analysis.md`, `debugging/*`
- Policies: `behavior/verification-before-completion`, `behavior/test-driven`
- Rules: `rules/frontend/error-handling.md`

## Done-when

- Root cause proven, durable fix applied, regression covered (if appropriate),
  verified.
