---
name: Runtime Validation
description: Validate external data at the boundary with a schema — API responses, URL params, storage, postMessage — and derive types from the schema so validation and
types can't diverge.
tier: extended
tags:
  - typescript
---

# Runtime Validation

Types don't exist at runtime. Everything crossing the boundary — network,
storage, URL, third-party scripts — is `unknown` until a schema says
otherwise.

## When To Use

- External data enters the app and is trusted because a type says so.
- The `data.id is undefined` class of production error that "can't happen"
  because TypeScript.

## Method

1. **One schema library, used everywhere**: zod/valibot per project
   convention. Schema at every boundary: service responses, form input,
   URL/search params, localStorage/sessionStorage reads, `postMessage`,
   webhooks via route handlers.
2. **Derive types from schemas** (`z.infer`): validation and types are one
   artifact. A hand-written interface next to a schema drifts silently —
   that pair is the bug factory this skill closes.
3. **Fail per boundary policy**: API response fails parse → data error
   (render the error state, log the parse issue with the payload snippet);
   URL param fails → fall back to a default; storage fails → treat as
   absent. Crashing on parse is almost never the right policy.
4. **Version tolerance**: schemas tolerate additive server changes
   (unknown keys pass, optional where the server may omit) but reject
   shape violations loudly — the point is detecting drift, not
   rubber-stamping.
5. **Error messages are debuggable**: include the path and the offending
   value in the logged validation error (`rules/frontend/logging.md`) —
   "Invalid input" with no path is a support-ticket generator.

## Checkpoints

- Every boundary listed and schema-guarded; types derived, not duplicated.
- Parse failures map to designed per-boundary behaviors, logged with path.

## Done-when

- Feeding the app malformed data (broken fixture, tampered URL/storage)
  produces the designed fallback/error state, and the failure is logged
  with a usable path.
