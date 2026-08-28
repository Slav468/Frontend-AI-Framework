---
name: Activity Feed
type: playbook
version: 0.7.0
---

# Activity Feed

## Purpose

Chronological activity stream for a user or entity.

## Scenario specifics

- Item model: actor, verb, target, timestamp, grouping keys (dedupe bursts).
- Feed types: global, user-scoped, entity-scoped; pagination + real-time increments.
- Read/unread state and notification coupling if any.
- Empty/loading/error states; retry with back-off for real-time connection loss.

## Common pitfalls

- Duplicating items between polling and websocket pushes.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
