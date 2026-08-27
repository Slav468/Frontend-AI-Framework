---
name: Skill: Debug a Hydration Mismatch (Next.js/SSR)
description: Skill reference for: **Skill: Debug a Hydration Mismatch (Next.js/SSR)**.
---

# Skill: Debug a Hydration Mismatch (Next.js/SSR)

Skill reference for: **Skill: Debug a Hydration Mismatch (Next.js/SSR)**.

## When to Use

- Server-rendered HTML doesn't match what the client renders, causing a hydration error.

## Steps

- Check for non-deterministic rendering: `Date.now()`, `Math.random()`, or `typeof window` checks that differ between server and client.
- Check for browser-only APIs used during initial render instead of inside `useEffect`.
- Check for invalid HTML nesting (e.g. `<div>` inside `<p>`) which browsers silently 'fix', causing a mismatch.
- If content genuinely must differ between server and client (e.g. locale-dependent), render a placeholder on the server and swap after mount, clearly intentionally.

## Checklist Before Finishing

- No hydration warnings in the console after the fix.
