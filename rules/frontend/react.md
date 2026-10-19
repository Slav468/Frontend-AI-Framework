# React Rules

Conventions for writing React components. The deep-dive techniques live in `skills/react/*` — this file is the always-on bar every component must meet.

**Step 0 — version slice (mandatory):** before writing or changing component code, read the `react` version in the project's `package.json`. Apply the matching delta on
top of this base: `rules/frontend/react-19.md` for ^19, `rules/frontend/react-18.md` for ^18. Writing 19-only patterns (`useActionState`, `use()`) into an 18 project — or
18 workarounds into a 19 project — is a defect, not a style choice.

## Components

- Function components only; no class components in new code.
- One component per file, file name matches component name (PascalCase).
- Keep components focused: if a component's JSX exceeds ~150 lines or mixes multiple concerns, split it.
- Colocate component-private helpers and subcomponents in the same file; promote to their own module only on second use.
- In RSC projects, mark client components with `"use client"` at the boundary and keep them leaf-thin — push data fetching back to the server and pass data down as props.

## Props

- Type props explicitly with an interface named `<Component>Props`.
- Destructure props in the function signature; provide sensible defaults inline.
- Avoid prop drilling more than 2-3 levels — use context or composition instead.
- Prefer composition (`children`, slots, render props) over boolean-flag props that fork rendering internally.
- Pass the fields a component needs, not the whole object — smaller props keep re-renders legible and tests easy to set up.

## State

- Keep state as local as possible; lift it up only when actually shared.
- Derive values from existing state/props with plain calculations instead of duplicating into new state.
- One source of truth per piece of data — props copied into state "to make them editable" is a sync bug waiting to happen.
- Use a reducer (or a state machine) when transitions have rules ("can't submit while uploading"), not scattered booleans.
- Complex async state (loading/error/success/refresh) goes through the project's data layer (React Query/SWR), never hand-rolled `isLoading` + `error` pairs per
  component.

## Hooks

- Follow the Rules of Hooks unconditionally: top level only, same order every render.
- List every reactive value in dependency arrays; silencing the lint rule requires a written justification comment on that line.
- Effects synchronize with the outside world (subscriptions, timers, DOM, non-React libraries) — they are not for deriving state or reacting to user events.
- Clean up every subscription/timer/observer in the effect cleanup, and make the component survive double-mount in dev (StrictMode).
- Custom hooks start with `use`, expose a typed API, and live in `hooks/` or next to their feature.

## Rendering

- Always provide a stable, unique `key` for list items — never array index if the list can reorder.
- Avoid inline object/array/function literals in props of memoized children (causes unnecessary re-renders).
- Guard every nullable value with optional chaining or an explicit early return — no "cannot read properties of undefined" crashes.
- Render loading/empty/error states explicitly for every async view — a silent blank area is a bug, not a state.
- Escape user content by default; `dangerouslySetInnerHTML` requires sanitization and a comment explaining why it exists.
- See `skills/react/jsx-security` for JSX security patterns and `skills/react/component-composition` for composition strategies.

## Performance

- Measure first (React DevTools Profiler), then optimize: `memo`/`useMemo`/`useCallback` are for proven hot paths, not prophylaxis.
- Split bundles at the route level and for heavy below-the-fold widgets (`React.lazy` / dynamic import).
- Keep expensive computation out of render: compute in event handlers or memoize with documented dependencies.
- See `skills/react/performance` for detailed optimization patterns including virtualization and selective hydration.

## Errors and testing

- Route/feature trees are wrapped in an Error Boundary with a helpful fallback (see `rules/frontend/error-handling.md`).
- Test behavior the user sees (render → interact → assert), not internal state or implementation details.
- Every stateful component has at least a default render test, one interaction test, and one failure-state test.
- Query by accessibility roles and labels (`getByRole`, `getByLabelText`) — this keeps tests and accessibility aligned.

## Styling

- Use CSS Modules (`.module.scss`) for component-scoped styles — never global `.scss` imports in component files — unless the project's recorded styling
  methodology (`rules/styling/naming-methodology.md`) scopes styles differently (utility-first, etc.).
- Prefer SCSS variables and CSS custom properties (see `skills/scss/design-tokens` and `rules/styling/design-tokens.md`) over inline styles for static values.
- Dynamic styles that depend on props/context use CSS custom properties set via inline `style` — see `skills/react/styling` and `skills/react/design-tokens`.
- See `skills/scss/responsive-layout` for breakpoint usage inside React components.
