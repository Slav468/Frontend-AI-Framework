# Checklist: React

React-specific quality checklist.

## Checklist

- Function components only, hooks called correctly (top-level, unconditional).
- Props typed, no `any`.
- Stable, unique `key`s on list items.
- Loading/error/empty states handled for async data.
- No unnecessary state — derived values computed, not duplicated.
