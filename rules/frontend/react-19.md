# React 19 Delta

Applies **when the project's `package.json` has `react` ^19**. These rules extend the base in `rules/frontend/react.md` — read that first, then apply the deltas below.

## Forms and actions

- Prefer `<form action={formAction}>` with `useActionState` over `onSubmit` + `useState` pipelines: the action owns validation, mutation and field errors as one state
  machine.
- Use the `isPending` third element of `useActionState` for in-flight UI. React serializes submissions while an action is pending — never hand-roll a `busy` boolean for
  that purpose.
- Keep the action pure-ish at the boundary: parse input from `FormData` with the project schema, return a plain state object; side effects (navigation, cache
  invalidation) belong in the action body via the data layer, not scattered across handlers.
- For progress on long-running actions use `useFormStatus` inside the form component instead of prop-drilling pending state.

## Async and transitions

- Use `use()` to unwrap promises and context in render (Suspense-gated). Never wrap `use()` results in `useEffect` re-sync.
- Route non-urgent state updates through `useTransition` (`isPending` on the transition, not a second loading boolean).
- Server responses and slow client work stream through Suspense boundaries; do not block the whole tree on one query.

## Refs and components

- `ref` is a regular prop for function components — do not use `forwardRef` in new React 19 code.
- A `ref` callback may return a cleanup function; use it to detach listeners/timers instead of doing it in an effect.
- Prefer explicit `key`-based reconciliation; do not rely on `<Context>` array children order.

## React Compiler (if enabled in the project)

- Do not add manual `memo`/`useMemo`/`useCallback` for re-render prevention the compiler already handles; add them only for correctness (referential stability of
  non-React deps).
- Follow the Rules of React literally — the compiler assumes them: no mutation of props/state during render, no side effects outside effects, stable hook order.
