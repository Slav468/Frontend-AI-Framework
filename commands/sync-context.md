# /sync-context

Sync the project context for an **existing / built** project by extracting facts
from code and configs, then writing them into `context/`.

## Behavior

1. Detect existing project: `package.json` present.
2. Extract facts from the actual sources of truth (do not guess):
    - **stack** → read `package.json` (deps/versions), `tsconfig`, `next.config`/
      `vite.config`, `.nvmrc` (runtime);
    - **folder-structure** → walk the tree, map major dirs to responsibilities;
    - **api** → read `services/`, `api/types.ts`, `.env.example` (identifiers only,
      never secrets/values);
    - **conventions** → read eslint/prettier configs, a few representative files;
    - **dependencies** → `package.json` key deps + purpose;
    - **architecture** → partial (feature modules, shared code) — mark the rest as
      "needs human".
3. Write findings into `context/*.md`, tagging each fact with `confirmed from: <path>`.
4. For product semantics (purpose, non-goals, rationale) — leave "needs human".

## Activated by

- `/sync-context`
- Use when starting work on an existing repo.

## Resources

- Context templates: `context/*.md`
- Rules: `policies/context/context-truthfulness.md`

## Done-when

- Technical facts extracted from code + tagged with source; product facts deferred.
