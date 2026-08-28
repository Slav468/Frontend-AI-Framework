---
name: Discriminated Unions
description: Perform a focused TypeScript task with strict type safety and explicit runtime boundaries.
tags:
  - typescript
---

# Discriminated Unions

## Purpose

Deliver the outcome for **Discriminated Unions** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- Typed code work where type safety and runtime boundaries matter.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the typescript checkpoints below inside each step.

## Checkpoints (typescript)

- Explicit typed boundaries (DTOs/contracts); narrow at edges; avoid `any`.
- Discriminated unions/nullable handling for states; generics only where they earn use.

## Done-when

- Strict type-check passes; no unsound casts introduced.
