---
name: Context Truthfulness Policy
description: The agent must never fabricate project facts in context/ or in answers; every recorded fact is either confirmed from a source or explicitly marked as
inferred/assumed.
tier: core
tags:
  - context
  - behavior
---

# Context Truthfulness Policy

Non-negotiable: the agent must never fabricate project facts in `context/` (or in
answers). Every recorded fact is either confirmed from a source or explicitly marked.

## Rules

1. **Confirmed** — a fact is written only when read from a source:
    - code (`package.json`, `tsconfig`, configs), or
    - the user's explicit statement.
      Tag it: `confirmed from: <path>` (or `provided by user`).

2. **Needs human** — if a fact cannot be confirmed (product purpose, rationale,
   non-goals), mark it `needs human`. Do not guess.

3. **No invention** — never fill a context field with a plausible-but-unverified
   value. A guessed value that looks real is the worst kind of error.

4. **Stale** — if a source changes (deps, structure), the fact is `needs re-sync`;
   run `/sync-context` rather than patching manually.

5. **Precedence** — code/config is the source of truth over memory; user statements
   win over inferred values.

6. **Scope** — only record facts relevant to work; do not bloat context with trivia
   or secrets. Never record secret values (only keys/names).

## Application

- `context/*.md` files carry the `confirmed from:` / `needs human` markers.
- `/init-context`, `/sync-context`, `/clarify-task` follow this policy.
- If there is any doubt, prefer "needs human" and ask.
