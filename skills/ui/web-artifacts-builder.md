---
name: Web Artifacts Builder
description: Build elaborate multi-file frontend artifacts (React + Tailwind + shadcn/ui) and bundle them into a single self-contained HTML file. Use for complex artifacts with state, routing, or many components — not simple single-file demos.
tier: extended
tags:
  - ui
  - react
  - nextjs
category: ui
---

# Web Artifacts Builder

## When To Use

- The deliverable is a standalone demo/prototype with state, routing or many
  components — not a simple single-file demo (build that directly).
- The artifact must open as one self-contained HTML file with no server and
  no external assets.

## Structure & Props

### Stack default

React (latest stable) + TypeScript, Vite for dev, Tailwind CSS + shadcn/ui
for styling, Parcel (+ html-inline) for the single-file bundle.

### Workflow

1. Initialize (or verify) the project scaffold: React + TS + Tailwind +
   shadcn/ui.
2. Build the artifact as real files — components, hooks and data split into
   modules, not one mega-file.
3. Bundle into a single HTML with Parcel so JS/CSS/deps are inlined.
4. Hand the bundle to the user for viewing; add a Playwright smoke render
   only when the artifact needs visual proof.

### Build lifecycle states

Treat the pipeline as a small state machine — `idle → building → complete`
with `error` as a first-class state that keeps partial progress and a
message. Progress reporting follows the actual stages (scaffold → develop →
bundle), and a failure leaves the state inspectable instead of resetting
silently.

## Checkpoints

- Components/hooks/data are split into modules, not a single file
- The bundle opens standalone: no network fetches, no broken asset paths
- Tailwind and shadcn/ui versions pinned in the scaffold
- Bundle rebuild is deterministic from the same source

## Done-when

- The single HTML artifact opens and works offline
- State, routing and interactions work as specified
- Build pipeline runs end-to-end without manual steps

## See also

- `skills/ui/frontend-design.md` — design direction for the artifact
- `skills/ui/theme-factory.md` — applying a consistent theme
- `skills/testing/webapp-testing.md` — smoke-testing the artifact
