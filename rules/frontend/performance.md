# Frontend Performance Rules

Baseline performance habits for UI code.

## Rendering

- Avoid unnecessary re-renders: stable keys, memoize expensive computations, avoid inline literals passed to memoized children.
- Virtualize long lists (100+ items) instead of rendering everything at once.

## Assets

- Use responsive/optimized images (`next/image` or equivalent `srcset`) instead of raw full-size images.
- Lazy-load below-the-fold images and non-critical components.

## Bundle Size

- Code-split by route; dynamically import heavy, rarely-used components (charts, editors).
- Check the bundle-size impact before adding a large dependency for a small feature.

## Network

- Debounce/throttle expensive handlers tied to scroll/resize/input.
- Batch or dedupe requests where the same data would otherwise be fetched multiple times.
