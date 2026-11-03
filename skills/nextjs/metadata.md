---
name: Metadata
description: Define per-route metadata (title, description, OG/Twitter, canonical, robots) via the Metadata API — unique per page, generated from real data, verified in
the built HTML.
tags:
  - nextjs
  - seo
tier: extended
---

# Metadata

Every route needs its own title/description/social cards. The Metadata API
makes this mechanical — use it instead of hand-rolled `<head>` tags.

## When To Use

- A new page/route is added, or social previews/canonicals are wrong.

## Method

1. **Static where possible, dynamic where data-driven**: `export const
   metadata` for fixed pages; `generateMetadata` for entity pages, pulling
   the same data the page uses (one fetch — Next dedupes). Title templates
   (`%s | Site`) in the root layout; every child gets a real title, never
   the template default.

2. **Canonical URLs**: set `alternates.canonical` on pages reachable via
   multiple paths/params; pagination gets its own canonical, not the list's.
3. **Social cards**: OG + Twitter with real content (`snippets/nextjs/generate-metadata.ts`).
   Images need absolute URLs and the right dimensions — a broken preview card
   is how most "SEO work" is judged by humans.
4. **Robots per environment**: `robots: { index: false }` on previews/staging
   (`metadataBase` differing per env); noindex on search results and
   duplicated parametric views.
5. **Verify in the build, not dev**: `curl` the deployed page and check the
   rendered `<head>` — dev overlays and missing `metadataBase` hide these
   bugs until production.
6. **Dynamic metadata ships with dynamic routes**: `generateMetadata`
   re-runs its fetches per request — reuse the page's cached fetch (shared
   promise/`React.cache`) instead of doubling the data cost, and cover
   not-found params (missing entity → metadata must not 500 the render).

## Checkpoints

- Unique title + description per route; no template fallbacks leaking.
- Canonical, OG/Twitter, robots set deliberately per route type.
- `generateMetadata` shares the page's fetch; unknown params render
  fallback metadata, not an error.

## Done-when

- Built HTML of each route type shows correct meta tags, and a social
  preview (or validator) renders the intended card.
