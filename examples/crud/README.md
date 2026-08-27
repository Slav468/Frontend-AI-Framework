# Example: CRUD

Reference pattern for create/read/update/delete resource management.

## Suggested Structure

- `features/<resource>/components/` — List, DetailView, Form (shared for create/edit).
- `features/<resource>/api/` — typed CRUD endpoints.
- `features/<resource>/hooks/` — `use<Resource>List`, `use<Resource>Mutation`.

## Key Patterns to Follow

- One shared form component for both create and edit, driven by an optional initial value.
- Optimistic updates (React 19 `useOptimistic`) for a snappy feel, with rollback on failure.
- Confirmation required before delete (`rules/ui/uiux.md` — forgiveness principle).

## Related

- See `workflows/feature-development.md` and the relevant `skills/` files for step-by-step guidance when building this.
