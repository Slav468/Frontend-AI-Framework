# Architecture Rules

High-level structural rules that keep a codebase navigable as it grows. Applies regardless of framework.

## Layering

- Separate UI (components/markup) from logic (state, data-fetching, business rules) from data access (API clients).
- Dependencies point one direction: UI -> logic -> data. Data-access code must never import UI code.
- Keep framework-specific code (React, Next.js) at the edges; core business logic should be framework-agnostic where practical.

## Boundaries

- Each feature/module owns its own components, hooks, types, and tests — avoid a global 'utils' dumping ground.
- Cross-feature imports should go through a defined public entry point (index.ts), not deep imports into another feature's internals.

## Vanilla HTML/CSS/JS projects

- Still separate concerns: one file/module for DOM manipulation, one for state, one for API calls — even without a framework.
- Use ES modules to enforce the same boundaries a framework would give you for free.
