---
name: Folder Structure Review
description: Perform a focused architecture task while preserving clear boundaries, dependency direction and maintainability.
tags:
  - architecture
---

# Folder Structure Review

## Purpose

Deliver the outcome for **Folder Structure Review** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- A module/feature is extracted, split, moved or has unclear ownership.
- Coupling, boundaries or folder structure need a reviewed adjustment.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process (Inspect → Conventions → Reuse → Design → Implement → States → Validate → Review). Apply the architecture checkpoints below inside each step.

## Checkpoints (architecture)

- Single responsibility per file/module; dependencies point inward, not up.
- Coupling is actually reduced, not reshuffled; boundaries are explicit.
- Shared code lives in a shared location; no cross-feature imports.
- Migration kept minimal and reversible; dead code removed in-scope.

## Done-when

- Boundaries clear, references updated, no new circular/cross-layer imports.
