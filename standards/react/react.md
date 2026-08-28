# React Standard

Verifiable React conventions: component structure, props, hooks, state and
performance hygiene.

## Requirements

1. **Components.** Function components only. One component per file, filename in
   PascalCase matching the export. Keep files cohesive — split when JSX exceeds
   ~150 lines or mixes concerns.
2. **Props.** Explicit `interface <Name>Props`. Destructure in the signature with
   inline defaults. Type callback props (`onX?: () => void`, never `Function`).
   Avoid prop-drilling beyond 2–3 levels — compose or use context.
3. **State.** As local as possible; lift only when shared. Derive values from
   props/state, don't duplicate them into new state. Model state to avoid
   impossible states (use discriminated unions for async/status).
4. **Rules of Hooks.** Hooks only at the top level of components/hooks; no hooks
   in conditions/loops/callbacks. Custom hooks start with `use` and encapsulate
   one behavior.
5. **Lists and keys.** Stable unique keys — never bare array index if order can
   change.
6. **Performance.** Memoize (`React.memo`, `useMemo`, `useCallback`) only where
   profiling shows a cost. Avoid inline object/function props to memoized
   children. Context value objects must be memoized.
7. **Effects.** Keep `useEffect` minimal: derive in render when possible, sync
   with external systems in effects, always clean up subscriptions/timers/listeners.
8. **Error boundaries.** Boundary components for crash containment; loading/empty/
   error states explicit for any async data (`snippets/react/*-state.tsx`).

## Verification

- `npm run lint` (react-hooks plugin) passes; no `// eslint-disable` without a
  reason.
- Typecheck passes; no `any` in component props.
- DevTools Profiler spot-check before adding memoization.

See `rules/frontend/react.md`, `rules/frontend/hooks.md`,
`standards/javascript/javascript`, skills `react/create-component`,
`snippets/react/*`.
