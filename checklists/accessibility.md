# Checklist: Accessibility

a11y checklist for any UI change (details: `standards/accessibility/accessibility.md`,
`skills/quality/accessibility-review`).

## Structure & semantics

- [ ] Semantic HTML first (`button`, `nav`, `ul`, `label`) — no `div` with
      role patches; landmarks and one logical heading hierarchy (no skips).
- [ ] Images: meaningful `alt`; decorative ones `alt=""`/`aria-hidden`.
- [ ] Form fields have persistent visible labels linked via `for`/`id`.

## Keyboard & focus

- [ ] Every interactive element operable keyboard-only (tab order logical,
      custom widgets implement the ARIA keyboard map).
- [ ] Visible `focus-visible` indicator on every interactive element; no
      `outline: none` without a replacement.
- [ ] Focus moved into/released from overlays (modal trap, restore to
      trigger); no keyboard traps.

## Perception

- [ ] Color contrast meets WCAG AA (text AND meaningful UI boundaries).
- [ ] No information conveyed by color alone (errors have text/icons).
- [ ] Status changes announced: `role="alert"`/live regions where content
      loads or updates out of band.
- [ ] Works at 200% zoom and respects user font-size settings (rem-based).

## Verification

- [ ] Automated pass clean (axe) AND a manual keyboard-only walk done —
      automated tools catch roughly a third of issues.
