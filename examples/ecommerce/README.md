# Example: E-commerce

Reference pattern for product listing, cart, and checkout.

## Suggested Structure

- `features/catalog/` — product listing, filters, product detail.
- `features/cart/` — cart state, line items.
- `features/checkout/` — multi-step checkout flow, payment integration.

## Key Patterns to Follow

- Cart state persists across sessions appropriately (server-side for logged-in users, local otherwise).
- Checkout is a clear multi-step flow with progress indication and the ability to go back without losing entered data.
- Payment/sensitive data handling follows `rules/frontend/security.md` — never log or store raw payment details client-side.
- Product images optimized per `skills/optimization/images.md` — this is usually the biggest performance cost on these pages.

## Related

- See `workflows/feature-development.md` and the relevant `skills/` files for step-by-step guidance when building this.
