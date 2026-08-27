---
name: Skill: Create a Route Handler (API Route)
description: Skill reference for: **Skill: Create a Route Handler (API Route)**.
---

# Skill: Create a Route Handler (API Route)

Skill reference for: **Skill: Create a Route Handler (API Route)**.

## When to Use

- A backend endpoint is needed (webhook, REST API for external consumers, form fallback without Server Actions).

## Steps

- Create `app/api/<route>/route.ts`, exporting named functions per HTTP method (`GET`, `POST`, etc.).
- Validate/parse the request body explicitly (e.g. with Zod) before using it.
- Return `NextResponse.json(...)` with explicit status codes for both success and error cases.
- Prefer Server Actions over a Route Handler for form mutations triggered from within the app itself; reserve Route Handlers for webhooks/external API consumers.

## Checklist Before Finishing

- Input is validated before use.
- Errors return appropriate status codes with a safe (non-leaky) error message.
