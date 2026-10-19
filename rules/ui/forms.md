# Form Rules

Building forms that are usable and correct.

## Structure

- Every field has a visible label; placeholder text is a hint, never a replacement for a label.
- Group related fields with `fieldset`/`legend` where semantically appropriate.

## Validation

- Validate on blur/submit, not aggressively on every keystroke (except for things like password-strength meters).
- Show specific, actionable error messages next to the field they refer to, not just a generic banner.
- Preserve entered data when validation fails — never clear the form.

## Submission

- Prevent double submits with an in-flight guard: show progress on the button
  and ignore re-clicks while the request runs — the button stays enabled so the
  user can retry after an error (see `rules/ui/html.md`).
- Show a clear success state/confirmation after submission.
