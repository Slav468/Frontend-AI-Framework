---
name: Error Monitoring
type: playbook
version: 0.7.0
---

# Error Monitoring

## Purpose

Error capture, grouping and surfacing for the product team.

## Scenario specifics

- Boundary: window error/`unhandledrejection` + framework error boundaries + API failures.
- Payload: stack, context (route, user id if allowed), version, timestamps; PII filtering.
- Grouping by fingerprint; severity mapping; alert routing.
- User-visible fallback while errors are captured; avoid infinite loops (don't report from reporters).

## Common pitfalls

- Sending full user state/session tokens to the collector; feedback loop on report failures.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
