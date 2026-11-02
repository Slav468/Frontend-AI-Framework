---
name: Add Runtime Validation
description: Validate every external input at the boundary with one
    schema-derived type so bad data fails loudly at entry, not deep inside.
tags:
    - typescript
---

# Add Runtime Validation

TypeScript erases at runtime — schemas don't. Prove every boundary
input before business logic ever sees it.

## Purpose

Stop trusting the network: one schema per boundary input, one derived
type, explicit failures that name the field and the expectation.

## When To Use

- API responses, form data, URL params, or env vars enter the app.
- A bug traces to "the type said X but runtime sent Y".

## Method

1. **Schema first, type derived** — define with Zod (project default),
   export `z.infer<typeof schema>`; never maintain both by hand.
2. **Validate at entry only** — API return, form submit, env access,
   route params. Narrowed values flow down; raw input never does.
3. **Fail with specifics** — which field, what was expected, what
   arrived. Log the detail, show the user-safe version.
4. **Share fragments** — reuse field schemas across client/server
   (shared package or generated types) for one contract.
5. **Decide on unknown keys once** — strip or `.strict()`-reject per
   policy; versioned API boundaries prefer strict.
6. **Validate once, narrow everywhere** — parse at the boundary, pass the
   inferred type inward; a `.parse` inside a render loop or a per-row
   list validation is the anti-pattern this skill exists to prevent.

## Checkpoints

- Every external-input boundary validates; none relies on annotation.
- Hot paths validate once at entry, never `.parse` per render.
- Shared schemas keep client and server enforcing one contract.
- Inferred types flow inward; no re-validation of already-narrowed data.

## Done-when

- Forcing bad input at each boundary (wrong type, missing field,
  extra key) produces the mapped explicit error, never a silent pass.
