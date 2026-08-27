---
name: Skill: Build a Client Component
description: Skill reference for: **Skill: Build a Client Component**.
---

# Skill: Build a Client Component

Skill reference for: **Skill: Build a Client Component**.

## When to Use

- Interactivity, state, effects, or browser-only APIs (localStorage, window, event listeners) are needed.

## Steps

- Add `'use client'` at the top of the file — keep this file as small/leaf as possible.
- Use React 19 APIs where they fit: `useActionState` for form submissions, `useOptimistic` for optimistic UI, `useFormStatus` inside form children.
- Don't mark a whole page/layout as a client component just because one small part needs interactivity — extract that part instead.
- Import server-only utilities (DB clients, secrets) is not allowed here — pass data in as props from a server component instead.

## Checklist Before Finishing

- `'use client'` boundary is as low in the tree as possible.
- No server-only imports (DB/secrets) leaked into this file.
