---
name: Skill: Add Runtime Validation
description: Add Runtime Validation — hands-on reference with concrete steps, evidence-first checks and a finish checklist.

---

# Skill: Add Runtime Validation

## When to Use

- External input (API responses, form data, URL params, env vars) needs to be verified against its expected shape at runtime, since TypeScript types don't exist at
  runtime.

## Steps

- Use the project's schema library (Zod is the common default) to define a schema once and derive the TypeScript type from it (`z.infer<typeof schema>`), rather than
  maintaining schema and type separately.
- Validate at the boundary (API call return, form submit, `process.env` access) — not scattered checks deep inside business logic.
- On validation failure, surface a clear, actionable error rather than letting bad data silently propagate.

## Checklist Before Finishing

- Every external input boundary has runtime validation, not just a TS type annotation.
- Validation errors are handled explicitly, not thrown uncaught.
