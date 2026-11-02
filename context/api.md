# API Context

Document authentication, error shapes, pagination, validation, caching, cancellation and naming conventions.

## Fill-in template

- **Base URL / client** — shared API client (`src/utils/api.ts` or equivalent); all HTTP through it.
- **Auth** — how tokens/sessions are attached (header, cookie, refresh flow).
- **Error shape** — canonical error schema; normalized errors; where handled.
- **Pagination** — page/offset vs cursor; where inferred.
- **Validation** — runtime validation layer (zod/io-ts) on trust boundaries.
- **Caching / stale-time** — server state defaults (React Query/SWR).
- **Cancellation** — AbortController patterns.
- **Naming** — service/file/type conventions (`api/types.ts` etc.).

## Referenced by

- Trigger: `triggers/api.yaml`
- Command: `/create-feature`, `/debug`

---

> Sourcing: extract from code (`services/`, `api/types.ts`, `.env.example` keys only);
> never record secret values; ambiguous parts → `needs human`.
