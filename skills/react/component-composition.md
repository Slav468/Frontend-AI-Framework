---
name: Component Composition
description: Patterns for composing React/TSX components — render-prop children, slots, compound components, prop-drilling decisions, ref forwarding.
tier: extended
tags:
  - react
---

# Component Composition

React has no inheritance story: capability is assembled by nesting and props.
The senior bar: components accept slots instead of growing flag props, and
state lives at the narrowest owner that needs it.

## When To Use

- A component grows `showX`/`renderX`/`variant` booleans instead of slots.
- State must reach grandchildren; two components must share implicit state.
- Wrapping a DOM element that needs imperative focus/measure.

## Method

1. **Composition over inheritance, slots over flags**: children accept
   `ReactNode` slots (`title`, `footer`, `aside`) so callers own the content;
   boolean props that toggle hardcoded UI are a smell that a slot is missing.
   Render-prop children (`children: (data) => ReactNode`) invert control when
   the parent owns data the child renders — no extra context needed.
2. **Compound components for shared implicit state**: related parts (Tabs +
   Tab + Panel, Select + Option) read one context — the parent owns state,
   parts stay in sync without prop threading. Public API stays declarative;
   internals (context shape) stay private.
3. **Prop drilling: fix the owner, not the symptom**: drill ≤ 2 levels
   freely — explicit props are the most refactor-safe wiring. When many
   components need the same state, lift it to the nearest common ancestor or
   move it to a store/context (`skills/react/create-context.md`). Drilling
   through unrelated intermediates is the signal — not the number of props.
   Do not add context to silence a linter about drilling one prop.
4. **Default props via destructuring**: parameter defaults
   (`function Button({ variant = 'primary' }: ButtonProps = {})`) —
   `defaultProps` on function components is deprecated and invisible to
   types. Optional-with-default in the type, default in the signature.
5. **Ref forwarding for DOM wrappers**: `forwardRef` (or `ref` as a prop on
   React 19) when wrapping inputs/scrollables so parents can focus/measure.
   Ref as a callback for two-element cases; never store DOM nodes in state.

```tsx
const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, ...props }, ref) => (
        <input
            ref={ref}
            className={className}
            {...props}
        />
    ),
);
```

## Checkpoints

- New `showX`/`renderX` props audited — slots chosen where callers vary.
- Shared-implicit-state groups use one context; drilling stays ≤ 2 levels.
- Defaults in destructuring, not `defaultProps`; DOM wrappers forward refs.

## Done-when

- The component API reads as slots + typed props, callers compose layout
  without boolean matrices, and removing a feature deletes whole subtrees
  without editing the core component.
