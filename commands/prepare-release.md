# /prepare-release

Run release preparation, verification and production-readiness checks.

## Behavior

1. Load **release workflow**: `workflows/release/release-preparation.md`.
2. Apply policies: `policies/production/*`, `policies/version-policy` (if present).
3. Verify: types, lint, build, tests pass; critical user flows reviewed; docs
   bumped (CHANGELOG/versions); risks listed.
4. Do not ship if `release-gate` fails (type/lint/test/build).
5. Report a release summary + remaining risks.

## Resources

- `workflows/release/release-preparation.md`, `release-retrospective.md`
- Policies: `policies/production/release-gate.md`, `production-policy.md`
- Checklists: `checklists/before-release.md` (if present)

## Done-when

- Release gate passes, docs/versions updated, summary + risks provided.
