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

- Disable the submit button (or show a spinner) while a submission is in flight to prevent double-submits.
- Show a clear success state/confirmation after submission.
