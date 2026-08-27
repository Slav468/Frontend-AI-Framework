# Example: Admin Panel

Reference pattern for a permissioned back-office UI.

## Suggested Structure

- `features/admin/<resource>/` — per-resource management screens, similar to the CRUD pattern.
- `lib/permissions.ts` — centralized `can(user, action, resource)` authorization helper.

## Key Patterns to Follow

- Every action checks permissions both in the UI (hide/disable) and on the server (`skills/api/authorization.md`) — the server check is the real boundary.
- Destructive actions require confirmation and are logged/audited where relevant.
- Tables/lists handle large datasets via pagination, not loading everything at once.

## Related

- See `workflows/feature-development.md` and the relevant `skills/` files for step-by-step guidance when building this.
