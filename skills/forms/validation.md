---
name: Form Validation
description: Layered validation architecture — native attributes, constraint validation API, schema (zod/valibot), async rules, cross-field, server sync — each layer with single responsibility.
tier: core
tags:
    - forms
    - validation
---

# Form Validation

Validation is a layered defense. Native attributes catch 80%, Constraint API adds custom messages, schema handles cross-field/async, server is the authority.

## Layers (outer to inner)

| Layer                    | What it catches                         | How to implement                         |
| ------------------------ | --------------------------------------- | ---------------------------------------- |
| **Native attributes**    | required, type, min/max/length, pattern | HTML attributes                          |
| **Constraint API**       | Custom messages, programmatic check     | `setCustomValidity()`, `checkValidity()` |
| **Schema (zod/valibot)** | Cross-field, complex types, async       | `zod`/`valibot` + `refine`/`superRefine` |
| **Server**               | Authority, uniqueness, business rules   | API validation + return field errors     |

## When To Use

- Adding validation beyond native attributes.
- Cross-field rules (password/confirm, date ranges).
- Async checks (email taken, slug available).
- Mapping server errors to fields.

## Rules

### 1. Native attributes first

```html
<input
    type="email"
    required
    autocomplete="email"
/>
<input
    type="password"
    minlength="8"
    required
/>
<input
    type="number"
    min="0"
    max="100"
    step="0.01"
/>
```

### 2. Constraint Validation API for custom messages

```ts
const input = document.getElementById('email');
input.addEventListener('invalid', () => {
    if (input.validity.typeMismatch) {
        input.setCustomValidity('Enter a valid email address');
    } else if (input.validity.valueMissing) {
        input.setCustomValidity('Email is required');
    } else {
        input.setCustomValidity('');
    }
});
// Clear on input so valid state resets
input.addEventListener('input', () => input.setCustomValidity(''));
```

### 3. Schema for cross-field & async

```ts
const schema = z
    .object({
        email: z.string().email(),
        password: z.string().min(8),
        confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, {
        message: "Passwords don't match",
        path: ['confirm'],
    })
    .refine(
        async (d) => {
            const exists = await checkEmailExists(d.email);
            return !exists;
        },
        { message: 'Email already taken', path: ['email'] },
    );
```

### 4. Server errors → field mapping

```ts
try {
    await submitForm(data);
} catch (err) {
    if (err.fieldErrors) {
        // err.fieldErrors = { email: 'taken', password: 'weak' }
        for (const [field, msg] of Object.entries(err.fieldErrors)) {
            form.setError(field, { message: msg, type: 'server' });
        }
    } else {
        form.setError('root', { message: err.message, type: 'server' });
    }
}
```

### 5. Timing

| When                              | What                                                        |
| --------------------------------- | ----------------------------------------------------------- |
| **onBlur**                        | Per-field native + schema (fast feedback, not while typing) |
| **onChange (after first submit)** | Re-validate that field                                      |
| **onSubmit**                      | Full schema + native + server                               |

**Never validate on every keystroke** — mid-typing errors are noise.

## Async validation UX

- Show pending state on field (spinner, in-flight submit guard — keep the
  submit enabled, see `skills/forms/patterns.md`).
- Debounce 300ms for async checks (email uniqueness).
- Cancel previous request on new input (AbortController).
- Show inline "checking…" then success/error.

```ts
const validateEmail = async (email: string, signal: AbortSignal) => {
    const res = await fetch(`/api/check-email?email=${encodeURIComponent(email)}`, { signal });
    return res.json();
};

// In component
useEffect(() => {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => {
        validateEmail(email, ctrl.signal).then(handleResult);
    }, 300);
    return () => {
        clearTimeout(timeout);
        ctrl.abort();
    };
}, [email]);
```

## Cross-field patterns

| Rule                  | Pattern                                                      |
| --------------------- | ------------------------------------------------------------ |
| Password === confirm  | `refine(d => d.pwd === d.confirm, { path: ['confirm'] })`    |
| End date ≥ start date | `refine(d => d.end >= d.start, { path: ['end'] })`           |
| At least one checkbox | `refine(d => d.options.some(v => v), { path: ['options'] })` |
| Sum = 100%            | `refine(d => d.values.reduce((a,b)=>a+b,0) === 100)`         |

## Server as authority

- Client validates for UX; server validates for security.
- Server returns 422 with `{ fieldErrors: { field: 'message' }, formError: '...' }`.
- Client maps `fieldErrors` to fields, `formError` to top summary.
- Never trust client validation as the security gate.

## Checkpoints

- [ ] Native attributes cover required, type, min/max/length, pattern.
- [ ] Constraint API provides custom messages; cleared on input.
- [ ] Schema handles cross-field, complex types, async.
- [ ] Async validation debounced, cancellable, shows pending state.
- [ ] Server errors map to fields + top summary.
- [ ] Validation timing: blur → change (post-submit) → submit.
- [ ] No validation on every keystroke.

## Done-when

- Validation layers each do their job; no layer duplicates another; UX is fast and accessible.
