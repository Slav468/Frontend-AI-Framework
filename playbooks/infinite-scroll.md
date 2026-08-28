---
name: Infinite Scroll
type: playbook
version: 0.7.0
---

# Infinite Scroll

## Purpose

Continuous scroll loading for long feeds and lists.

## Scenario specifics

- Trigger: `IntersectionObserver` sentinel; one in-flight page guard.
- State: items[], nextCursor, loadingMore, hasMore, initial loading, empty, error+retry.
- Append with stable keys; dedupe on overlap; scroll restoration on back.
- Accessibility: announce newly loaded items; back off on repeated errors.

## Common pitfalls

- Repeated triggers from multiple observers; duplicate items when data changes mid-stream.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
