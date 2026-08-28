---
name: Create Server Component
description: Perform a focused Next.js task while preserving the project's rendering, routing and data-fetching architecture.
tags:
  - nextjs
---

# Create Server Component

## Purpose

Deliver the outcome for **Create Server Component** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- Pages, layouts, route handlers or components in a Next.js (App/Pages Router) project.
- Rendering, data-fetching or caching decisions are being made for a route.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the next.js checkpoints below inside each step.

## Checkpoints (next.js)

- Server/Client boundary is deliberate; `'use client'` only where interactivity/browser APIs require it.
- Data fetching matches the route model (SSR/SSG/ISR/streaming); caching used correctly.
- SEO metadata, loading/error boundaries and revalidation handled.

## Done-when

- Rendering/caching correct for the route; project build passes.
