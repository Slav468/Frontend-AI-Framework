---
name: link-building
description: Earn high-quality backlinks through content outreach, digital PR, and relationship building — never buying links or using link schemes.
tier: extended
tags:
    - seo
    - link-building
    - backlinks
    - authority
    - outreach
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt,tsx,jsx,html}'
alwaysApply: false
anti-patterns:
    - 'Do NOT buy links or participate in link schemes — Google penalties are severe.'
    - 'Do NOT ignore relevance — links from unrelated sites provide little value.'
    - 'Do NOT focus only on quantity — one high-authority link beats 100 low-quality ones.'
    - 'Do NOT use exact-match anchor text excessively — looks manipulative.'
examples:
    - label: 'Outreach campaign'
      input: 'Get backlinks for our new state-of-react report'
      output: 'Identified 50 relevant tech blogs, sent personalized pitches with data exclusives, secured 12 backlinks (DR 50-80), including 2 from top-tier publications'
---

# Link Building

Earn high-quality backlinks through content outreach, digital PR, and relationship building. Never buying links or using link schemes — quality over quantity, always.

## When To Use

- Building domain authority for a new or growing site
- Recovering from a Google penalty or algorithm update
- Competing against established players with strong backlink profiles
- Launching new content that needs initial visibility
- Rebuilding after a site migration or redesign

## When NOT To Use

- The site has no content worth linking to — create content first
- Quick results needed — link building takes months to show impact
- The site has technical SEO issues — fix those first, links won't help a broken site
- Budget for paid links — buying links violates Google's guidelines

## Method

### Step 1: Audit Existing Backlink Profile

Before building new links, understand what you have:

- **Total referring domains** and their authority (DR/DA)
- **Anchor text distribution** — avoid over-optimization
- **Toxic links** — spammy, paid, or irrelevant links to disavow
- **Link velocity** — natural growth vs sudden spikes
- **Competitor comparison** — who links to them but not you

### Step 2: Create Link-Worthy Content

Content that naturally attracts links:

- **Original research** — surveys, data analysis, benchmarks
- **Comprehensive guides** — definitive resources on a topic
- **Free tools** — calculators, generators, checkers
- **Controversial takes** — well-argued positions that spark discussion
- **Visual assets** — infographics, charts, interactive visualizations

### Step 3: Identify Link Prospects

Find sites that might link to you:

- **Competitor backlinks** — sites linking to competitors but not you
- **Topical relevance** — sites in your niche or adjacent niches
- **Resource pages** — "useful links" pages in your industry
- **Roundups** — weekly/monthly link roundups in your space
- **Guest post opportunities** — sites that accept contributor content

### Step 4: Outreach

Personalized, value-first outreach:

- **Personalize** — reference their specific content, not a template
- **Offer value** — why linking helps their audience
- **Be specific** — link to the exact page, explain the context
- **Keep it short** — busy editors won't read long emails
- **Follow up** — once or twice, not relentlessly

### Step 5: Digital PR

Newsworthy angles for media coverage:

- **Data stories** — proprietary research journalists want to cite
- **Expert commentary** — position yourself as a source for trends
- **Product launches** — newsworthy announcements
- **Partnerships** — collaborations with other brands
- **Awards and recognition** — industry accolades

### Step 6: Monitor and Maintain

Track link building results:

- **New referring domains** — growth over time
- **Link quality** — authority, relevance, traffic of linking sites
- **Anchor text** — natural distribution
- **Referral traffic** — actual visitors from links
- **Ranking impact** — target keyword movements

## Link Quality Checklist

| Factor        | Good                      | Bad                         |
| ------------- | ------------------------- | --------------------------- |
| Relevance     | Same or adjacent industry | Unrelated niche             |
| Authority     | DR 50+, real traffic      | DR <10, no traffic          |
| Placement     | Editorial, in-content     | Footer, sidebar, paid       |
| Anchor text   | Natural, varied           | Exact-match, over-optimized |
| Follow status | Dofollow preferred        | All nofollow                |
| Indexing      | Page is indexed by Google | Page not indexed            |

## Checkpoints

- [ ] Backlink profile audited — current state documented
- [ ] Link-worthy content created or identified
- [ ] Prospect list compiled with relevance and authority scores
- [ ] Outreach sent with personalized messages
- [ ] Follow-ups tracked (1-2 max per prospect)
- [ ] Digital PR angles identified for media outreach
- [ ] Results monitored — new domains, quality, traffic, rankings
- [ ] Toxic links identified and disavowed if needed

## Done-when

- Consistent monthly link acquisition (5-10 quality domains/month)
- Referring domain count growing
- Target keyword rankings improving
- No toxic or paid links in profile
- Referral traffic from backlinks measurable

## See also

- `seo/seo-audit.md` — technical foundation before link building
- `seo/content.md` — content that attracts links
- `marketing/copywriting.md` — outreach email writing
- `marketing/public-relations.md` — digital PR and media outreach
- `marketing/competitor-profiling.md` — competitor backlink analysis
