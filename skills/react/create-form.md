---
name: Create Form
description: Build a typed, validated React form with controlled submission states and accessible errors using the project's form stack (react-hook-form + zod or equivalent). Produces a form that is keyboard-accessible, announces errors and never loses user input.
tags:
  - react
  - forms
tier: extended
---

# Create Form

Build a typed, validated form with a correct submission state machine and
accessible error surfaces.

## When To Use

- Adding a new form (login, settings, checkout, filters) in a React app.
- Fixing a form that is losing input, shows confusing errors, or isn't keyboard
  accessible.

## Use the project's form stack

- Prefer the existing stack (e.g. `react-hook-form` + `zod`) over hand-rolling
  state/validation. If none exists, use `react-hook-form` only if the project
  already adopted it — otherwise match the simplest existing convention.
- **One source of truth for values.** Register/control fields against the form
  library; do not also mirror values into local `useState` (that causes re-render
  loss and drift).

## Typed schema + validation

- Define a zod (or equivalent) schema once; derive the TS type from it
  (`z.infer<typeof FormSchema>`) so types and validation can't drift.
- Validate **client-side for UX, server-side for security**: client gives fast
  inline feedback; the server remains the authority. Never trust client
  validation as the security gate.
- Handle **cross-field rules** (e.g. `password === confirmPassword`) with an
  object-level refinement, not per-field duplicates.

## Submission state machine

- Model `idle → submitting → success | error`. Guard against **double-submit**
  (disable submit while `isSubmitting`).
- On server error, surface it near the form: a `role="alert"` summary plus
  field-level `fieldState.error` when the server names a field.
- Do **not** clear fields on an unrelated re-render or on a failed validation;
  only a successful submit resets (and even then, only if the UX calls for it).

## Accessibility

- Every field has a visible `<label>` (or `aria-label` when hidden), with
  `aria-invalid` and `aria-describedby` on errors; focus the first invalid field
  on submit.
- Error text is announced (`role="alert"`), not just visually styled.
- Full keyboard flow: label → fields → submit; a failed submit moves focus to the
  first error and announces the count/fields.

## Checkpoints

- Values and errors come from the form library (one source of truth); schema is
  the single typing authority.
- `isSubmitting` blocks double submits; server + field errors render accessibly.
- User input survives re-render and failed validation.

## Done-when

- Typed, validated, accessible form with tested idle/submitting/success/error
  states; no input loss; keyboard + screen-reader verification passed.
