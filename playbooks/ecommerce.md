---
name: Ecommerce
type: playbook
version: 0.7.0
---

# Ecommerce

## Purpose

Catalog, product detail, cart and checkout.

## Scenario specifics

- Domain: product, variant, price, inventory, cart, order — types shared with backend.
- Cart state (optimistic add, quantity, removal) and price reconciliation server-side.
- Checkout flow: address → payment → confirmation; idempotency for payment retries.
- Performance: LCP for product pages (images), listing virtualization.

## Common pitfalls

- Trusting client-side price/total; double submissions on payment.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
