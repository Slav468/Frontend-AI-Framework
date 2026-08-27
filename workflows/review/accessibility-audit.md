# Workflow: Accessibility Audit

Run when reviewing an app or feature specifically for accessibility compliance.

## Steps

- Run automated checks (axe or similar) for a first pass.
- Manually tab through every flow with keyboard only.
- Check contrast, semantic structure, labels, and ARIA usage per `rules/ui/accessibility.md`.
- Document findings by severity (blocking vs. minor) with concrete fixes.
