---
name: Feature Flags
type: playbook
version: 0.7.0
---

# Feature Flags

## Purpose

Ship features behind toggles with safe rollout.

## Scenario specifics

- Flag model: key, env, targeting (user/rollout %), default off/on policy.
- Client access pattern: typed flag client; server-side evaluation for auth/perf-sensitive flags.
- Cleanup: remove dead branches after the flag ships; flag-name registry.
- Atomic config vs live updates (refresh without reload if supported).

## Common pitfalls

- Flag sprawl (no cleanup); evaluation done in render with non-memoized context.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
