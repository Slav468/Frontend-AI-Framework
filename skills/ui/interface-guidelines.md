---
name: Interface Guidelines
description: Hard MUST/SHOULD/NEVER checklist for interface quality — keyboard, targets, forms, state in URL, feedback, animation, a11y, performance and hydration — the
pre-merge gate distilled from the best industry guidelines (vercel-labs/web-interface-guidelines, WAI-ARIA APG).
tags:
  - ui
  - accessibility
tier: extended
---

# Interface Guidelines

The non-negotiable bar for any UI diff. Distilled from the highest-signal
industry checklists (Vercel's Web Interface Guidelines, WAI-ARIA APG).
Use as a review gate: every MUST violated is a blocker finding.

## When To Use

- Reviewing or merging any UI/UI-adjacent diff — components, pages, forms.
- Pre-merge quality gate, PR review, or before declaring UI work done.
- A UI bug report needs a checklist to find the violated guarantee.

## Interactions

- Full keyboard support per WAI-ARIA APG patterns; focus is managed (trap,
  move, return) for dialogs and overlays.
- Visible, unobscured focus rings (`:focus-visible`, group with
  `:focus-within`); sticky/fixed elements never cover the focused element.
- NEVER `outline: none` without a visible focus replacement.
- Hit targets ≥24px (mobile ≥44px); if the visual is smaller, expand the hit
  area, not the artwork.
- Mobile `<input>` font-size ≥16px (prevents iOS zoom); NEVER disable browser
  zoom (`user-scalable=no`, `maximum-scale=1`).
- `touch-action: manipulation` on tappable controls; if it looks clickable,
  it must be clickable.

## Forms

- Hydration-safe inputs (no lost focus/value); inputs with `value` need
  `onChange` — or use `defaultValue`.
- NEVER block paste in `<input>`/`<textarea>`; compatible with password
  managers and 2FA codes.
- Keep submit enabled until the request starts, then disable with a spinner
  that keeps the original label; Enter submits a focused input.
- Validate after submit, not during typing; errors render inline next to
  fields and the first error gets focus on submit.
- `autocomplete` + meaningful `name`, correct `type` and `inputmode`; trim
  submitted values (trailing spaces break emails).
- Warn on unsaved changes before navigation.

## State, navigation & feedback

- URL reflects state: filters, tabs, pagination and expanded panels are
  deep-linkable; Back/Forward restores scroll position.
- Navigation uses `<a>`/`<Link>` (Cmd/Ctrl/middle-click must work); NEVER
  `<div onClick>` navigation.
- Optimistic UI with reconciliation; on failure roll back or offer Undo.
- Destructive actions require confirmation or an Undo window.
- Toasts and inline validation use polite `aria-live`; status is never
  color-only (icon/text redundancy).

## Animation & layout

- Honor `prefers-reduced-motion` with a reduced variant.
- Animate compositor-friendly properties only (`transform`, `opacity`);
  NEVER animate layout properties; NEVER `transition: all` — list properties
  explicitly.
- Autoplay motion >5s alongside content needs pause/stop/hide controls.
- Deliberate alignment to grid/baseline/edges; nested radii: child ≤ parent;
  layered shadows (ambient + direct); contrast increases on
  `:hover`/`:active`/`:focus`.

## Content & accessibility

- One `<h1>`; hierarchical headings; "Skip to content" link;
  `scroll-margin-top` on headings.
- Icon-only buttons have descriptive `aria-label`; decorative elements are
  `aria-hidden`; prefer native semantics (`button`, `a`, `label`, `table`)
  before ARIA.
- `font-variant-numeric: tabular-nums` for number comparisons; locale-aware
  dates/numbers via `Intl.*`; use the `…` character, not `...`.
- Text containers handle long content (`truncate`, `line-clamp-*`,
  `break-words`); flex children need `min-w-0` to allow truncation.
- Empty, sparse, dense and error states are designed — no dead ends.

## Performance & hydration

- Preload above-fold images; lazy-load the rest; explicit dimensions
  (CLS = 0 by construction); virtualize lists >50 items.
- Guard date/time/random rendering against hydration mismatch (client-only
  deliberate, or deterministic values).
- Dark themes set `color-scheme: dark` on `<html>`; native `<select>` gets
  explicit `background-color` and `color`.

## Checkpoints

- Every MUST above walked against the diff; violations are blocker findings
  with `file:line`.
- Keyboard-only pass and a mobile-width pass performed, not assumed.

## Done-when

- Zero MUST violations remain (or each is a documented, owned exception),
  verified in the browser — desktop keyboard pass and mobile viewport pass.
