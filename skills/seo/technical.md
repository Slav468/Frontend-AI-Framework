---
name: Technical SEO
description: Make pages crawlable, renderable, and understandable by search engines — metadata, structured data, sitemap/robots, canonicals, mobile-friendly, JavaScript
SEO.
tier: extended
tags:
  - seo
---

# Technical SEO

Search engines are headless users: they fetch HTML, follow links, and parse structured data. If a crawler can't reach, render, or understand a page, it won't rank — no
matter how good the content.

## When To Use

- New public pages or routes.
- Changes to rendering strategy, metadata, or URL structure.
- SEO issues: duplicate titles, wrong canonical, missing sitemap/robots, client-only rendered content.

## Rules

### Crawlability and indexability

- **robots.txt exists and is correct:** blocks staging/preview environments; does not accidentally block public pages or critical assets (CSS/JS needed for rendering).
- **Sitemap.xml lists public URLs only:** no noindex pages, no duplicates, no param variants unless canonicalized.
- **Noindex is intentional:** staging, search-result pages, and parametric duplicates carry `noindex`; public ranking pages do not.
- **Canonical tags self-referential:** every page has `rel="canonical"` pointing to itself (or the preferred version); paginated lists (`/blog?page=2`) keep their own
  canonical, not all pointing to page 1.

### Renderability (JavaScript SEO)

- **SEO-critical content in server-rendered HTML:** curl the page and see the text. Content behind `'use client'` + client-side fetch is invisible to crawlers that don't
  execute JS — a defect. Keep it in server components.
- **No JS-only redirects:** use 301/302 server redirects, not `location.href`.
- **Internal links are real `<a href>`:** crawlers follow anchor links, not click handlers or `onClick` navigation.
- **Lazy-loaded content is still reachable:** images and content behind intersection observers must be in the DOM or server-rendered, not purely client-injected.

### Metadata

- **Unique title + description per route:** no duplicates, no template fallbacks leaking to production.
- **One `<h1>` per page; heading hierarchy logical** (no skipped levels: `<h1>` → `<h3>` is a finding).
- **Descriptive link text:** "read more" without context is a finding; use anchor text that makes sense out of context.
- **metadataBase set** so OG/Twitter URLs resolve absolutely.

### Structured data (JSON-LD)

- **Valid JSON-LD** for the page type (Article, Product, BreadcrumbList, Organization, FAQPage) where the project uses it.
- **Mark up only what's visible:** never structured data for content not rendered on the page.
- **Validate** with the Rich Results Test before shipping.

### Media and URLs

- **Alt text on all informative images:** decorative images get `alt=""`; functional images (buttons) describe the action.
- **URL structure:** readable, hyphen-separated, lowercase; avoid unnecessary query parameters for content URLs.
- **Core Web Vitals are a ranking factor:** LCP, INP, CLS affect page experience — performance work is SEO work.

## Examples

### Bad — client-only content, bare array JSON

```tsx
// NEVER DO THIS — crawler sees an empty shell
export default function Page() {
    const [data, setData] = useState(null);
    useEffect(() => {
        fetch('/api/data').then(setData);
    }, []);
    return <div>{data?.title}</div>;
}
```

### Good — server component

```tsx
// Crawler sees rendered HTML immediately
export default async function Page() {
    const data = await db.getContent(); // server-side
    return <h1>{data.title}</h1>;
}
```

### Bad — no canonical, noindex by accident

```tsx
// Missing canonical; robots.txt blocks /app (the whole app)
```

### Good — canonical + sitemap entry

```tsx
export const metadata = {
    title: 'Product Name · Store',
    alternates: { canonical: 'https://store.example.com/products/slug' },
};

// sitemap.ts includes this URL; robots.txt allows /app
```

## Checkpoints

- [ ] `curl` the changed route: title, description, canonical, and content visible in HTML.
- [ ] robots.txt allows public pages and rendering assets; blocks staging/preview.
- [ ] Sitemap includes new routes; noindex pages excluded.
- [ ] Canonical set and self-referential on canonical pages.
- [ ] Internal links are `<a href>`, not click handlers.
- [ ] Structured data valid and matches visible content.
- [ ] Alt text on informative images.
- [ ] LCP/INP/CLS within thresholds (page experience ranking factor).

## Done-when

- The route is crawlable, renderable, and indexable; metadata and structured data validated in built HTML (not dev-server output).

## See also

- `skills/nextjs/seo.md` — Next.js metadata API implementation.
- `skills/nextjs/metadata.md` — per-route title/description/canonical.
- `skills/quality/seo-review.md` — review changes for SEO impact.
