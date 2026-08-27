---
name: Skill: Type API Requests/Responses
description: Skill reference for: **Skill: Type API Requests/Responses**.
---

# Skill: Type API Requests/Responses

Skill reference for: **Skill: Type API Requests/Responses**.

## When to Use

- Typing the contract between frontend and a backend API.

## Steps

- Define request and response types explicitly per endpoint, matching the actual API contract (OpenAPI spec/backend types if available — generate from it rather than hand-writing when possible).
- Model error responses as a distinct type from success responses; use a discriminated union if the client needs to branch on success/failure.
- Never type an API response as `any` — if the shape is genuinely unknown, use `unknown` and validate/narrow it (e.g. with Zod) before use.

## Checklist Before Finishing

- Request/response types match the real API contract, verified against actual sample data.
- Runtime validation exists for data crossing the network boundary, not just compile-time types.
