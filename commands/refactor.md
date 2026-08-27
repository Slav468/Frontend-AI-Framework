# /refactor

Analyze first, preserve behavior, apply the refactoring workflow, verify the result.

## Behavior

1. Load **refactor context**: `skills/architecture/refactoring.md` or
   `workflows/maintenance/refactoring.md`.
2. Analyze the current structure and behavior; define the target without changing
   semantics.
3. Refactor in small, reviewable steps; preserve and rely on tests where present.
4. Do not mix feature work with refactor; keep the diff focused.
5. Verify behavior unchanged (types/lint/tests/behavioral checks) + report.

## Resources

- `workflows/maintenance/refactoring.md`, `skills/architecture/refactoring.md`
- Rules: `rules/architecture/refactoring.md`
- Policies: `policies/architecture/change-policy.md`

## Done-when

- Behavior preserved, refactor coherent + scoped, verified, summary written.
