---
name: domain-modeling
description: Domain-Driven Design modeling — identify bounded contexts, entities, value objects, aggregates, and domain events to build a rich domain model that reflects business reality.
tier: extended
tags: [ddd, domain-modeling, architecture, bounded-context, aggregates]
categories: [architecture, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
  - 'Do NOT model the database — model the domain behavior and invariants.'
  - 'Do NOT create anemic models — logic belongs with the data it operates on.'
  - 'Do NOT ignore bounded contexts — they prevent model corruption.'
examples:
  - label: 'Model an e-commerce order domain'
    input: 'Orders have items, shipping, payments, and status transitions'
    output: 'Order (Aggregate Root) → OrderItem (Entity) → Product (Value Object), Money (Value Object). Domain Events: OrderPlaced, OrderShipped, PaymentReceived.'
---

# Domain Modeling (DDD)

## Purpose

Apply Domain-Driven Design principles to create a rich domain model that captures business rules, invariants, and behavior. Focus on the _problem space_ (business domain) rather than the _solution space_ (technical implementation).

## When To Use

- Complex business logic with many rules and invariants
- Multiple teams working on related but distinct domains
- Need to communicate with domain experts using shared language
- Long-lived systems where domain evolution is expected

## Core DDD Building Blocks

### Entities

- Have identity that persists over time
- Mutable, but changes go through defined operations
- Example: `Order`, `User`, `Product`

### Value Objects

- No identity — defined by their attributes
- Immutable, comparable by value
- Example: `Money`, `Address`, `Email`, `Quantity`

### Aggregates

- Cluster of entities/value objects treated as a unit
- Single aggregate root enforces invariants
- External references only to the root
- Example: `Order` (root) → `OrderItems`, `ShippingInfo`

### Domain Events

- Something that happened in the domain
- Immutable, past tense
- Enable eventual consistency across bounded contexts
- Example: `OrderPlaced`, `InventoryReserved`, `PaymentFailed`

### Bounded Contexts

- Explicit boundaries where a model applies
- Each context has its own ubiquitous language
- Prevents "big ball of mud" from conflicting models
- Example: `Sales`, `Inventory`, `Shipping`, `Billing` contexts

## Modeling Process

1. **Event Storming** — Collaborative workshop with domain experts
2. **Identify bounded contexts** — Where does language change?
3. **Define aggregates** — What are the consistency boundaries?
4. **Model entities and value objects** — Capture invariants
5. **Design domain events** — What needs to be communicated?
6. **Create context maps** — How do contexts relate?

## Anti-patterns

- Do NOT model the database — model the domain behavior and invariants
- Do NOT create anemic models — logic belongs with the data it operates on
- Do NOT ignore bounded contexts — they prevent model corruption
- Do NOT share domain models across contexts — use anti-corruption layers

## Combines With

- `architecture/analyze-project` for initial domain discovery
- `architecture/create-feature` for feature-driven domain modeling
- `typescript/create-types` for type-safe domain models
- `api/create-api-service` for exposing domain capabilities
