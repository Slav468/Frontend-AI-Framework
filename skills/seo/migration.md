---
name: SEO Migration & Redesign
description: >-
    Preserve search visibility during a site migration, redesign, or URL restructure
    — URL mapping, 301 redirects, sitemap updates, and post-migration monitoring.
tags:
    - seo
    - migration
tier: extended
---

# SEO Migration & Redesign

Technical SEO gets a page crawled; a migration done wrong gets it de-indexed.
Changing URLs, domains, or platforms without a redirect map throws away ranking
signals and sends users to 404s. The redirect map is built _before_ any change
goes live, not after traffic drops.

## When To Use

- Changing URL structure, domain, or platform (e.g. to Next.js).
- Removing or consolidating pages.
- A redesign that alters page titles, headings, or internal link structure.

## When NOT To Use

- Routine content publishing — use `skills/seo/content.md`.
- Technical issues on an existing stable site — use `skills/seo/technical.md`.

## Method

### 1. Map old URLs to new URLs

Build a complete source → target redirect map before any change goes live.
Include every page that has backlinks, organic traffic, or is linked from
sitemaps and navigation.

### 2. Implement 301 redirects

Use server-side 301 redirects (never 302, never JavaScript `location.href`)
for every moved page. Map 404s to the nearest relevant page, not the homepage.

### 3. Update sitemap and robots

Regenerate `sitemap.xml` with the new URLs. Ensure `robots.txt` allows crawling
of the new site and does not block rendering assets (CSS/JS needed for
rendering).

### 4. Preserve on-page SEO

Carry over title tags, meta descriptions, canonical tags, and structured data
to the new pages. Do not let a redesign strip metadata that was ranking.

### 5. Monitor after launch

Track crawl errors, indexing coverage, and organic traffic for 30 days after
launch. Fix 404s and redirect chains quickly — a spike in crawl errors means
the redirect map is incomplete.

### Example redirect map (Next.js)

```js
// next.config.js
async redirects() {
  return [
    { source: '/old-page', destination: '/new-page', permanent: true },
    { source: '/products/:id', destination: '/shop/:id', permanent: true },
  ];
}
```

## Checkpoints

- Every old public URL has a 301 to its new equivalent — not a 404, not the homepage.
- Redirect map covers all pages with backlinks or organic traffic.
- `sitemap.xml` reflects new URLs; `robots.txt` allows crawling and rendering assets.
- Title, description, canonical, and structured data preserved on migrated pages.
- 30-day post-migration monitoring shows no crawl-error spike or traffic loss.

## Done-when

- The migration is live with full redirect coverage, sitemap / robots updated,
  and 30-day monitoring confirms no SEO regression.

## See also

- `skills/seo/technical.md` — crawlability, canonicals, structured data on stable sites.
- `skills/seo/content.md` — content optimization after migration.
- `skills/nextjs/seo.md` — Next.js redirects and metadata implementation.
