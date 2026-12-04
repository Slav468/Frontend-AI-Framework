---
name: Design Patterns
description: Frontend-relevant GoF patterns — when each earns its place in UI code, and when plain composition beats a pattern.
tier: extended
tags:
  - javascript
  - architecture
---

# Design Patterns

Patterns are names for solutions you already needed — vocabulary for review
and design discussion, not decoration. Every pattern earns its place by
solving a *present* problem; speculative patterns are complexity
(`policies/behavior/complexity-minimalism.md`).

## When To Use

- Naming a recurring structure in design/review, or deciding how to connect
  modules with different lifecycles or knowledge (UI ↔ data, app ↔ plugin).

## The patterns that actually pay off in frontend code

- **Observer / pub-sub** — many listeners, one source of truth (event buses,
  stores, `addEventListener`, reactive systems). Cost: implicit coupling —
  keep subscriptions scoped and unsubscribed
  (`skills/javascript/browser-apis` teardown rules). Framework reactivity is
  usually this pattern already — do not build a second bus beside it.
- **Strategy** — interchangeable behaviors behind one interface (sort
  comparators, pricing calculators, validation rules per locale). Prefer a
  map of functions over a class hierarchy.
- **Adapter** — wrap an external API into your domain shape (payment
  provider, analytics SDK): third-party churn stays at the boundary
  (`skills/api/api-migration` benefits directly).
- **Factory** — object creation with variant logic (element builders,
  notification constructors). A plain function is a factory; reach for
  classes only when instances carry behavior.
- **Decorator** — add behavior without rewriting (HOC-era React, TS
  decorators, middleware chains). Keep one concern per layer
  (`skills/typescript/decorators` order rules).
- **Facade** — one simple entry over a gnarly subsystem (storage, media
  devices, feature-flag resolution). The most underrated frontend pattern.
- **Module / revealing module** — private state behind a public API (an ESM
  module *is* this; no IIFE ceremonies needed).
- **Singleton** — justified only for genuinely singular app services (auth
  session, feature-flag client). In JS, a module-level constant is the
  singleton; classes with `getInstance()` are ceremony.

## The ones to resist

- AbstractFactoryBuilderVisitor chains in UI code — if the pattern needs a
  diagram to explain, composition probably wins.
- Inheritance hierarchies for UI variants — prefer composition/props
  (`skills/architecture/reduce-coupling`).
- Global event bus "for flexibility" — implicit spaghetti; framework state
  tools already solve it.

## Rules

- Name the pattern in code only when its shape is really there (a comment
  "Strategy" on a lone `if` is noise).
- Every pattern usage states the problem it solves in one line at the
  definition site.
- Prefer functions/composition; class-based pattern implementation only when
  polymorphism is real.

## Checkpoints

- Pattern solves a present, stated problem — not anticipated future.
- Observer-style code has teardown; adapters isolate third-party shapes.
- No pattern layered where a function call suffices.

## Done-when

- Recurring structures carry their pattern names, boundaries (adapter/
  facade) isolate churn, and every pattern in the diff earns its complexity
  with a stated problem.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
