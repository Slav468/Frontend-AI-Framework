# Interaction States Rules

Every interactive element needs its full set of states designed and implemented.

## Required States

- Default, hover, focus, active/pressed, disabled — for every button, link, and input.
- Loading and error states for anything triggering an async operation.
- Empty state for any list/collection that can have zero items.

## Consistency

- States should use the design system's token-based styles, not ad hoc colors per component.
- Disabled elements are visually distinct and not just slightly faded text with no other change.
