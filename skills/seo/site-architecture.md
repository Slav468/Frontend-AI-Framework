---
name: site-architecture
description: Design site structure for SEO — page hierarchy, navigation, URL structure, internal linking, and crawl depth. Make every page reachable within 3 clicks.
tier: extended
tags:
    - seo
    - site-architecture
    - information-architecture
    - internal-linking
    - url-structure
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,md,mdx,html}'
alwaysApply: false
anti-patterns:
    - 'Do NOT bury important pages more than 3 clicks from homepage.'
    - 'Do NOT use dynamic URLs with session IDs or tracking parameters.'
    - 'Do NOT create orphan pages — every page needs at least one internal link.'
    - 'Do NOT ignore breadcrumb navigation — helps users and bots understand hierarchy.'
examples:
    - label: 'E-commerce site structure'
      input: 'Restructure an e-commerce site with 500 products'
      output: 'Hierarchy: Home → Category → Subcategory → Product. URL: /category/subcategory/product. Breadcrumb navigation. Internal links from related products. Max 3 clicks to any product.'
---

# Site Architecture for SEO

Design site structure for SEO — page hierarchy, navigation, URL structure, internal linking, and crawl depth.
Make every important page reachable within 3 clicks from the homepage.

## When To Use

- Planning a new website or restructuring an existing one
- Improving crawlability and indexation
- Fixing orphan pages or deep crawl depth
- Preparing for a migration or redesign
- Internal linking strategy needs improvement

## When NOT To Use

- Content optimization on individual pages — use `seo/content.md`
- Technical SEO fixes (canonical, redirects, robots.txt) — use `seo/technical.md`
- Link building outreach — use `seo/link-building.md`

## Method

### Step 1: Map Current Architecture

Document the existing structure:

- **URL patterns** — how URLs are structured
- **Navigation** — main menu, footer, breadcrumbs
- **Internal linking** — which pages link to which
- **Crawl depth** — how many clicks from homepage to deepest page
- **Orphan pages** — pages with no internal links

### Step 2: Define Ideal Hierarchy

Design a logical structure:

```text
Homepage
├── Category 1
│   ├── Subcategory 1.1
│   │   └── Item pages
│   └── Subcategory 1.2
│       └── Item pages
├── Category 2
│   └── Item pages
├── About
├── Blog
│   ├── Topic A
│   └── Topic B
└── Contact
```

**Rules:**

- Every page within 3 clicks from homepage
- Logical grouping — related content together
- Category pages are hubs, not dead ends
- No more than 7 top-level navigation items

### Step 3: Design URL Structure

SEO-friendly URLs:

- **Descriptive** — `/services/web-design/` not `/p?id=123`
- **Hierarchical** — `/category/subcategory/item/`
- **Short** — under 60 characters when possible
- **Lowercase** — consistent casing
- **Hyphens** — not underscores or spaces
- **No session IDs** — or tracking parameters in URLs

### Step 4: Implement Internal Linking

Every page needs at least one internal link:

- **Navigation links** — main menu, footer
- **Contextual links** — within content, to related pages
- **Breadcrumbs** — show hierarchy, help bots understand structure
- **Related content** — "You might also like" sections
- **Anchor text** — descriptive, not "click here"

**Link equity flow:**

- Homepage → category pages (most authority)
- Category → item pages
- Item → related items, category
- Blog → relevant product/service pages

### Step 5: Add Breadcrumbs

Breadcrumb navigation:

- Shows the user's location in the hierarchy
- Helps search engines understand structure
- Appears in search results (rich snippet)
- Every page below homepage should have breadcrumbs

Structure: `Home > Category > Subcategory > Current Page`

### Step 6: Create XML Sitemap

- List all canonical, indexable URLs
- Submit to Google Search Console and Bing Webmaster Tools
- Update when pages are added or removed
- Split into multiple sitemaps if large (>50,000 URLs)

## Checkpoints

- [ ] Every page reachable within 3 clicks from homepage
- [ ] No orphan pages — every page has at least one internal link
- [ ] URL structure is descriptive and hierarchical
- [ ] Breadcrumb navigation on all pages below homepage
- [ ] Internal links use descriptive anchor text
- [ ] XML sitemap submitted to Search Console
- [ ] Category pages serve as hubs, not dead ends
- [ ] No duplicate content from URL variations

## Done-when

- Site hierarchy is logical and crawlable
- All important pages within 3 clicks of homepage
- Internal linking distributes link equity effectively
- Breadcrumbs implemented site-wide
- Sitemap submitted and indexed

## See also

- `seo/seo-audit.md` — audit current architecture
- `seo/technical.md` — canonical tags, redirects, robots.txt
- `seo/link-building.md` — external links that build authority
- `nextjs/app-router-patterns.md` — Next.js URL structure
- `marketing/marketing-plan.md` — site structure in marketing context
