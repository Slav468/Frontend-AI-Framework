---
name: Form Patterns
description: Reusable, accessible form patterns — native-first validation, error handling, keyboard flow, multi-step, autocomplete — beyond any single framework.
tier: core
tags:
    - forms
    - html
    - accessibility
---

# Form Patterns

Forms are a conversation with constraints. Build them with semantic HTML first, native validation second, JavaScript/schema only where natives cannot reach.

## When To Use

- Designing a new form or reworking validation/error UX.
- Cross-framework patterns (not tied to react-hook-form, Formik, etc.).

## Native-First Principles

### 1. Semantics before scripting

- **Always `<form>` element** — `Enter` submits, autofill works, screen readers announce form boundaries.
- **`<fieldset>/<legend>` for groups** — radio sets, checkbox groups, related fields.
- **Every control has a visible label** — `<label for=...>`; placeholders are not labels (they vanish on input).
- **Semantic input types** — `email`, `tel`, `url`, `date`, `number`, `password` — they trigger native keyboards and validation.
- **Autocomplete tokens** — `name`, `email`, `username`, `current-password`, `new-password`, `one-time-code`, `street-address`, `postal-code`, `cc-number`, `cc-exp` —
  browsers and password managers depend on them.

### 2. Validation order (progressive enhancement)

1. **Native attributes** — `required`, `type`, `min`, `max`, `minlength`, `maxlength`, `pattern`, `step`.
2. **Constraint Validation API** — `checkValidity()`, `reportValidity()`, `ValidityState` (custom message via `setCustomValidity()`).
3. **Schema/JS only for cross-field & async rules** — zod/valibot per project; e.g., `password === confirmPassword`, async uniqueness checks. Never rebuild what HTML
   gives free.

### 3. Error handling (accessible)

- **Inline, adjacent to field** — `aria-describedby` links field to error message.
- **`aria-invalid="true"`** on error; `aria-invalid="false"` on success.
- **Error summary on submit** — top of form, anchor links to each invalid field, focus moved to first invalid field.
- **Error text says how to fix** — "Use 8+ characters with a symbol" not "Invalid".
- **Never color-only** — icon + text for error state.

### 4. Submit lifecycle

- **In-flight state** — button shows progress, stays enabled but guarded (double-submit prevention via flag/AbortController, not `disabled` which blocks resubmission
  after error).
- **Preserve user input** on validation failure — never clear fields.
- **Success & failure announced** — `role="status"` for success, `role="alert"` for errors; both are screen-reader friendly.

### 5. Multi-step forms

- **Visible progress** — step indicator (1 of 3, etc.).
- **Per-step validation** — validate before advancing.
- **Back preserves state** — user never loses typed data when going back.
- **Step depth proportional to ask** — don't split a 3-field form.

## Patterns

### Native-only form (no JS validation)

```html
<form>
    <label for="email">Email</label>
    <input
        type="email"
        id="email"
        name="email"
        required
        autocomplete="email"
    />
    <button type="submit">Submit</button>
</form>
```

### Native + custom message

```html
<form>
    <label for="password">Password (8+ chars, symbol)</label>
    <input
        type="password"
        id="password"
        name="password"
        required
        minlength="8"
        pattern="^(?=.*[!@#$%^&*])"
        aria-describedby="pw-hint"
    />
    <span id="pw-hint">8+ characters with a symbol</span>
    <button type="submit">Submit</button>
</form>

<script>
    const input = document.getElementById('password');
    input.addEventListener('invalid', (e) => {
        e.target.setCustomValidity('Use 8+ characters with a symbol');
    });
</script>
```

### Cross-field with schema (React/JS)

```tsx
const schema = z
    .object({
        password: z.string().min(8),
        confirm: z.string(),
    })
    .refine((data) => data.password === data.confirm, {
        message: "Passwords don't match",
        path: ['confirm'],
    });
```

## Checkpoints

- [ ] All inputs: labeled + semantic type + autocomplete.
- [ ] Groups: `fieldset` + `legend`.
- [ ] Native validation used first; JS only for cross-field/async.
- [ ] Errors: inline + `aria-describedby` + `aria-invalid` + summary on submit.
- [ ] Focus moves to first invalid field on submit.
- [ ] Submit: in-flight guard, input preserved, success/error announced.
- [ ] Multi-step: progress, per-step validation, back preserves state.

## Done-when

- Form works keyboard-only end-to-end, errors usable without mouse, validation at right layer (native → schema → backend).
