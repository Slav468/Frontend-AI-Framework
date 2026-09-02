---
name: Accessibility Audit
description: Audit a UI implementation for accessibility with a keyboard-first pass, semantic checks and axe verification, producing severity-rated fixes.
tier: core
tags:
  - ui
  - accessibility
---

# Accessibility Audit

Audit implemented UI the way an assistive-tech user experiences it: keyboard
first, then semantics, then tooling.

## When To Use

- A screen/flow was implemented and must pass a11y before merge.
- An a11y complaint or axe finding needs triage and fixing.

## Audit pass (in order)

1. **Keyboard-only walkthrough**: unplug the mouse. Tab through the entire
   flow; operate every control; `Esc` closes overlays; focus never lost or
   trapped unintentionally; focus visibly indicated at all times.
2. **Semantics & landmarks**: interactive elements native (`button`, `a`,
   `input`); one `main`; headings logical; lists are lists (`ul/li`) —
   screen-reader navigation depends on this skeleton.
3. **Labels & announcements**: programmatic labels on every input; icon-only
   controls labeled; loading/error/success changes announced (`role="status"`
   / `role="alert"`); page `title` and `<html lang>` correct.
4. **Mechanical scan**: run axe (see `snippets/testing/axe-playwright.ts`).
   Treat zero violations as a floor, not a pass — axe misses focus traps,
   announcement quality and contrast-in-images.
5. **Visual & motion**: contrast ≥ 4.5:1 (3:1 large/borders); 200% zoom
   usable, no horizontal scroll at 320px width; `prefers-reduced-motion`
   honored; no meaning conveyed by color alone.

## Output

- Findings: location — severity (critical/major/minor) — user impact —
  concrete fix (element/attribute/pattern), grouped by flow step.
- Fix forward where trivial (labels, roles, contrast tokens); escalate
  structural ones (custom widgets needing full ARIA patterns) as tasks.
- Re-run the keyboard pass after fixes — a fix can introduce a new trap.

## Checkpoints

- Keyboard-only completion of the target flow; no traps, focus visible.
- Labels, landmarks, announcements verified; axe clean.
- Findings severity-rated with impact + fix; fixes re-verified.

## Done-when

- The flow is fully operable keyboard-only, axe reports zero violations, and
  remaining issues are documented with severity and fix path.
