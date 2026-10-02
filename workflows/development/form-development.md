---
name: Form Development
type: workflow
category: development
---

# Form Development

## When to use

- Building or extending a form: validation, submit lifecycle, error display,
  or accessibility of inputs.

## Category specifics

- Choose the lowest-friction approach the project already has (controlled
  state, react-hook-form, a schema lib) — don't introduce a new pattern.
- Validate on submit, not on every keystroke; errors render inline next to
  fields and the first error gets focus on submit
  (`skills/ui/interface-guidelines.md`).
- `autocomplete`, meaningful `name`, correct `type`/`inputmode`; keep submit
  enabled until the request starts, then disable with a spinner.
- Preserve input on failure; warn on unsaved changes before navigation.

## Done-when

- The form submits, validates, reports errors accessibly, survives a failed
  submit with input intact, and passes the keyboard/desktop and mobile viewport passes.
