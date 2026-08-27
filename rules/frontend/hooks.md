# React Hooks Rules

Correct and idiomatic hook usage.

## Rules of Hooks

- Only call hooks at the top level — never inside conditionals, loops, or nested functions.
- Only call hooks from React function components or custom hooks.

## useEffect

- Always specify the dependency array explicitly; don't disable the exhaustive-deps lint rule without a documented reason.
- Clean up subscriptions/timers/listeners in the return function.
- Prefer deriving state during render over syncing it with an effect when possible.

## Custom Hooks

- Extract reusable stateful logic into a custom hook named `use<Thing>` once it's needed in 2+ components.
- Custom hooks should return a small, well-typed object/tuple, not the entire internal state.

## Performance Hooks

- Use `useMemo`/`useCallback` only when there's a measured re-render cost, not by default on every value.
