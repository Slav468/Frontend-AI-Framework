---
name: schema
description: Implement schema.org JSON-LD structured data for rich results — required vs recommended properties per type, @graph for combining types, validation with JS-rendering tools, and per-stack implementation (static, Next.js, CMS).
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
  - "Do NOT report 'no schema found' from web_fetch or curl — many CMS plugins inject JSON-LD via JavaScript that static fetches strip; use the browser tool or Rich Results Test."
  - "Do NOT mark up content that is not visible on the page — prices, ratings, and availability in schema must match what users see."
  - "Do NOT skip validation — invalid values (non-ISO dates, unqualified URLs, wrong enumerations) make Google ignore the markup."
  - "Do NOT leave stale schema behind — markup must be updated when the page content changes."
examples:
  - label: 'Product schema'
    input: 'Add structured data to product pages'
    output: 'JSON-LD with name, image, offers (price + availability), sku, brand, aggregateRating; combined with Organization and BreadcrumbList via @graph; validated in Rich Results Test and confirmed via browser DOM inspection.'
---

# Schema Markup (Structured Data)

schema.org JSON-LD that helps search engines and AI systems understand content
and unlock rich results. JSON-LD in the `<head>` or at the end of `<body>` is
the Google-recommended format — easier to implement and maintain than
microdata or RDFa.

## When To Use

- Adding or fixing markup for articles, products, FAQs, how-tos, local business,
  events, breadcrumbs, organizations.
- Targeting a specific rich result (stars, FAQ accordion, price, knowledge panel).
- Auditing existing schema errors reported in Search Console Enhancements.

## When NOT To Use

- Detecting whether schema already exists on a live page — that is a rendering
  question, see the validation step below.
- Content that matches no schema type — forcing markup misleads crawlers.
- noindex pages — schema there serves nothing.
- Broad on-page audit work — use `skills/seo/seo-audit.md`.

## Method

1. **Pick the right types and know required vs recommended:**

   | Type                | Use for              | Required                                   | Recommended                       |
   | ------------------- | -------------------- | ------------------------------------------ | --------------------------------- |
   | `Organization`      | Company pages        | name, url                                  | logo, sameAs, contactPoint        |
   | `WebSite`           | Homepage             | name, url                                  | (search box eligibility)          |
   | `Article`           | Blog/news            | headline, image, datePublished, author     | dateModified, publisher, description |
   | `Product`           | Product pages        | name, image, offers                        | sku, brand, aggregateRating, review |
   | `SoftwareApplication`| SaaS/app pages      | name, offers                               | aggregateRating                   |
   | `FAQPage`           | Q&A content          | mainEntity (Question/Answer array)         | —                                 |
   | `HowTo`             | Tutorials            | name, step (HowToStep)                     | image, total time                 |
   | `BreadcrumbList`    | Any breadcrumbs      | itemListElement (position, name, item)     | —                                 |
   | `LocalBusiness`     | Local pages          | name, address                              | phone, openingHours, geo          |
   | `Event`             | Events, webinars     | name, startDate, location                  | organizer, offers                 |

2. **Combine multiple types on one page with `@graph`** instead of separate
   conflicting blocks:

   ```json
   {
     "@context": "https://schema.org",
     "@graph": [
       { "@type": "Organization" },
       { "@type": "WebSite" },
       { "@type": "BreadcrumbList" }
     ]
   }
   ```

3. **Match implementation to the stack.** Static sites: JSON-LD directly in the
   template via reusable partials. React/Next.js: a schema component that
   serializes data to JSON-LD and renders server-side (see
   `skills/nextjs/seo.md` and `skills/nextjs/metadata.md`). CMS: plugin output
   (Yoast, Rank Math, Schema Pro) or custom fields mapped to markup.
4. **Keep values valid:** ISO 8601 dates, fully qualified URLs, exact
   enumeration values (e.g. `https://schema.org/InStock`).
5. **Validate with JS-rendering tools — never a static fetch:**

   1. Browser tool: run
      `document.querySelectorAll('script[type="application/ld+json"]')` on the
      rendered page.
   2. Google Rich Results Test (renders JavaScript):
      `<https://search.google.com/test/rich-results>`
   3. Schema.org validator: `<https://validator.schema.org/>`

   Plugins like AIOSEO, Yoast, and RankMath often inject JSON-LD client-side —
   `web_fetch`/`curl` output strips `<script>` tags and cannot see it. Reporting
   "no schema found" from a static fetch is a false audit finding.
6. **Monitor rich results:** Search Console Enhancements reports for valid/invalid
   counts, fix errors promptly, and track CTR impact of earned rich results.

## Checkpoints

- [ ] Schema types match the actual page content — nothing marked up that is invisible.
- [ ] Required properties present for every type used; recommended ones added where data exists.
- [ ] Dates ISO 8601, URLs fully qualified, enumerations exact.
- [ ] Multiple types combined via `@graph`, no conflicting duplicates.
- [ ] Validated in Rich Results Test or Schema Validator — zero errors.
- [ ] Presence confirmed via browser DOM inspection, not web_fetch/curl.
- [ ] Prices, ratings, availability match visible page content.
- [ ] Search Console Enhancements monitored; errors fixed promptly.

## Done-when

- Markup for all relevant content types is implemented, validated error-free, and
  verified on the rendered page.
- Rich results appear in search where eligible, and Enhancements reports show no
  regressions.
- Schema data stays in sync with visible content on every change.

## See also

- `skills/seo/seo-audit.md` — auditing existing schema site-wide.
- `skills/seo/ai-seo.md` — schema is the biggest lever for AI citations.
- `skills/seo/technical.md` — technical SEO foundation.
- `skills/nextjs/seo.md` — implementing structured data in Next.js.
