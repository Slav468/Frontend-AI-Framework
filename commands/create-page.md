# /create-page

Implement a page with Next.js + SEO, accessibility and responsive guidance.

## Behavior

1. Load **nextjs trigger** (`triggers/nextjs.yaml`): rules `frontend/nextjs.md`;
   skills `nextjs/create-page`, `nextjs/create-server-component`,
   `nextjs/create-client-component`.
2. Apply standards: `standards/nextjs/*` (v0.3), incl. server/client components,
   data fetching, caching, SEO.
3. Follow the single workflow: Understand → Inspect → Plan → Execute → Validate.
4. Build the smallest page: typed route data, loading/empty/error states,
   semantic + accessible + responsive, metadata set.
5. Validate scope, a11y, responsive, SEO.
6. Report changed files and decisions.

## Activated by

- This command; plus `nextjs.yaml` when editing `app/**` / `pages/**`.

## Resources

- Skills: `nextjs/create-page.md`, `nextjs/create-server-component.md`
- Design: `ui/frontend-design` (distinctive aesthetic for public pages)
- Standards: `standards/nextjs/app-router.md`, `standards/nextjs/seo.md`, `standards/nextjs/data-fetching.md`
- Persona: nextjs-engineer

## Done-when

- Page works end-to-end, follows App Router conventions, verified, scoped diff.
