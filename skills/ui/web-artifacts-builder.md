---
name: Web Artifacts Builder
description: Build elaborate multi-file frontend artifacts (React + Tailwind + shadcn/ui) and bundle them into a single self-contained HTML file. Use for complex
  artifacts with state, routing, or many components — not simple single-file demos.
tags:
  - ui
  - react
  - nextjs
---

# Web Artifacts Builder

Assemble a rich UI artifact from multiple files on a modern stack and produce
one self-contained `bundle.html` that can be viewed/shared as a single
artifact.

## When To Use

- The deliverable is a standalone demo/prototype with state, routing or many
  components — too complex for one hand-written HTML file.
- A shareable single-file artifact is requested (review, stakeholder demo,
  embedding).

## Stack default

- React (latest stable) / TypeScript + Vite (dev) + Tailwind CSS + shadcn/ui + Parcel (bundle).

## Workflow

1. Initialize a project (or verify one exists): React + TS + Tailwind + shadcn/ui.
2. Develop the artifact by editing the generated files (split into components,
   hooks, data).
3. Bundle everything into a single HTML with Parcel (+ html-inline) so JS/CSS/deps
   are inlined.
4. Present the bundle file to the user for viewing.
5. Optional: test/visualize (Playwright/Puppeteer) only if needed — avoid upfront
   latency.

## shadcn/ui setup

- Install required components (`button`, `dialog`, `form`, `table`, …) via the
  shadcn CLI / manual copy.
- Tie forms to React Hook Form + Zod (see `react/create-form`).
- Customize theme via Tailwind tokens (see `tailwind-theme-builder`).

## Anti-slop guard

- Apply `frontend-design` first: distinct palette/type/signature; avoid purple
  gradients, centered-only layouts, uniform corners, Inter-only.

## Checkpoints

- Components/hooks/data split into real files during development; the bundle
  is a build output, not the source of truth.
- Bundle opens standalone with no runtime CDN (or CDN use explicitly
  accepted); theme via Tailwind tokens, not copied inline colors.
- No libraries added beyond the artifact stack without stated need.

## Done-when

- The single `bundle.html` renders the full artifact when opened directly
  (no server, no network beyond expected assets), the visual direction passes
  the anti-slop checks, and the source project still builds from a clean
  install.

## Guardrails

- Keep the artifact self-contained at the end (no external CDN at runtime unless
  expected).
- Match the project's real stack when inside a repo; only spin the artifact stack
  for standalone artifacts.
- Follow dependency policy: don't add libs beyond the stack without need.
