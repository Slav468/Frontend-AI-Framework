---
name: Dashboard
type: playbook
version: 0.7.0
---

# Dashboard

## Purpose

Aggregated data view: widgets, metrics and navigation to detail.

## Scenario specifics

- Data per widget: endpoint/query, refresh cadence (live vs on demand), summary vs drill-down.
- Layout: responsive grid that degrades gracefully to a single column.
- Loading skeleton per widget (parallel fetch, independent failures).
- Empty/error states per widget must not break the rest of the page.
- Time ranges and filters shared across widgets (one source of state).

## Common pitfalls

- One failing widget blocking the whole dashboard; refetch storms from many widgets.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
