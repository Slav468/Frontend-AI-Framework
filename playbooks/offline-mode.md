---
name: Offline Mode
type: playbook
version: 0.7.0
---

# Offline Mode

## Purpose

Graceful behavior without network for a web app.

## Scenario specifics

- Strategy per resource: cache-first (assets, read views) vs network-first (fresh data) vs none.
- Service worker: precache shell, runtime caching rules, update flow.
- Queueing mutations offline with clear sync status; conflict policy on reconnect.
- Detect online/offline and surface state; stale-while-revalidate for read views.

## Common pitfalls

- SW caching a poisoned response; optimistic writes silently lost on reconnect.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
