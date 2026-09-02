---
name: React Performance
description: Optimize React with the compiler in mind — measure first, let the React Compiler auto-memoize, and reach for manual memoization, virtualization and code-splitting only where it earns its keep.
tags:
  - react
  - performance
---

# React Performance

## Rendering model in the compiler era

With the React Compiler on (React 19 stable path), the framework auto-memoizes
components and hooks based on their inputs — `useCallback`/`useMemo`/`React.memo`
become largely redundant for your own code. The rule changes from "memoize to
be safe" to "remove manual memo where the compiler already covers it".

Keep manual memoization only when the compiler can't see through the code:

- Legacy/non-compiled boundaries: third-party components, code inside
  `unstable_NoopRenderer`-style escapes, libs that rely on referential equality.
- Profiler-proven hot spots where the compiler's output is still insufficient.
- Global stores: context updates still re-render every consumer — stabilize
  values you put in providers.

Before adding memo, verify the compiler is actually engaged (`babel-plugin-react-compiler`
in the build). If it is, manual memo without a profiler receipt is likely dead
weight and can even hinder compiler batching.

## Measure before optimizing

- Profile with the React DevTools Profiler / `performance` timings; record
  render counts and durations before touching code (`skills/react/optimize-rendering.md`
  has the full method).
- Fix what the number says: "too often" (stabilize inputs, narrow subscriptions)
  vs "too expensive" (virtualize, defer, split) vs "too much at once".

## Manual memoization (when justified)

```tsx
// Compiler covers this — no manual memo needed in typical components:
const handleClick = (id: string) => onSelect(id);

// Keep memo for a non-compiled boundary / third-party component:
const StableHandler = memo(function Row({ item, onToggle }: { item: Item; onToggle: (id: string) => void }) {
  return <button onClick={() => onToggle(item.id)}>{item.name}</button>;
});
```

Do not memoize primitives or trivially cheap calculations — `useMemo(() => a + b, [a, b])`
is overhead, not optimization.

## Batching updates

- Multiple `setState` calls in the same event handler are batched automatically.
- `flushSync` only when you need synchronous DOM updates (rare, measurable).

## Virtualization for long lists

- Lists with hundreds+ of rows: window them. Use the current library of the
  project (TanStack Virtual) or `react-window`'s modern element API
  (`useListVirtualizer`/`FixedSizeList` v2) — avoid the deprecated
  `react-virtualized` v1 API.

```tsx
import { useVirtualizer } from '@tanstack/react-virtual';

function ItemList({ items }: { items: Item[] }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 50,
  });
  return (
    <div ref={parentRef}>
      {rowVirtualizer.getVirtualItems().map((vi) => (
        <div
          key={vi.key}
          data-index={vi.index}
          ref={rowVirtualizer.measureElement}
          style={{ transform: `translateY(${vi.start}px)` }}
        >
          Item {items[vi.index].name}
        </div>
      ))}
    </div>
  );
}
```

## Code-splitting

- `React.lazy` + `<Suspense>` for heavy components that aren't on the critical
  render path.

```tsx
const HeavyChart = lazy(() => import('./HeavyChart'));

function App() {
  return (
    <Suspense fallback={<ChartSkeleton />}>
      <HeavyChart />
    </Suspense>
  );
}
```

## Props stability without anti-patterns

- A new function reference per render is fine with the compiler; when you do
  hand-optimize a boundary, pass the stable callback and have it take the
  id/argument — don't generate per-item handlers:
  `onToggle(item.id)` in the row, not `onClick={() => onToggle(item.id)}` at the
  call site (that's a new ref every render and defeats the boundary anyway).

## Hydration & server rendering

- Use `suppressHydrationWarning` sparingly (only for intentionally different
  server/client markup).
- Prefer server components for read-only data display; stream with `<Suspense>`
  so slow queries don't block the initial paint (`skills/nextjs/app-router-patterns.md`).

## Verification

- Before/after Profiler recordings or `performance` marks recorded next to the
  change; render count or interaction latency must measurably improve.
