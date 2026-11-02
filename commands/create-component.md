# /create-component

Create a reusable, accessible, typed React component following the canonical
frontend rules and the matching skill.

## Behavior

1. Run the pre-flight gate: `checklists/before-coding.md` (CONTRACT steps 1–4).
2. Load the **react trigger** context: `triggers/react.yaml` (rules
   `frontend/react.md`, `frontend/hooks.md`; skills `react/create-component`).
3. Pull the component skill: `skills/react/create-component.md` (v0.5).
4. Apply accessibility + UI policies from `policies/` and `standards/ui/*`
   (v0.3) — semantic HTML, accessible states, responsive behavior.
5. Build the smallest coherent component:
    - explicit typed props (`interface`, native HTML attrs when wrapping);
    - `children` as `React.ReactNode`; no `any` without justification;
    - do not copy server data into local state (query owns the data).
6. Validate: type-check scope, lint/edit scope, a11y + responsive review.
7. Report files changed, decisions, and anything left open.

## Activated by

- This `/create-component` command.
- Trigger: `triggers/react.yaml` (when editing `*.tsx` / `*.jsx`).
- Persona: react-engineer or senior-frontend-engineer for non-trivial work.

## Resources

- Skill: `skills/react/create-component.md` (v0.5)
- Rules: `rules/frontend/react.md`, `rules/ui/accessibility.md`, `rules/ui/usability.md`
- Standards: `standards/react/react.md`, `standards/ui/ui.md`
- Templates: `templates/react/react-component.md`

## Done-when

- Reuse + a11y + responsive met, verified, diff scoped, summary written.
