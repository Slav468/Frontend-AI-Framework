---
name: Localization
type: playbook
version: 0.7.0
---

# Localization

## Purpose

i18n/l10n across routes, dates, numbers and plurals.

## Scenario specifics

- Key management: single source (catalog files), fallback locale, no hardcoded strings.
- Locale-aware formatting: `Intl` for dates/numbers; plural rules per locale.
- Routing: locale prefix, redirects, `hreflang`, translated meta.
- RTL support if needed; right-to-left layout, not just text.

## Common pitfalls

- Concatenating translated strings; forgetting ICU plurals; missing `lang`/`dir`.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
