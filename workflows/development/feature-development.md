---
name: Feature Development
type: workflow
category: development
---

# Feature Development

## When to use

- A task builds an end-to-end capability (not just a component): it has a UI,
  a data dependency and a behavior contract.

## Category specifics

- First read the existing feature that is closest to it — reuse beats rebuild:
  components, hooks, services, types (`skills/architecture/extract-module.md`).
- Define the vertical slice in Plan: UI → service → state, with the data
  contracts named before code.
- Implement loading/empty/error/success states for every async view and
  validate as you go, per the contract loop.
- Keep business logic out of components; keep scope to the feature only.

## Done-when

- The feature works end-to-end in the running app, its states all render, and
  the matching tests/checks pass for the slice that changed.
