# Git Rules

Commit hygiene and branching conventions.

## Commits

- Use Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`, `style:`, `perf:`.
- One logical change per commit; don't mix refactors with feature changes.
- Write the commit subject in imperative mood: 'add validation', not 'added validation'.

## Branching

- Branch names: `feature/<slug>`, `fix/<slug>`, `chore/<slug>`.
- Keep branches short-lived and rebase/merge from main regularly to avoid large conflicts.

## Safety

- Never force-push to shared/main branches.
- Never commit secrets, API keys, or `.env` files — verify `.gitignore` covers them.
- Confirm with the developer before amending or rewriting already-pushed history.
