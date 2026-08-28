---
name: Charts
type: playbook
version: 0.7.0
---

# Charts

## Purpose

Data visualization embedded in the UI.

## Scenario specifics

- Chart library choice (or SVG/CSS for simple cases) consistent with the project.
- Data model: typed series; empty/partial data handled without broken axes.
- Responsive resize; accessibility (aria-label summary, table alternative).
- Performance: aggregate server-side; avoid re-render on unrelated state.

## Common pitfalls

- Animating on every data change; charts built from full unaggregated datasets.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
