---
name: Component Development
type: workflow
category: development
---

# Component Development

## When to use

- Building a new UI element or restructuring an existing one without changing
  its public behavior.

## Category specifics

- Follow the always-on rule set: function components, typed props with union
  variants, composition over config flags
  (`skills/react/create-component.md`, `rules/frontend/react.md`).
- Design all data states up front — loading skeleton matching layout, empty
  with a next action, recoverable error — not the happy path alone.
- Semantic markup first (`button`, `nav`, `ul`); keyboard-operable with
  visible focus; states from tokens, not ad hoc colors.
- Verify at the project's breakpoints and with a keyboard Tab-through.

## Done-when

- The component renders every state sensibly, matches conventions, and passes
  build/lint/typecheck — verified in the running app.
