---
name: Create Layout
description: Build a Next.js App Router layout — minimal by default, correct nesting/streaming, root-level globals only — following templates/nextjs/layout.md.
tags:
    - nextjs
tier: extended
---

# Create Layout

A layout persists across child navigations — design it for what must NOT
re-render, and keep everything else out.

## When To Use

- A route segment needs shared chrome (sidebar, header, providers).
- The root layout is created or a nested segment needs its own shell.

## Method

1. **Start from `templates/nextjs/layout.md`.** Root layout owns only global
   concerns: `<html>/<body>`, global providers, fonts. Route-specific UI goes
   to nested layouts, not into root (root re-renders = everything re-renders
   its cost).
2. **Layouts don't re-render on navigation within their segment** — exploit
   it: nav state, sidebars, providers live here. But never fetch rapidly
   changing data in a layout and expect freshness (it's cached/stale).
3. **Nesting is real**: a `app/dashboard/layout.tsx` wraps every
   `app/dashboard/**` child, including nested layouts. Verify the intended
   nesting by rendering — surprise double headers are the classic mistake.
4. **Provider placement**: client providers wrap `{children}` in a minimal
   client component; the layout itself stays server unless it needs client
   hooks. Don't make the whole layout `"use client"` for one provider.
5. **Error/loading siblings**: pair layouts with `error.tsx`/`loading.tsx`
   at the segment where failure is recoverable (`snippets/nextjs/*`).
6. **Metadata defaults in the layout, specifics in pages**: layout exports
   shared `metadata`/`viewport` defaults; each page overrides title and
   description — a layout-level static title makes every page identical.

## Checkpoints

- Root layout global-only; segment chrome in nested layouts.
- Layout stays a server component unless genuinely needed client-side.
- Nesting verified in the browser; loading/error siblings exist where needed.
- Page metadata overrides layout defaults per route.

## Done-when

- Navigation between children preserves layout state (scroll, no flicker),
  and the layout contains nothing that should have been per-page.
