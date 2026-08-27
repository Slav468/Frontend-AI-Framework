# /create-component

Create a reusable, accessible, typed React component following the canonical
frontend rules and the matching skill.

## Behavior

1. Load the **react trigger** context: `triggers/react.yaml` (rules
   `frontend/react.md`, `frontend/hooks.md`; skills `react/create-component`).
2. Pull the component skill: `skills/react/create-component.md` (v0.5).
3. Apply accessibility + UI policies from `policies/` and `standards/ui/*`
   (v0.3) — semantic HTML, accessible states, responsive behavior.
4. Build the smallest coherent component:
   - explicit typed props (`interface`, native HTML attrs when wrapping);
   - `children` as `React.ReactNode`; no `any` without justification;
   - do not copy server data into local state (query owns the data).
5. Validate: type-check scope, lint/edit scope, a11y + responsive review.
6. Report files changed, decisions, and anything left open.

## Activated by
- This `/create-component` command.
- Trigger: `triggers/react.yaml` (when editing `*.tsx` / `*.jsx`).
- Persona: react-engineer or senior-frontend-engineer for non-trivial work.

## Resources
- Skill: `skills/react/create-component.md` (v0.5)
- Rules: `rules/frontend/react.md`, `rules/ui/accessibility.md`, `rules/ui/usability.md`
- Standards: `standards/react/component-design.md`, `standards/ui/*` (v0.3)
- Templates: `templates/react/react-component.md`

## Done-when
- Reuse + a11y + responsive met, verified, diff scoped, summary written.
