---
name: Skill: Create an API Client Layer
description: Skill reference for: **Skill: Create an API Client Layer**.
---

# Skill: Create an API Client Layer

Skill reference for: **Skill: Create an API Client Layer**.

## When to Use

- Setting up the layer that centralizes all calls to a backend.

## Steps

- Create a single client (e.g. wrapping `fetch` or an HTTP library) with base URL, headers, and error handling configured once.
- Expose typed functions per resource/endpoint (`getUser`, `createOrder`) rather than letting callers build raw requests.
- Handle auth token attachment and refresh centrally here, not duplicated per call site.

## Checklist Before Finishing

- No component calls `fetch` directly — everything goes through this layer.
- Errors are normalized to a consistent shape callers can handle predictably.
