---
name: Notifications Center
type: playbook
version: 0.7.0
---

# Notifications Center

## Purpose

In-app notification list with unread state and actions.

## Scenario specifics

- Item model: type, actor, target, read flag, timestamps, actions (mark read, open, dismiss).
- Unread badge count; refresh policy (poll vs websocket); dedupe.
- Per-type rendering; empty and error states; pagination/infinite list.
- Action routing (click → navigate); a11y announcements for new notifications.

## Common pitfalls

- Polling the whole list for a badge; unread state not server-persisted.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
