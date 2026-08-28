---
name: Create Component
description: Build a React component that follows project conventions — typed props, colocated state, accessible markup and designed loading/empty/error states.
tags:
  - react
---

# Create Component

Create a component that a teammate could extend without asking questions:
typed, accessible, state-local, and covering its data states.

## When To Use

- A new UI element (widget, section, list item, modal) is needed.
- An existing component needs restructuring without changing its behavior.

## Structure & props

- Check `components/` first: similar component, primitive (design system), or
  utility that already solves part of the job — extend rather than parallel-
  build. One component per file; co-locate truly private subcomponents.
- Type props explicitly (interface/type); destructure in the signature; no
  `React.FC`, no `props: any`. Variants are a union prop (`variant: "primary" |
  "ghost"`), not boolean soup (`isPrimary`, `isGhost`).
- Composition over configuration: accept `children`/render props instead of
  accumulating `renderX`/boolean flags.

## State & logic

- State as local as possible; lift only when a sibling genuinely needs it.
  Derived values are computed in render (or `useMemo` if actually expensive),
  never duplicated into state.
- Extract reusable logic into a custom hook (see `react/create-custom-hook`)
  when it crosses ~2 effects/effects+state pairs.
- Side effects: cleanup subscriptions/timers/observers; keys stable and
  semantic (ID), never array index for dynamic lists.

## Markup & states

- Semantic HTML first (`button`, `nav`, `ul`) — not `div` with role patches.
  Interactive elements are keyboard-operable with visible focus.
- Design all data states: loading (skeleton matching layout), empty (with a
  next action), error (recoverable, `role="alert"`), success. A component
  that only renders the happy path is not done.

## Checkpoints

- Props typed with unions for variants; composition over flag-creep.
- State local and minimal; no derived state; hooks rules respected.
- All four data states designed; keyboard + focus verified.

## Done-when

- Component follows existing conventions, passes build/lint/typecheck, and
  renders every state sensibly — verified in the running app.
