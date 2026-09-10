---
name: Initialize Project Context
type: workflow
category: analysis
---

# Initialize Project Context (greenfield)

## Purpose

Establish an accurate, non-invented `context/` for a new project through a short,
focused interview.

## When to use

A new project / empty repo where the stack and product are not yet established.

## Workflow

1. **Detect** — confirm it is greenfield (no `package.json`, empty tree).
2. **Ask** — one batch of <6 high-impact questions (purpose, stack, styling, state,
   forms/validation, constraints). Stop when essentials are clear.
3. **Record** — write answers into `context/stack.md`, `context/project-context.md`,
   and related templates; mark each as "provided by user".
4. **Leave gaps** — fields not answered stay "needs human"; do not guess.

## Guards

- Do not invent stack/versions.
- Do not convert the interview into an unlimited questionnaire (max ~6, stop early).
- Confirm ambiguous answers rather than assuming.

## Completion criteria

- Essential context recorded or explicitly deferred; nothing fabricated.
