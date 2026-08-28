# /create-form

Build a typed, validated form with submission states and accessible errors.

## Behavior

- Load **triggers/react.yaml** + **triggers/ui.yaml** (rules `ui/forms.md`, ui).
- Apply form standards: `standards/ui/ui.md` or `standards/accessibility/accessibility.md`.
- Use the form skill `skills/react/create-form.md`.
- Structure: typed values/values model, zod or equivalent validation, controlled
  submission state (idle/submitting/error/success), accessible error summary.
- Do not clear fields on unrelated re-render; errors use `role="alert"` with
  `aria-invalid`; label every control.
- Validate client-side for UX, server-side for security.

## Activated by

- `/create-form` command; triggers: `react.yaml`, `forms.yaml`.

## Resources

- Skill: `skills/react/create-form.md`
- Rules: `rules/ui/forms.md`, `rules/frontend/error-handling.md`
- Standards: `standards/react/react.md`, `standards/accessibility/accessibility.md`
- Examples: earlier `examples/react-form` (v1.0 tree).

## Done-when

- Typed + validated + accessible + submission states handled + verified.
