# SEO Standard

Verifiable search-engine visibility requirements for public routes.

## Requirements

1. **Metadata.** Every public page provides `<head>` metadata: unique title
   (≤ 60 chars, keyword-front-loaded), meta description (≤ 160 chars), canonical
   URL, `og:*` (title/description/image/type/url). In Next.js use the `metadata`
   export — never client-side.
2. **Structured content.** Use semantic elements: one `h1` per page, ordered
   headings, `nav`/`main`/`article` landmarks, descriptive link text. Where
   valuable (products, articles, events), add JSON-LD structured data
   (`Product`, `Article`, `BreadcrumbList`…).
3. **Technical SEO.** Public routes are indexable: no accidental `noindex`,
   working `robots.txt` and `sitemap.xml` (all canonical, no redirect chains).
   Server-render content meant to be indexed; avoid client-only rendering of the
   main content. Canonical on the trailing-slash convention the site uses.
4. **Performance as SEO.** Fast LCP for the indexed route (see
   `standards/performance/performance`). Images optimized and sized.
5. **Clean URLs.** Descriptive, lowercase, hyphenated slugs; parameters for
   filters rather than deep nesting.

## Verification

- Route audit: metadata present (title/description/canonical/og), one `h1`.
- `sitemap.xml` matches the live route inventory; `robots.txt` correct.
- Lighthouse SEO section ≥ 90 on key routes.

See `rules/ui/seo.md`, skills `nextjs/seo`, `nextjs/metadata`,
`standards/nextjs/nextjs`, checklist `seo.md`.
