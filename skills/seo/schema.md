---
name: schema
description: Implement structured data (schema.org JSON-LD) for rich results — articles, products, FAQs, how-tos, local business, events, and more. Never report missing schema from static fetches.
tier: extended
tags:
    - seo
    - schema
    - structured-data
    - json-ld
    - rich-results
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,html,json}'
alwaysApply: false
anti-patterns:
    - "Do NOT report 'no schema found' based on web_fetch or curl — JS-injected JSON-LD is invisible."
    - "Do NOT use schema that doesn't match visible content — misleading markup."
    - 'Do NOT ignore validation — invalid schema is ignored by search engines.'
    - 'Do NOT use multiple conflicting schemas on one page.'
examples:
    - label: 'Product schema'
      input: 'Add structured data to product pages'
      output: 'Implemented Product schema with name, price, availability, review ratings, and offers. Validated with Rich Results Test. Verified via browser tool DOM inspection.'
---

# Schema Markup (Structured Data)

Implement structured data (schema.org JSON-LD) for rich results — articles, products, FAQs, how-tos, local business, events, and more.
Never report missing schema based on static fetches — JS-injected JSON-LD is invisible to curl and web_fetch.

## When To Use

- Adding structured data to pages for rich results
- Products, articles, recipes, events, local business
- FAQ pages, how-to guides, breadcrumb navigation
- Organization, person, review, rating markup
- Any content that benefits from enhanced search appearance

## When NOT To Use

- Detecting whether schema exists — use the browser tool or Rich Results Test
- Content that doesn't match any schema type
- Pages that shouldn't appear in search results (noindex pages)
- Replacing actual content — schema supplements, doesn't substitute

## Method

### Step 1: Choose the Right Schema Types

Common schema types:

| Type             | Use For               | Required Properties                  |
| ---------------- | --------------------- | ------------------------------------ |
| `Article`        | Blog posts, news      | headline, author, datePublished      |
| `Product`        | E-commerce items      | name, image, description, offers     |
| `FAQPage`        | Question/answer pages | mainEntity (Question/Answer pairs)   |
| `HowTo`          | Step-by-step guides   | name, step (HowToStep items)         |
| `LocalBusiness`  | Physical locations    | name, address, phone, openingHours   |
| `Organization`   | Companies             | name, logo, url, sameAs              |
| `BreadcrumbList` | Navigation hierarchy  | itemListElement                      |
| `Review`         | Ratings and reviews   | reviewRating, author, itemReviewed   |
| `Event`          | Events, webinars      | name, startDate, location, organizer |

### Step 2: Implement JSON-LD

Add schema in the `<head>` or body:

```html
<script type="application/ld+json">
    {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": "Product Name",
        "image": "https://example.com/product.jpg",
        "description": "Product description",
        "brand": {
            "@type": "Brand",
            "name": "Brand Name"
        },
        "offers": {
            "@type": "Offer",
            "price": "29.99",
            "priceCurrency": "USD",
            "availability": "https://schema.org/InStock"
        }
    }
</script>
```

### Step 3: Validate Schema

**Never** use `web_fetch` or `curl` to check for schema — they strip `<script>` tags:

1. **Browser tool** — run `document.querySelectorAll('script[type="application/ld+json"]')`
2. **Google Rich Results Test** [Google Rich Results Test](https://search.google.com/test/rich-results)
3. **Schema Validator** [Schema Validator](https://validator.schema.org/)

### Step 4: Match Schema to Content

Schema must match what's visible on the page:

- Don't mark up content that isn't visible to users
- Prices in schema must match displayed prices
- Review ratings must reflect actual reviews
- Don't use `Product` schema on a blog post

### Step 5: Monitor Rich Results

Track schema performance:

- **Search Console** — Enhancements report shows valid/invalid schema
- **Rich results** — monitor appearance in search results
- **Click-through rates** — rich results typically improve CTR
- **Errors** — fix validation errors promptly

## Checkpoints

- [ ] Schema type matches the content on the page
- [ ] Required properties are present for each schema type
- [ ] Schema validated with Rich Results Test or Schema Validator
- [ ] No misleading or false information in schema
- [ ] Prices, ratings, availability match visible content
- [ ] Browser tool confirms schema is present (not web_fetch/curl)

## Done-when

- Schema markup implemented for all relevant content types
- Schema validated with no errors
- Rich results appearing in search (where applicable)
- Schema data matches visible page content

## See also

- `seo/seo-audit.md` — audit existing schema
- `seo/ai-seo.md` — AI search optimization (schema is critical for AI)
- `seo/technical.md` — technical SEO foundation
- `seo/content.md` — content that schema describes
- `nextjs/metadata.md` — Next.js metadata and structured data
