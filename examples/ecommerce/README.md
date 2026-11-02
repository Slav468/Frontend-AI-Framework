# Ecommerce Example — cart + catalog walkthrough

A compact, framework-realistic implementation of a product catalog and a cart:
contract → service → context (data) → UI → tests. Demonstrates the
read-heavy/write-rare context pattern and an optimistic cart mutation with
reconciliation and rollback.

Stack assumed: React 18/19 + TypeScript + TanStack Query + zod. Adapt to the
project's actual stack from `context/stack.md`.

## Files (read in order)

| File                                                                 | Layer        | What it demonstrates                                          |
| -------------------------------------------------------------------- | ------------ | ------------------------------------------------------------- |
| [`schema.ts`](./schema.ts)                                           | contract     | zod schemas + inferred types                                  |
| [`api/cart-service.ts`](./api/cart-service.ts)                       | service      | one request core, typed errors, timeout+cancellation wiring   |
| [`hooks/use-cart.tsx`](./hooks/use-cart.tsx)                         | data/context | read-heavy/write-rare context provider over a query           |
| [`components/cart-summary.tsx`](./components/cart-summary.tsx)       | UI           | loading / error / empty-with-next-action / items+total        |
| [`components/product-catalog.tsx`](./components/product-catalog.tsx) | UI           | catalog states; optimistic add-to-cart writing the cart cache |
| [`components/catalog.test.tsx`](./components/catalog.test.tsx)       | tests        | empty state; optimistic add + reconcile from response         |

## The rules this feature obeys (trace them)

- Cart state in context (read across many components, writes few) —
  `skills/react/create-context`, `rules/frontend/react.md` state ladder.
- Components never fetch `fetch` directly — `rules/frontend/api.md`.
- Optimistic update: apply locally, reconcile on response, roll back on error —
  `skills/react/create-component`, `skills/react/data-fetching`.
- Empty state invites a next action; totals are locale-formatted —
  `skills/ui/interface-guidelines.md`.

## Extending it

- Add the product detail page: drive the same `productSchema` from a new query.
- Add per-line removal: `cartService.remove(productId)` and the same
  optimistic-then-reconcile pattern in the context.
- Suggested project placement: `features/cart/` + `features/products/`.
