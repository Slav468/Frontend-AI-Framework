# Example: Dashboard

Reference pattern for a data-heavy dashboard: filters, charts, and tables working together over live/aggregated data.

## Suggested Structure

- `features/dashboard/components/` — widgets (charts, stat cards, tables).
- `features/dashboard/hooks/` — data-fetching + filter-state hooks.
- `features/dashboard/api/` — typed endpoints for aggregated data.

## Key Patterns to Follow

- Filter state lives in the URL (query params) so views are shareable/bookmarkable.
- Data is cached and revalidated per `skills/api/caching.md`, not refetched on every filter tweak naively.
- Large tables are paginated/virtualized (`skills/react/create-table.md`).
- Charts and tables show loading/empty/error states independently, not one blanket spinner for the whole page.

## Related

- See `workflows/feature-development.md` and the relevant `skills/` files for step-by-step guidance when building this.
