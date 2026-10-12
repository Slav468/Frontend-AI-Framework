---
name: Skill: Create Pagination
description: Create Pagination — hands-on reference with concrete steps, evidence-first checks and a finish checklist.

---

# Skill: Create Pagination

## When to Use

- A list/table needs paginated (or infinite-scroll) navigation.

## Steps

- Decide page-based vs infinite-scroll based on the existing UX pattern in the app.
- For page-based: expose current page, total pages, and next/prev controls; disable controls at the boundaries.
- Sync the current page to the URL (query param) so it's shareable/bookmarkable, unless there's a reason not to.
- For infinite scroll: use an intersection observer to trigger the next fetch, with a loading indicator at the bottom.

## Checklist Before Finishing

- Boundary controls (first/prev/next/last) are disabled correctly at the edges.
- Page state survives a refresh if synced to the URL.
- Loading state shown while fetching the next page.
