---
name: codebase-design
description: Intentional codebase architecture — establish module boundaries, dependency rules, and organizational patterns that scale with team and product complexity.
tier: extended
tags: [architecture, codebase-design, modules, boundaries, scalability]
categories: [architecture, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
  - 'Do NOT let structure emerge accidentally — design it explicitly.'
  - 'Do NOT create circular dependencies between modules.'
  - "Do NOT put everything in a flat structure — it doesn't scale."
examples:
  - label: 'Design a feature-based module structure'
    input: 'E-commerce app with products, cart, checkout, user account'
    output: 'src/features/products, src/features/cart, src/features/checkout, src/features/account — each with own components, hooks, types, tests'
---

# Codebase Design

## Purpose

Deliberately design your codebase structure — module boundaries, dependency direction, naming conventions, and organizational patterns. Good codebase design enables parallel development, reduces coupling, and makes the system easier to navigate and modify.

## When To Use

- Starting a new project or major rewrite
- Reorganizing a growing codebase
- Establishing conventions for a team
- Preparing for team scaling or micro-frontend extraction

## Design Principles

### 1. Organize by Feature, Not Type

```txt
❌ src/components/, src/hooks/, src/utils/ (flat by type)
✅ src/features/cart/, src/features/products/ (vertical slices)
```

### 2. Enforce Dependency Direction

- **Core/Shared** → **Features** → **App** (one-way)
- Features never import from other features directly
- Shared code lives in `src/shared/` or `src/core/`

### 3. Define Clear Module Boundaries

- **Public API** — Exported from index.ts, stable interface
- **Private Implementation** — Not exported, can change freely
- **Barrel exports** — Control what consumers can access

### 4. Co-locate Related Code

- Components, hooks, types, tests, styles for a feature stay together
- Reduces cognitive load and coupling

## Common Structures

### Feature-Based (Recommended for most apps)

```txt
src/
  features/
    cart/
      components/
      hooks/
      types.ts
      api.ts
      index.ts          # Public API only
    products/
  shared/
    ui/                 # Design system components
    lib/                # Utilities, helpers
    api/                # API client, types
  app/                  # Routing, providers, layout
```

### Layered (For simpler apps)

```txt
src/
  components/
  hooks/
  services/
  types/
  utils/
```

## Dependency Rules

| Layer    | Can Import From                   |
| -------- | --------------------------------- |
| App      | Features, Shared, Core            |
| Features | Shared, Core (not other Features) |
| Shared   | Core only                         |
| Core     | Nothing (foundation)              |

## Anti-patterns

- Do NOT let structure emerge accidentally — design it explicitly
- Do NOT create circular dependencies between modules
- Do NOT put everything in a flat structure — it doesn't scale
- Do NOT export implementation details — only public APIs

## Combines With

- `architecture/analyze-project` for assessing current structure
- `architecture/split-feature` for extracting features
- `architecture/reduce-coupling` for fixing dependency issues
- `typescript/create-types` for type-safe module boundaries
