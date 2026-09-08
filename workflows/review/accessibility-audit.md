---
name: Accessibility Audit
type: workflow
category: review
---

# Accessibility Audit

## When to use

- Reviewing an app or feature specifically for accessibility compliance —
  before a release, after a UI overhaul, or on a compliance request.

## Category specifics

- Audit in the method order of `skills/ui/accessibility-audit.md`:
  keyboard pass first (everything reachable and operable), then semantics,
  then labels, then a visual/contrast scan. Automated tools (axe or similar)
  are the first pass, not the verdict — they catch roughly a third of issues.
- Every finding names a WCAG criterion (or is explicitly marked "best
  practice") and a concrete fix — semantic-first (`rules/ui/accessibility.md`):
  a native element beats ARIA, ARIA beats a patched `div`.
- Test the real interaction paths: forms end-to-end, dialogs with focus trap
  and Escape, menus with arrow keys. State changes need announcements
  (live region / `role="status"`/`role="alert"`).
- Do not report false positives as violations: a wrapping `<label>` around an
  input is valid; separate cosmetic concerns from blocking ones.
- Split findings by severity: blocking (unusable for AT users) vs minor.

## Done-when

- Keyboard, semantics, labels and contrast are all audited, every finding
  cites a criterion and a fix, severities are separated, and fixes are
  re-verified — not just written down.

---
