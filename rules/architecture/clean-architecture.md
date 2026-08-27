# Clean Architecture Guidelines

Applying clean-architecture-style separation pragmatically in frontend projects (not full hexagonal architecture unless the project already uses it).

## Layers (outer to inner)

- UI components — presentation only, no business logic.
- Hooks/controllers — orchestrate state and side effects, call into services.
- Services/use-cases — business logic, framework-agnostic where possible.
- Data access — API clients, storage adapters; the only layer allowed to know about HTTP/DB details.

## Rule of Dependency

- Inner layers never depend on outer layers. Business logic doesn't import React or Next.js APIs.
- Swap-test: you should be able to replace the UI framework without rewriting the business logic.

## When to Apply

- Use this fully for apps with real business complexity (e-commerce, dashboards with rules/permissions).
- For simple marketing sites or plain HTML/CSS/JS pages, this is overkill — apply only 'keep logic out of markup' as the lightweight version.
