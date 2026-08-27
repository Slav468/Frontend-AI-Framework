# Checklist: Next.js

Next.js App Router specific checklist.

## Checklist

- Server Components by default; `'use client'` scoped as narrowly as possible.
- Metadata set per page/route.
- Caching intent explicit on every `fetch`.
- `loading.tsx`/`error.tsx` present for routes with data fetching.
- No secrets exposed via `NEXT_PUBLIC_` variables.
