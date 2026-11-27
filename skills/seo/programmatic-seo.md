---
name: programmatic-seo
description: Build SEO pages at scale from templates and data — pick the right playbook (templates, comparisons, locations, integrations, personas…), design a defensible data model, and avoid thin-content penalties with unique value per page.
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
  - "Do NOT swap variables in an identical template — every page needs unique value specific to that entity, or it is a doorway page."
  - "Do NOT over-generate pages with no search demand — aggregate volume, distribution, and trend must validate the pattern first."
  - "Do NOT split authority across subdomains — serve programmatic pages from subfolders (yoursite.com/templates/x/, not templates.yoursite.com)."
  - "Do NOT ignore keyword cannibalization — two pages targeting the same keyword split rankings; one pattern, one intent."
examples:
  - label: 'Location pages'
    input: 'Create pages for plumbing services in 100 cities'
    output: 'Locations playbook: /services/plumbing/{city} under the main domain, unique city content (local stats, regulations), LocalBusiness schema, hub-and-spoke links from a service hub, thin variations noindexed, sitemap split by page type.'
---

# Programmatic SEO

Build SEO-optimized pages at scale from templates and data: pages that rank,
genuinely answer the search intent, and stay clear of thin-content penalties.
The engineering is the easy part — defensibility of data and uniqueness per page
decide whether the set survives a Google update.

## When To Use

- Location pages ("service in 100+ cities"), comparisons ("X vs Y"), directories,
  integration pages ("A + B integration"), glossaries, template/example galleries.
- Any content that is ~90% pattern and ~10% data-driven.
- Keyword patterns with many unique combinations and real search demand.

## When NOT To Use

- Editorial content — each page needs human writing.
- Sites already flagged for thin content — pSEO amplifies the problem.
- New sites with no authority — build core content and links first.
- Auditing pages already live — use `skills/seo/seo-audit.md`.

## Method

1. **Validate the opportunity.** Identify the repeating keyword pattern, its
   variables, and how many unique combinations exist. Check aggregate volume,
   head-vs-tail distribution, trend direction, and who currently ranks. Confirm a
   conversion path exists on the page.
2. **Pick the playbook.**

   | Playbook    | Pattern                       | Example                    |
   | ----------- | ----------------------------- | -------------------------- |
   | Templates   | "[type] template"             | resume template            |
   | Curation    | "best [category]"             | best website builders      |
   | Conversions | "[X] to [Y]"                  | $10 USD to GBP             |
   | Comparisons | "[X] vs [Y]"                  | webflow vs wordpress       |
   | Examples    | "[type] examples"             | landing page examples      |
   | Locations   | "[service] in [location]"     | dentists in austin         |
   | Personas    | "[product] for [audience]"    | crm for real estate        |
   | Integrations| "[A] [B] integration"         | slack asana integration    |
   | Glossary    | "what is [term]"              | what is pSEO               |
   | Directory   | "[category] tools"            | ai copywriting tools       |
   | Profiles    | "[entity name]"               | stripe ceo                 |
   | Translations| localized multi-language      | localized content          |

   Match to your assets: proprietary data → directories/profiles; product with
   integrations → integrations; multi-segment audience → personas; local presence
   → locations; expertise → glossary/curation; competitor landscape →
   comparisons. Playbooks layer ("Best coworking spaces in San Diego").
3. **Use the most defensible data available:** proprietary (you created it) >
   product-derived > user-generated > licensed > public (weakest).
4. **Design the data model.** Primary key (city, product ID, comparison pair),
   unique text per page, structured data fields, images, and the internal-link
   relations. Plan how data updates stay fresh.
5. **Build the template with real uniqueness:** keyword-led header, unique intro
   (not variables swapped), data-driven sections, conditional content based on
   the data, related-page links, CTAs matched to intent. Minimum 200+ words of
   unique text per page; unique title, meta, H1, and alt text everywhere.
6. **Serve from subfolders, not subdomains** — subfolders consolidate domain
   authority. Generate statically at deploy time where possible (see
   `skills/nextjs/app-router-patterns.md`).
7. **Wire internal linking hub-and-spoke:** a category hub links to all pages,
   each page links back to the hub and cross-links related spokes. No orphans;
   breadcrumbs with structured data (`skills/seo/schema.md`); hierarchy per
   `skills/seo/site-architecture.md`.
8. **Manage indexation:** only quality pages in the XML sitemap (separate
   sitemaps per page type), noindex very thin variations, control crawl budget
   for parameterized/faceted URLs, canonical tags everywhere.
9. **Monitor after launch:** indexation rate, rankings, traffic, engagement,
   conversions — and watch for thin-content warnings, ranking drops, manual
   actions, and crawl errors in Search Console.

## Checkpoints

- [ ] Keyword pattern validated — volume, distribution, trend, competition.
- [ ] Playbook chosen deliberately (table above) and data defensibility assessed.
- [ ] Data model defined: primary key, unique fields, update mechanism.
- [ ] Every page provides value unique to its entity (200+ words, unique H1/title/meta).
- [ ] Pages served from subfolders; static generation where possible.
- [ ] Schema markup implemented per entity type.
- [ ] Hub-and-spoke internal linking live; no orphan pages.
- [ ] Sitemap, canonicals, and noindex rules managed; crawl budget under control.
- [ ] Post-launch monitoring in place (indexation, rankings, manual actions).

## Done-when

- Programmatic pages are generated, indexable, and indexed without thin-content
  or cannibalization warnings.
- Each page answers its specific search intent with genuinely unique content.
- The set ranks for target long-tail patterns and each page carries a working
  conversion path.

## See also

- `skills/seo/schema.md` — structured data for the entity types.
- `skills/seo/site-architecture.md` — hierarchy, URLs, internal linking.
- `skills/seo/seo-audit.md` — auditing the pages after launch.
- `skills/seo/technical.md` — crawl budget and indexation rules.
- `skills/nextjs/app-router-patterns.md` — static generation in Next.js.
