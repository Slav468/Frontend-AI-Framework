---
name: Skill: Create a Service Module
description: Skill reference for: **Skill: Create a Service Module**.
---

# Skill: Create a Service Module

Skill reference for: **Skill: Create a Service Module**.

## When to Use

- Encapsulating a piece of business logic or an external integration behind a clear interface.

## Steps

- Define the service's public interface first (what it exposes), then implement internals behind it.
- Keep the service framework-agnostic where practical — no React/Next imports inside pure business logic.
- Inject dependencies (API client, config) as parameters rather than importing global singletons, to keep it testable.

## Checklist Before Finishing

- Service is unit-testable in isolation, without mounting UI.
