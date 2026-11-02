---
name: Accessibility Review
description: Audit UI for WCAG-grade accessibility — semantics, keyboard, focus management, contrast, ARIA correctness, motion — with severity-rated findings and fixes.
tags:
    - quality
    - accessibility
tier: core
---

# Accessibility Review

Find real barriers a keyboard or screen-reader user would hit — not checklist
theater. Every finding describes the user impact.

## When To Use

- Reviewing new/changed UI; auditing a flow (modal, form, nav) for a11y.

## Checklist (in user-impact order)

- **Keyboard path**: tab through the whole flow — is everything reachable and
  operable? Traps without escape (custom modals missing `Esc`), invisible
  focus (`outline: none` with no replacement), wrong tab order vs visual order.
- **Semantics**: interactive things are native elements (`button`/`a href`/
  `input`) — not `div` + click. Landmarks (`nav`, `main`, `header`) present
  once; headings form a sensible outline (no skipped levels for styling).
- **Focus management**: on dialog open focus moves into it and returns on
  close; on route change focus is announced; on error focus moves to the
  first invalid field (see `react/create-form`).
- **Labels & announcements**: every input has a programmatic label; icon-only
  buttons have `aria-label`; async results/errors use `role="status"` /
  `role="alert"`; dynamic toasts are announced, not just shown.
- **ARIA correctness**: `aria-expanded`/`aria-controls` on disclosure
  widgets; no ARIA that contradicts native semantics; ARIA is a patch, not a
  foundation — fix the markup first.
- **Contrast & media**: text ≥ 4.5:1 (3:1 large text/UI borders); content
  readable at 200% zoom; no info by color alone; motion gated by
  `prefers-reduced-motion`.
- **Tools**: run axe (see `snippets/testing/axe-playwright.ts`) for the
  mechanical layer, then verify manually — axe cannot catch traps, focus
  loss, or meaningless announcements.

## Report format

- `file:line`/screen — severity (critical/major/minor) — who is blocked and
  how — concrete fix (usually: correct element or attribute).

## Checkpoints

- Full keyboard pass done; focus management verified on open/close/error.
- Semantics + labels correct; announcements present for async changes.
- Tools run AND manual verification — one is not a substitute for the other.

## Done-when

- Findings severity-rated with user impact + fix; the flow is operable
  keyboard-only end-to-end.
