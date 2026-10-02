# React 18 Downshift

Applies **when the project's `package.json` has `react` ^18** (or older). Follow the base in `rules/frontend/react.md`, then apply these substitutions instead of any
React 19 patterns.

## Forms (instead of `useActionState` / form actions)

- Do not use `useActionState`, `<form action={fn}>` server-style actions, `useFormStatus` — none exist in 18.
- Submit pipeline: `onSubmit` + `e.preventDefault()` + `new FormData(e.currentTarget)` → schema parse → mutation, with an explicit `isPending` state or the data layer's
  mutation status.
- Guard double-submit with an in-flight check, not by disabling the button.
- For heavy forms prefer `react-hook-form` (uncontrolled + schema resolver) over hand-rolled state.

## Async and rendering

- No `use()` hook: unwrap promises in the data layer (React Query/SWR) or in effects; never read a promise directly in render.
- `useTransition` exists but without actions — use it for non-urgent filter/tab updates only.
- Ref forwarding requires `forwardRef` for function components; ref callbacks cannot return cleanup — detach in the effect cleanup.

## Other 18-vs-19 gaps an agent must respect

- No document metadata components (`<title>` via react-helmet-18 workarounds or `useEffect`); no style/preload hoisting.
- No React Compiler; `memo`/`useMemo`/`useCallback` are manual and profiler-driven.
- Effects run twice in dev StrictMode — cleanup must make that safe (same as 19, but there is no ref-cleanup escape hatch).
- `useId`, Suspense for data on the client, `startTransition` — all available; do not "downgrade" features that 18 already has.
