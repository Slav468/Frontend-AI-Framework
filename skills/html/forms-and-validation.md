---
name: Forms And Validation
description: Build HTML forms with labels, semantic types, native-then-JS validation, accessible errors and safe submit lifecycle.
tier: extended
tags:
    - html
    - forms
---

# Forms And Validation

A form is a conversation with constraints: label everything, validate
natively first, fail accessibly.

## When To Use

- A form is created or its validation/error UX reworked.
- Complaints about double submits, lost errors or mobile keyboards.

## Method

1. **Semantics first**: `<form>` element (Enter submits, autofill works);
   every control labeled; `fieldset/legend` for groups; semantic types
   (`email/tel/url/date/number`) for native keyboards; `autocomplete`
   tokens (`name`, `email`, `current-password`, `one-time-code`) — browsers
   and password managers depend on them.
2. **Validation order**: native attributes (`required`, `type`, `min`,
   `max`, `pattern`) → constraint validation API (`checkValidity`,
   `ValidityState`) → JS/schema validation only for cross-field and async
   rules (zod/valibot per project). Never rebuild what HTML gives free.
3. **Errors**: inline, adjacent to the field, wired with
   `aria-describedby`; `aria-invalid` set; error summary on submit with
   focus moved to the first invalid field; error text says how to fix, not
   just "invalid".
4. **Submit lifecycle**: submit handler with in-flight state (button shows
   progress, stays enabled but guarded) — not a "disabled to prevent
   double submit" button that blocks resubmission after errors; guard with
   a flag/`AbortController` instead (see `snippets/api-service.ts`).
5. **Success/failure**: both announced (`role="status"`/`role="alert"`);
   state survives navigation or says what happened.

## Checkpoints

- All inputs labeled + semantic types + autocomplete; groups fieldsetted.
- Native validation used; JS handles only what natives can't.
- Errors accessible and actionable; double-submit guarded without
  disabling; success/error states announced.

## Done-when

- The form is keyboard-operable end to end, errors are usable without a
  mouse, and validation logic lives at the right layer (native → schema →
  backend).
