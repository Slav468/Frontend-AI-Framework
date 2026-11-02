---
name: Sync Project Context
type: workflow
category: analysis
---

# Sync Project Context (existing project)

## Purpose

Populate `context/` from code and configs so the agent works from real, sourced
facts instead of assumptions.

## When to use

Starting work on an existing repository (has `package.json`).

## Workflow

1. **Detect** — confirm the repo is built (deps installed / configs present).
2. **Extract** — programmatically read sources of truth:
    - package.json / tsconfig / bundler config → `stack.md`;
    - directory tree → `folder-structure.md`;
    - services + api types + env template(identifiers) → `api.md`;
    - lint/format configs + representative files → `conventions.md`;
    - `package.json` deps → `dependencies.md`.
3. **Write** — update `context/*.md`; tag every fact `confirmed from: <path>`.
4. **Defer** — purpose/non-goals/architectural rationale → "needs human".

## Guards

- Extract only; never invent versions/features not in the code.
- Never read secret values (only names/keys); respect `.env`/gitignore.
- Re-verify on large changes (run again after significant refactors).

## Completion criteria

- Technical context populated from code + sourced; product facts deferred.
