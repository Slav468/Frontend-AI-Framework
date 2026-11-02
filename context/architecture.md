# Architecture Context

Document feature boundaries, shared modules, data access, state management and server/client boundaries.

## Fill-in template

- **Feature boundaries** — module-per-feature; where `src/features/*` lives.
- **Shared modules** — `src/components`, `src/hooks`, `src/utils`; what is shared.
- **Data access** — how data flows (server components, React Query, services).
- **State management** — server vs client state; store location.
- **Server/Client split** — which parts render on server; `"use client"` depth.
- **Dependency direction** — no cycles; boundaries.

## Referenced by

- Command: `/analyze-project`, `/create-feature`
- Policies: `policies/architecture/*`

---

> Sourcing: feature boundaries/folder layout confirmed from code; design rationale
> & trade-offs → `needs human`.
