---
name: SEO Review
description: Review changes for SEO impact — indexability, renderability, metadata, structured data, crawl hygiene — from the crawler's point of view.
tier: extended
tags:
    - quality
    - seo
---

# Seo Review

Review like a crawler: can it reach the page, render the content, and
understand what it is?

## When To Use

- Changesets touching routes, metadata, rendering strategy, or content
  structure of public pages.

## What to check

- **Indexability**: pages that should rank aren't noindexed (or in robots.txt
  by accident); staging/preview environments are; canonicals correct and
  self-referential on canonical pages.
- **Renderability**: content-critical text present in server-rendered HTML
  (curl the page, not the browser); client-only rendering of primary content
  is a finding; internal links are real `<a href>`, not click handlers.
- **Metadata**: unique title/description per route, one `<h1>`, logical
  heading order (no skipped levels), descriptive link text ("read more" with
  no context is a finding).
- **Structured data**: JSON-LD present and valid for the page type
  (Article, Product, Breadcrumb) where the project uses it.
- **Media & perf**: images with alt text, sitemap includes new routes,
  LCP-relevant resources prioritized (perf is ranking).
- **Redirects & params**: moved pages 301 (not JS redirects), parametric
  duplicates (sort/filter) handled via canonical or robots.

## Report format

- `file:line` — finding — crawler/user impact — fix. Verify claims against
  the built HTML (`curl`), not dev-server output.

## Checkpoints

- Curl-test the changed route: content, meta, canonical visible in HTML.
- robots/sitemap/noindex state correct for every affected route + env.

## Done-when

- The changeset's SEO impact is reviewed from fetched production-like HTML,
  findings ranked by traffic impact, and fixes verified in the build.
