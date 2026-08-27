# /a11y-audit

Run an accessibility review and report actionable findings by severity.

## Behavior

1. Load **a11y content**: `standards/accessibility/*`, `rules/ui/accessibility.md`.
2. Review semantics, labels, keyboard nav, focus, contrast, `role="alert"`-style
   live regions, `aria-*`, prefers-reduced-motion.
3. Report per severity (blocker/major/minor) with concrete fixes; accept/reject.
4. Do not change code unless asked; list the checks run.

## Resources

- `standards/accessibility/*`, `rules/ui/accessibility.md`
- Skills: `quality/accessibility-review` (if present)
- Persona: `accessibility-expert.md`

## Done-when

- Findings reported by severity, checks enumerated, no unrelated diffs.
