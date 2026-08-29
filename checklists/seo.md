# Checklist: SEO

On-page SEO checklist for public-facing pages. Verify against the built
HTML (`curl`), not dev-server output
(details: `standards/seo/seo.md`, `skills/quality/seo-review`).

## Indexing

- [ ] Pages that should rank are indexable; staging/preview and
      search/param duplicates are noindexed — per environment.
- [ ] Canonical URL set and self-referential on canonical pages; moved
      pages 301-redirect (server-side, not JS).
- [ ] Sitemap includes new routes; robots.txt doesn't block them.

## Content & metadata

- [ ] Unique title and meta description per page — no template fallbacks.
- [ ] One `<h1>`, heading hierarchy without skipped levels.
- [ ] Content-critical text present in server-rendered HTML — visible via
      curl with JS disabled.
- [ ] Internal links are real `<a href>` anchors with descriptive text;
      Open Graph/Twitter cards render a correct preview.

## Structured data & performance

- [ ] JSON-LD present and valid for the page type where the project uses it.
- [ ] LCP element prioritized; images sized with alt text; CLS ~0 —
      Core Web Vitals are a ranking input.
