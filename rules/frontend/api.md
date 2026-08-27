# API/Data-Fetching Rules

How frontend code should talk to backends.

## Client Structure

- Centralize API calls in a dedicated service/client layer — components never call `fetch` directly.
- Type request/response shapes explicitly; don't pass around untyped `any` API responses.

## Error Handling

- Distinguish network errors, 4xx (client/validation) errors, and 5xx (server) errors, and handle each meaningfully in the UI.
- Always show a loading and an error state for async data — never leave a blank screen on failure.

## Caching/Revalidation

- Use a data-fetching library (React Query/SWR/Next's fetch cache) rather than hand-rolled `useEffect` fetching, when the project already includes one.
- Invalidate/refetch cached data after mutations that affect it.
