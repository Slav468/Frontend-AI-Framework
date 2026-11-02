---
name: SEO Content Optimization
description: Optimize page content for search engines and users — keyword targeting, content structure, E-E-A-T signals, freshness, internal linking, and content audits.
tier: extended
tags:
    - seo
    - content
---

# SEO Content Optimization

Technical SEO gets a page crawled; content SEO gets it ranked. A page must target the right keyword, satisfy search intent, demonstrate E-E-A-T (Experience, Expertise,
Authoritativeness, Trustworthiness), and stay fresh — otherwise it won't hold position no matter how perfect the markup.

## When To Use

- Creating or rewriting public-facing content pages (blog, landing, product, category, docs).
- A page ranks but doesn't convert, or gets traffic with high bounce — intent mismatch.
- Content audits: stale, thin, or cannibalizing pages (multiple pages targeting the same keyword).
- Before publishing: confirm keyword, structure, and E-E-A-T signals are in place.

## Rules

### Keyword and intent

- **One primary keyword per page** — the page's title, H1, URL slug, and first paragraph all align on it. Secondary keywords support, never compete.
- **Match search intent:** informational → guide/how-to; commercial → comparison/review; transactional → product/category; navigational → brand page. Don't force a
  product page to answer a "how to" query.
- **Keyword in the right places:** title tag (`<title>`), H1, first 100 words, at least one H2, URL slug, image alt where natural. Never stuff — readability first.

### Content structure

- **H1 once per page; heading hierarchy without skips** (`<h1>` → `<h2>` → `<h3>`, never `<h1>` → `<h4>`).
- **Lead with value:** the answer or key takeaway appears above the fold, before secondary info and ads.
- **Scannable:** short paragraphs (2–4 sentences), bullet lists for steps/features, tables for comparisons, one idea per paragraph.
- **TL;DR or summary box** for long-form content (>800 words) — helps both users and featured snippets.

### E-E-A-T signals

- **Author byline + bio** on YMYL content (health, finance, legal) and blog posts — who wrote it and why they're qualified.
- **Cite sources** for statistics, claims, and third-party data; link to the original, not a secondary aggregator.
- **Update date visible** alongside publish date; show when content was last reviewed.
- **Expert review indicator** for YMYL: `reviewedBy` / fact-checker note where applicable.

### Freshness and maintenance

- **Content has a review cadence:** evergreen topics reviewed quarterly, fast-moving topics monthly.
- **Outdated claims, prices, or stats are updated or removed** — stale content loses rankings and trust.
- **Consolidate cannibalizing pages:** two pages targeting the same keyword → merge into one, 301 the other (or canonicalize).

### Internal linking

- **Every important page is reachable within 3 clicks** from the homepage or a section index.
- **Link from related content** using descriptive anchor text — never "click here" or "read more" alone.
- **No orphan pages:** every public page has at least one internal link pointing to it.

## Examples

### Bad — intent mismatch, thin content

```tsx
// Targets "how to choose running shoes" but the page is just a product list
export default function Page() {
    return (
        <>
            <h1>Buy Running Shoes</h1>
            <p>
                We sell shoes. <Link href='/products'>Shop now</Link>
            </p>
            <ProductGrid />
        </>
    );
}
```

### Good — intent-matched, structured

```tsx
export default function Page() {
    return (
        <>
            <h1>How to Choose Running Shoes: A 2026 Guide</h1>
            <p>
                The right running shoe depends on your foot type, running surface, and distance.
                Here's how to pick — and which models fit each case.
            </p>
            <h2>1. Determine your foot type</h2>
            {/* ... content ... */}
            <h2>2. Match shoe to surface</h2>
            {/* ... content ... */}
            <h2>Recommended models</h2>
            <ProductGrid />
        </>
    );
}
```

## Checkpoints

- [ ] Primary keyword chosen; title/H1/URL/first paragraph align on it.
- [ ] Search intent matches page type (informational/commercial/transactional/navigational).
- [ ] Heading hierarchy intact (no skipped levels, one H1).
- [ ] Key answer appears above the fold; content scannable (lists, short paragraphs).
- [ ] E-E-A-T: author byline/bio, sources cited, publish + update dates visible.
- [ ] Internal links: descriptive anchor text, no orphans, ≤3 clicks from homepage/section index.
- [ ] No keyword cannibalization with existing pages; duplicates merged or canonicalized.

## Done-when

- Content is keyword-targeted, intent-matched, E-E-A-T signaled, internally linked, and has a review cadence — verified against the live page, not just the draft.

## See also

- `skills/seo/technical.md` — crawlability, metadata, structured data, rendering.
- `skills/nextjs/seo.md` — Next.js metadata API implementation.
- `skills/nextjs/metadata.md` — per-route title/description/canonical.
- `skills/quality/seo-review.md` — review content changes for SEO impact.
