---
name: Settings
type: playbook
version: 0.7.0
---

# Settings

## Purpose

User/workspace settings forms and preferences.

## Scenario specifics

- Sections (profile, security, notifications, appearance) with their own save state.
- Dirty-state tracking (unsaved changes prompt), per-section save vs single save-all.
- Types: toggle/select/input/text; instant-save toggles vs debounced.
- Validation per field; optimistic UI with server confirmation.

## Common pitfalls

- Global save button that loses half-edited sections; toggles that save nothing on error.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
