# React Rules

Conventions for writing React components.

## Components

- Function components only; no class components in new code.
- One component per file, file name matches component name (PascalCase).
- Keep components focused: if a component's JSX exceeds ~150 lines or mixes multiple concerns, split it.

## Props

- Type props explicitly with an interface named `<Component>Props`.
- Destructure props in the function signature; provide sensible defaults inline.
- Avoid prop drilling more than 2-3 levels — use context or composition instead.

## State

- Keep state as local as possible; lift it up only when actually shared.
- Derive values from existing state/props with plain calculations instead of duplicating into new state.

## Rendering

- Always provide a stable, unique `key` for list items — never array index if the list can reorder.
- Avoid inline object/array/function literals in props of memoized children (causes unnecessary re-renders).
