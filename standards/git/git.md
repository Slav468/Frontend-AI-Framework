# Git Standard

Verifiable git and pull-request conventions. Keeps history readable and reviews
scoped.

## Requirements

1. **Conventional commit messages.** `type(scope): subject` — types: `feat`,
   `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `revert`, `build`, `ci`.
   Subject ≤ 72 chars, imperative mood ("add", "fix", not "added/fixed").
   Breaking changes get `!` or a `BREAKING CHANGE:` body trailer.
2. **One logical change per commit.** A commit is the smallest unit that leaves
   the project building and tests passing. No mixed refactor+feature in one commit.
3. **Branch model.** Short-lived branches from `main` (`feat/xyz`, `fix/xyz`,
   `chore/xyz`); rebase/squash before merge to keep history linear.
4. **PR discipline.** PR title follows conventional commits too; description
   states what/why/verification. Keep the PR small (< ~400 changed lines unless
   the task is inherently large — then split).
5. **No secrets or generated artifacts** in history. If one lands, treat it as a
   credential leak: rotate, then rewrite history (not just delete the file).
6. **Review gate.** `checklists/before-commit.md` before every commit and
   `checklists/before-pr.md` before opening the PR.

## Verification

- `git log --oneline` shows conventional messages (`feat:`, `fix:`, …).
- CI runs `commitlint` (or equivalent) on push.
- No dependency/lockfile-only noise in feature commits; `package.json` and
  `lockfile` change together.

See `policies/git/*`, `rules/general/git.md`, `workflows/release/pull-request.md`.
