---
name: Tsx Jsx Editing
description: Edit/refactor existing .tsx/.jsx files safely — JSX-specific typing (events, refs, children, generics), rendering idioms, hook-order and memo-boundary discipline.
tags:
  - react
  - typescript
tier: extended
---

# Tsx Jsx Editing

## Purpose

Deliver the outcome for **Tsx Jsx Editing** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- An existing `.tsx`/`.jsx` file is edited, extended or refactored.
- Converting `.jsx` → `.tsx`.

## Process

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step.

## Checkpoints

- Props typed with unions for variants; composition over flag-creep.
- State local and minimal; no derived state; hooks rules respected.
- All four data states designed; keyboard + focus verified.

## Typing in JSX (no `any`, no assertions)

- Events: concrete handler types — `React.ChangeEvent<HTMLInputElement>`,
  `React.FormEvent<HTMLFormElement>`, `React.KeyboardEvent` — or infer by
  writing the handler inline; never `(e: any) =>`.
- Refs on DOM: `useRef<HTMLInputElement>(null)`; callback refs when cleanup
  is needed. `useRef<T | null>` for values used before mount.
- `children` and render props: `ReactNode` (widest, accepts anything
  renderable) — `JSX.Element` only when an element is strictly required.
- Prop reuse instead of duplication: `ComponentProps<typeof Button>` /
  `ComponentPropsWithRef` to extend a native or existing component
  (`interface Props extends ComponentProps<'button'>`), `Pick`/`Omit` to
  narrow — don't re-declare prop shapes by hand.
- Generic components: `function List<T>({ items, render }: Props<T>)` —
  in `.tsx` write `<T,>` when a constraint is needed (the comma disambiguates
  from JSX). `satisfies` for typed config/objects without widening.
- Imports of types use `import type` where value imports aren't needed.

## JSX idioms (edit-safe)

- Conditional rendering: `cond && <X/>` renders `0`/`NaN`/`''` when the left
  side is a number — use ternary or `Boolean(cond) &&`; complex branching →
  early return before JSX, not nested ternaries in markup.
- Lists: stable semantic `key` (ID), never array index for reorderable
  lists; keys go on the outermost element _inside_ `map`, not on fragments
  that wrap siblings (use `key` on `<Fragment key=>`).
- Prop spreading: `{...rest}` last so explicit props win — and name it
  deliberately (`rest`/`buttonProps`), spreading everything blindly leaks
  DOM attributes.
- `className` merge (helper/`clsx`-style), not template-literal soup;
  `style` objects are stable references in memoized children.
- Fragments (`<>` / `<Fragment key>`) instead of layout divs that break
  flex/grid parents.

## Editing discipline

- Hook order is inviolable: no hooks after conditional returns, inside
  conditions/loops/callbacks. Extending a component? Re-check the early
  returns above your new hook.
- Before changing a prop's type/name/removing it: grep consumers first —
  update all call sites in the same change, keep the diff mechanical.
- Memo boundaries: passing newly created inline objects/arrays/functions
  into a memoized child defeats it — stabilize (move out, `useCallback`/
  `useMemo`) only where a measured boundary exists; don't sprinkle memo
  speculatively.
- Don't switch `.tsx` ↔ `.jsx` silently or rename files/exports — JSX file
  names map to component/entry names consumers and bundlers rely on.
- `.jsx → .tsx` conversion: derive types from JSDoc/usage, replace
  `propTypes`/default-props-any patterns, fix errors by narrowing — not by
  `!`, `as any`, or loosening tsconfig.

## Verification

- `tsc --noEmit`/build + eslint scoped to changed files, zero new errors.
- Render check of the changed component in the running app (states it
  renders: loading/empty/error/success as applicable).

## Done-when

- The change passes typecheck/lint, consumer call sites are updated
  mechanically, behavior is unchanged (or the change is documented), and no
  memo/hook-order regression was introduced.
