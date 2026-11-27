---
name: site-architecture
description: Plan page hierarchy, navigation, URL structure, and internal linking for a site — with site-type starting templates, hub-and-spoke linking rules, and deliverables (ASCII hierarchy, URL map, navigation spec, linking plan) that keep every important page within 3 clicks.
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
  - "Do NOT bury important pages 4+ clicks deep — if a nav dropdown holds 20+ items, add a hierarchy level instead of scrolling forever."
  - "Do NOT change URLs without 301 redirects — old URLs lose backlink equity and break for anyone who bookmarked or linked them."
  - "Do NOT create orphan pages — every page needs at least one inbound internal link, and breadcrumbs are free links on every page."
  - "Do NOT put dates or IDs in content URLs — /blog/2024/01/15/post or /product/12345 adds length without value; use slugs."
examples:
  - label: 'E-commerce restructure'
    input: 'Restructure an e-commerce site with 500 products'
    output: 'Hierarchy Home → Category → Subcategory → Product; URL /category/subcategory/product; breadcrumbs mirroring the URL path; hub-and-spoke links between related products; every product reachable in 3 clicks; 301 map for every changed URL.'
---

# Site Architecture for SEO

Design the structure users can navigate and crawlers can follow: page hierarchy,
navigation, URL patterns, and internal linking. Check
`context/product-marketing.md` first for audience and site goals when it exists.

## When To Use

- Planning a new site or restructuring an existing one ("what pages do I need?").
- Fixing orphan pages, deep crawl depth, or weak internal linking.
- Preparing a migration or redesign where URLs will change.
- Designing navigation, breadcrumbs, or URL conventions for a growing site.

## When NOT To Use

- XML sitemap submission and crawl-budget mechanics — that is
  `skills/seo/technical.md` territory.
- Content optimization on individual pages — use `skills/seo/content.md`.
- Link-building outreach (external links) — use `skills/seo/link-building.md`.
- Diagnosing indexation problems — use `skills/seo/seo-audit.md`.

## Method

1. **Gather context:** company, primary audiences, top site goals (conversions,
   SEO traffic, education, support); new site vs restructure (and if
   restructuring, what is broken and which URLs must survive via redirects);
   site type; inventory of existing/planned pages and the five most important.
2. **Start from the site type:**

   | Site type        | Depth   | Key sections                        | URL pattern                    |
   | ---------------- | ------- | ----------------------------------- | ------------------------------ |
   | SaaS marketing   | 2–3     | Home, Features, Pricing, Blog, Docs | `/features/name`, `/blog/slug` |
   | Content/blog     | 2–3     | Home, Blog, Categories, About       | `/blog/slug`                   |
   | E-commerce       | 3–4     | Home, Categories, Products, Cart    | `/category/subcategory/product`|
   | Documentation    | 3–4     | Home, Guides, API Reference         | `/docs/section/page`           |
   | Hybrid SaaS+content | 3–4  | Home, Product, Blog, Resources, Docs| `/product/feature`             |
   | Small business   | 1–2     | Home, Services, About, Contact      | `/services/name`               |

3. **Design the hierarchy.** L0 homepage, L1 primary sections (`/features`,
   `/blog`), L2 section pages (`/features/analytics`), L3+ detail pages. Go as
   flat as possible while keeping navigation clean — the 3-click rule applies to
   important pages; depth 4+ is acceptable only for large e-commerce/docs trees.
   Category pages are hubs, not dead ends.
4. **Design navigation.**
   - Header: 4–7 items max, ordered by priority, CTA button rightmost, logo to
     homepage; mega menus limited to 3–4 columns.
   - Footer columns: Product / Resources / Company / Legal.
   - Breadcrumbs below the header, mirroring the URL path exactly
     (`/features/analytics` → Home > Features > Analytics), every segment
     clickable except the current page.
5. **Define URL patterns per page type:** `/features/{name}`, `/blog/{slug}`,
   `/blog/category/{slug}`, `/customers/{slug}`, `/docs/{section}/{page}`,
   `/compare/{competitor}` or `/vs/{competitor}`, `/integrations/{name}`,
   `/templates/{slug}`, `/lp/{slug}` for campaign landing pages. Rules: lowercase,
   hyphens not underscores, one consistent trailing-slash policy, reflect the
   hierarchy, short but descriptive, no session IDs or query params for content.
6. **Wire internal linking.**
   - No orphan pages; descriptive anchors ("our analytics features", never
     "click here"); ~5–10 internal links per 1000 words; important pages get the
     most inbound links.
   - Hub-and-spoke for content: a comprehensive hub page, spokes that each link
     back to the hub and cross-link where relevant.
   - Related-content sections at page bottoms; cross-section links (feature page
     → case study, blog → product pages).
7. **Deliver the plan:** (a) full ASCII page hierarchy with URLs at each node,
   (b) Mermaid `graph TD` visual sitemap with subgraphs for nav zones where
   useful, (c) URL map table (page, URL, parent, nav location, priority),
   (d) navigation spec (header order, footer groups, breadcrumbs), (e) internal
   linking plan (hubs, spokes, orphan audit). Implement routes per
   `skills/nextjs/app-router-patterns.md` and breadcrumbs schema per
   `skills/seo/schema.md`.

## Checkpoints

- [ ] Site type and goals established before drawing hierarchy.
- [ ] Every important page reachable within 3 clicks of homepage.
- [ ] Header nav 4–7 items with rightmost CTA; footer grouped logically.
- [ ] Breadcrumbs mirror the URL hierarchy on all pages below home.
- [ ] URLs lowercase, hyphenated, hierarchical, no dates/IDs/query params.
- [ ] Every old URL has a 301 redirect map entry (`skills/seo/migration.md`).
- [ ] No orphan pages; anchors descriptive; hubs interlinked with spokes.
- [ ] Deliverables produced: ASCII tree, visual sitemap, URL map, nav spec, linking plan.

## Done-when

- The architecture plan is delivered with all five artifacts and matches the
  site type's depth guidance.
- Link equity flows homepage → categories → detail pages, with breadcrumbs and
  related-content links implemented site-wide.
- Sitemap lists all canonical indexable URLs and the structure holds for the
  planned expansion.

## See also

- `skills/seo/seo-audit.md` — auditing the architecture that exists today.
- `skills/seo/technical.md` — canonicals, redirects, robots.txt.
- `skills/seo/schema.md` — BreadcrumbList markup.
- `skills/seo/programmatic-seo.md` — templated page sets inside the hierarchy.
- `skills/nextjs/app-router-patterns.md` — route and layout implementation.
- `skills/marketing/content-strategy.md` — topic clusters that become sections.
