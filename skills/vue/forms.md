---
name: Vue Forms
description: Vue forms — v-model state management, validation strategy (local to vee-validate+zod) and submission/error handling.
tier: extended
tags:
  - vue
  - forms
---

# Vue Forms

Form craft in Vue: state shape, validation placement, and submission
discipline. The framework gives reactivity for free — the skill is owning
loading/error/success states and choosing the validation layer deliberately.

## When To Use

- Building or reviewing a Vue form: bindings, validation, submission,
  multi-section state.

## State management

- Local form state as a single `reactive` object (or `ref` of an object) with
  an explicit initial shape — not scattered refs per field. Reset = restore
  a saved initial snapshot, not hand-clearing fields.
- `v-model` per input; computed "can submit" derived from validation state —
  never duplicated boolean flags drifting from the real state.
- **Server-owned initial data**: wait for it before binding (or hydrate the
  form when it arrives) — a form that renders empty then jumps is a loading
  state bug (`skills/ui/loading-states`).
- Large/multi-step forms: keep steps as slices of one object with a schema
  per step (`skills/forms/multi-step` pattern holds cross-framework).

## Validation strategy ladder

1. **Built-in HTML** (`required`, `type`, `pattern`) + `:invalid` CSS — first
   line, free, accessible.
2. **Local computed validators** for small forms — errors as a computed map
   `errors.value = { email: '…' }`, shown per-field, `aria-describedby`
   wired (`skills/a11y/implementation`).
3. **vee-validate + zod** (or similar schema lib) for real forms: one schema
   shared with API types (`skills/typescript/api-contracts`), field-level +
   form-level errors, submit guards. Schema is the single source — a rule
   duplicated in component and backend drifts.

## Submission discipline

- `<form @submit.prevent="onSubmit">` — Enter-key and semantic submit work
  free; no `@click` on a styled div.
- States: `submitting` (disable button, keep labels — no spinner-only
  swap), success (redirect or inline confirmation), and **field-mapped
  server errors** (422 → map to the same error map as local validation) +
  form-level error banner (`skills/forms/validation`,
  `skills/api/error-normalization`).
- Disable only the submit button while submitting; keep inputs editable
  unless the operation makes them stale.
- Guard double-submit in-flight (idempotency or disable), and confirm on
  destructive forms.

## Rules

- One schema per form; client rules never stricter than the API's real
  contract.
- Every field label + error association explicit (a11y); error summary for
  screen readers on failed submit.
- No business logic in template validators — computed/functions only.

## Checkpoints

- Initial state shape explicit; reset restores a snapshot.
- Validation mapped per-field with `aria-describedby`; server errors merge
  into the same map.
- Submit handles pending/success/error, double-submit guarded.

## Done-when

- Form state has an explicit shape, validation is schema-backed (or honestly
  local for tiny forms), submission owns all four states with accessible
  errors, and Enter/submit semantics are native.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
