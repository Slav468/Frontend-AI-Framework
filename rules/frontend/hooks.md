# React Hooks Rules

Correct and idiomatic hook usage.

## Rules of Hooks

- Only call hooks at the top level — never inside conditionals, loops, or nested functions.
- Only call hooks from React function components or custom hooks.

## useEffect

- Always specify the dependency array explicitly; don't disable the exhaustive-deps lint rule without a documented reason.
- Clean up subscriptions/timers/listeners in the return function.
- Prefer deriving state during render over syncing it with an effect when possible.

### Avoid Cascading Renders in useEffect

❌ **Anti-pattern** — multiple setState calls in useEffect cause cascading renders:

```tsx
// BAD: Triggers multiple re-renders
useEffect(() => {
    const data = loadFromStorage();
    setItems(data); // render 1
    setIsLoading(false); // render 2
}, []);
```

✅ **Use lazy useState initialization** for initial data loading:

```tsx
// GOOD: Single render with lazy initialization
const [items, setItems] = useState<Item[]>(() => {
    try {
        const data = localStorage.getItem('key');
        if (!data) return [];
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
});
```

**When to use useEffect with setState:**

- Subscribing to external event listeners (WebSocket, ResizeObserver)
- Synchronizing with third-party libraries (maps, charts)
- Timers that need to update state on each tick

**When NOT to use useEffect with setState:**

- Synchronously available initial data (localStorage, constants) →
  lazy `useState` initialization.
- Data fetched from the network → the data layer (React Query/SWR), not an
  effect and not lazy init (`rules/frontend/api.md`, `rules/frontend/react.md`).
- Deriving state from props → compute during render.
- Transforming data → use `useMemo`.

## Custom Hooks

- Extract reusable stateful logic into a custom hook named `use<Thing>` once it's needed in 2+ components.
- Custom hooks should return a small, well-typed object/tuple, not the entire internal state.

## Performance Hooks

- Use `useMemo`/`useCallback` only when there's a measured re-render cost, not by default on every value.
