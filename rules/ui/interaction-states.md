# Interaction States Rules

Every interactive element ships with its full state set — a state that isn't designed gets invented by whoever touches it next.

## Required States

- Default, hover, focus, active/pressed, disabled — for every button, link, and input.
- Loading and error states for anything triggering an async operation.
- Empty state for any list/collection that can have zero items.
- Focus is keyboard-visible (`:focus-visible`) and never removed by `outline: none` without a replacement style.
- Disabled and loading are distinct: disabled = not applicable now (with a reason where useful); loading = in progress with feedback.

## Consistency

- States should use the design system's token-based styles, not ad hoc colors per component.
- Disabled elements are visually distinct and not just slightly faded text with no other change.
- Same trigger = same behavior everywhere: a card click, a row click and a button in the same flow feel consistent.

## Async discipline

- Prevent double submission while a mutation is in flight by guarding re-clicks
  (in-flight flag, not `disabled` — a disabled submit blocks retry after an
  error), and show progress on or next to the control that was pressed.
- Keep controls enabled for validation errors so users can correct and retry; disable only when the action genuinely can't succeed.
