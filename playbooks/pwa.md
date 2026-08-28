---
name: Pwa
type: playbook
version: 0.7.0
---

# Pwa

## Purpose

Installable, reliable, fast web app (the full PWA checklist).

## Scenario specifics

- Manifest: name, icons, start_url, display, theme/background colors.
- Service worker + caching strategy per `offline-mode`; update lifecycle.
- HTTPS, viewport, safe-area handling; app-shell loading.
- Lighthouse PWA-oriented audits; iOS-specific icon/splash quirks.

## Common pitfalls

- Reusing the offline strategy unchecked for authenticated/private routes.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
