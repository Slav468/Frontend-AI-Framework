---
name: programmatic-seo
description: Build SEO pages at scale using templates and structured data — for directories, comparisons, location pages, and product catalogs.
tier: extended
tags:
    - seo
    - programmatic-seo
    - scaled-content
    - templates
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT create thin content — every page needs unique, valuable text.'
    - 'Do NOT ignore crawl budget — too many low-quality pages harm overall SEO.'
    - 'Do NOT skip canonical tags — prevent duplicate content issues.'
    - 'Do NOT forget internal linking — programmatic pages need link equity flow.'
examples:
    - label: 'Location pages'
      input: 'Create pages for plumbing services in 100 cities'
      output: 'Template with unique city-specific content (local stats, landmarks, regulations), schema for LocalBusiness, internal links to service pages, canonical tags'
---

# Programmatic SEO

Build SEO pages at scale using templates and structured data. For directories, comparisons, location pages, product catalogs, and any content that follows a repeatable pattern.

## When To Use

- Location-based pages (services in 100+ cities)
- Comparison pages (product A vs B, X vs Y)
- Directory pages (listings, databases, catalogs)
- Product catalog pages (thousands of SKUs)
- Any content where 90% is template and 10% is data-driven

## When NOT To Use

- Unique, editorial content — every page needs human writing
- Sites with thin content problems — programmatic SEO amplifies issues
- New sites with no authority — build content and links first
- Low-volume keywords — not worth the engineering effort

## Method

### Step 1: Validate the Opportunity

Before building, confirm:

- **Search volume** — target keywords have meaningful monthly searches
- **Competition** — you can realistically rank for these terms
- **Intent** — searchers want what you're offering (not just information)
- **Conversion path** — visitors can take a meaningful action on the page

### Step 2: Design the Data Model

What makes each page unique?

- **Primary key** — city, product ID, comparison pair
- **Unique text** — description, use cases, local specifics
- **Structured data** — schema for the entity type
- **Images** — relevant, unique where possible
- **Internal links** — connect to related pages

### Step 3: Build the Template

Create a reusable page template:

- **SEO foundation** — title, meta description, H1, canonical
- **Structured data** — JSON-LD for the entity type
- **Unique content zones** — where data fills in
- **Internal linking** — related pages, category pages
- **Conversion elements** — CTA, form, next step

### Step 4: Generate Pages

Create pages from data:

- **Static generation** — build at deploy time (preferred for SEO)
- **Server-side rendering** — generate on request
- **Dynamic rendering** — serve static to bots, dynamic to users

### Step 5: Prevent Thin Content

Every page needs unique value:

- **Minimum unique text** — 200+ words per page
- **Unique title/meta** — not duplicates
- **Unique H1** — reflects the specific entity
- **Unique images** — or at least unique alt text
- **Unique internal links** — different related pages per page

### Step 6: Manage Crawl Budget

Too many low-quality pages harm SEO:

- **XML sitemap** — only submit quality pages
- **Robots.txt** — block low-value patterns if needed
- **Canonical tags** — prevent duplicate content
- **Pagination** — rel=next/prev for paginated lists
- **Noindex** — thin or duplicate pages

## Checkpoints

- [ ] Keyword opportunity validated — search volume and competition
- [ ] Data model defined — what makes each page unique
- [ ] Page template built with SEO foundation
- [ ] Schema markup implemented per entity type
- [ ] Minimum unique content per page (200+ words)
- [ ] Internal linking strategy implemented
- [ ] Crawl budget managed — sitemap, robots.txt, canonicals
- [ ] No thin or duplicate pages indexed

## Done-when

- Programmatic pages generated and indexed
- Each page has unique, valuable content
- Pages rank for target long-tail keywords
- Crawl budget is managed (no thin content issues)
- Conversion elements present on each page

## See also

- `seo/seo-audit.md` — technical foundation
- `seo/schema.md` — structured data for entities
- `seo/site-architecture.md` — internal linking and site structure
- `seo/technical.md` — crawl budget and indexation
- `nextjs/app-router-patterns.md` — static generation in Next.js
