---
name: Skill: Build/Work with a Server Component
description: Skill reference for: **Skill: Build/Work with a Server Component**.
---

# Skill: Build/Work with a Server Component

Skill reference for: **Skill: Build/Work with a Server Component**.

## When to Use

- Default choice for any component that doesn't need interactivity or browser-only APIs.

## Steps

- Write it as a plain async function component; fetch data directly with `await`.
- Never use hooks (`useState`, `useEffect`) or browser APIs here — those require a Client Component.
- Pass only serializable data as props down to any client components it renders.
- Keep secrets/DB calls here — this code never ships to the browser.

## Checklist Before Finishing

- No `'use client'` directive present, no hooks used.
- Only serializable props passed to client children.
