---
name: Seo
description: Implement Next.js SEO — metadata API, structured data, canonicals, sitemap/robots and social previews — with content-driven, index-safe rendering.
tags:
    - nextjs
tier: extended
---

# Seo

Make the route discoverable, shareable and correctly indexed using Next.js
metadata APIs — no hand-written `<head>` tags.

## When To Use

- New/changed public pages: titles, descriptions, Open Graph, canonicals.
- SEO issues: duplicate titles, wrong canonical, missing sitemap/robots,
  broken social previews.

## Metadata (App Router)

- `export const metadata` (static) or `generateMetadata` (dynamic, data-driven)
  in `layout.tsx`/`page.tsx` — never manual `<head>` tags alongside it.
- Per-page `title` + `description` from real content; layout provides
  `title.template` (`"%s · Site"`) so pages can't produce duplicate titles.
- `metadataBase` set once in root layout, so OG/Twitter URLs resolve
  absolutely; missing `metadataBase` is a common silent social-preview bug.
- Canonicals: `alternates.canonical` per page; paginated lists get their own
  canonical (`/blog?page=2`), not all pointing to page 1.

## Structured data & assets

- JSON-LD (`Product`, `Article`, `BreadcrumbList`, `Organization`) rendered in
  the page matching its real content — never mark up what isn't visible.
- `sitemap.ts` and `robots.ts` generated from routes/data, not hand-listed;
  verify `noindex` pages are absent from the sitemap.

## Index-safety

- Content must be server-rendered: SEO-critical text behind `'use client'` +
  client-side fetch is a defect. Keep it in server components.
- No blocked-by-auth or redirect loops for crawlers; check `next.config`
  redirects don't chain.

## Checkpoints

- Unique title/description per page; template + `metadataBase` + canonical set.
- OG/Twitter images exist and resolve; JSON-LD matches visible content.
- Sitemap/robots correct; noindex respected on private routes.

## Done-when

- Metadata validated (view-source + a social preview debugger), sitemap and
  robots served correctly, no client-only rendering of SEO-critical content.
