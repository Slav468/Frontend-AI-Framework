---
name: Search
type: playbook
version: 0.7.0
---

# Search

## Purpose

Search UI with debounce, race handling and explicit result states.

## Scenario specifics

- Input: debounce (~300 ms), min chars, clear action; query in URL where shareable.
- Race handling: only the latest request renders (abort or sequence token).
- Result states: idle, searching, no-results, error, results — all announced.
- Result list: keyboard navigation, `aria-selected`, Enter opens; highlight matches if useful.
- Advanced: facets/filters server-side; recent searches.

## Common pitfalls

- Out-of-order responses rendering stale results; a request per keystroke.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
