---
name: Notifications
type: playbook
version: 0.7.0
---

# Notifications

## Purpose

System/browser notifications for user events.

## Scenario specifics

- Permission flow (engaging, contextual request); fallback to in-app.
- Payload: title/body/icon; click → deep link; action buttons if supported.
- Token registration and deactivation; per-type opt-in/opt-out.
- Service worker (web push) lifecycle and update handling.

## Common pitfalls

- Requesting permission on first visit; leaks of sensitive content in body.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
