---
name: React Performance
description: Patterns for optimizing React — memoization, useCallback/useMemo, batch updates, virtualization, bundle splitting, avoiding anonymous functions in render.
tags:
  - react
  - performance
---

# React Performance

Patterns for optimizing React application performance.

## React Rendering Model

- React re-renders children by default — passing inline objects/functions as props causes unnecessary re-renders
- Use `useCallback`, `useMemo`, and `React.memo` judiciously — measure before optimizing

## Memoization Strategies

### 1. React.memo for Props Equality

```tsx
// ✅ Good: memo for expensive renders with stable props
const UserCard = memo(function UserCard({ user }: { user: User }) {
	return <div>{user.name}</div>;
});
```

### 2. useCallback for Stable References

```tsx
// ✅ Good: stable handler prevents child re-renders
const handleClick = useCallback(
	(id: string) => {
		onSelect(id);
	},
	[onSelect],
);

return (
	<ListItem
		onClick={handleClick}
		id={item.id}
	/>
);
```

### 3. useMemo for Expensive Calculations

```tsx
// ✅ Good: memoize expensive derivation
const filteredItems = useMemo(
	() => items.filter((item) => matchesSearch(item, searchTerm)),
	[items, searchTerm],
);
```

## Batch State Updates

- Multiple `setState` calls in the same event handler are batched automatically
- Use `flushSync` only when you need synchronous DOM updates

## Virtualization for Large Lists

- Use `react-window` or `react-virtualized` for lists with hundreds/thousands of items

```tsx
import { FixedSizeList as List } from 'react-window';

function Row({ index, style }: { index: number; style: CSSProperties }) {
	return <div style={style}>Item {index}</div>;
}

function ItemList({ items }: { items: Item[] }) {
	return (
		<List
			height={600}
			itemCount={items.length}
			itemSize={50}
			width='100%'
		>
			{Row}
		</List>
	);
}
```

## Bundle Splitting

- Use `React.lazy` and `Suspense` for code splitting
- Use dynamic imports for heavy components

```tsx
const HeavyComponent = lazy(() => import('./HeavyComponent'));

function App() {
	return (
		<Suspense fallback={<Spinner />}>
			<HeavyComponent />
		</Suspense>
	);
}
```

## Avoid Anonymous Functions in Render

- Inline arrow functions and object literals as props create new references every render

```tsx
// ❌ Avoid: new function reference every render
<ListItem onClick={() => handleDelete(item.id)} />

// ✅ Good: stable reference
<ListItem onClick={getDeleteHandler(item.id)} />
```

## Selective Hydration

- Use `loading="lazy"` on `<Suspense>` boundaries for non-critical components
- Consider server components for read-only data display components
