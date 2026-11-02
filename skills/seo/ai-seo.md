---
name: ai-seo
description: Optimize content for AI search engines (AEO, GEO, LLMO) — featured snippets, AI Overviews, and LLM citations. Make content machine-readable and citation-worthy.
tier: extended
tags:
    - seo
    - ai-seo
    - aeo
    - geo
    - llmo
    - ai-search
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx,html}'
alwaysApply: false
anti-patterns:
    - 'Do NOT optimize only for Google — AI search uses different ranking signals.'
    - 'Do NOT ignore structured data — AI engines rely on schema for understanding.'
    - 'Do NOT write fluff — AI citations favor concise, factual, well-sourced content.'
    - 'Do NOT skip author/entity signals — AI search values authority and provenance.'
examples:
    - label: 'Featured snippet optimization'
      input: 'How do I implement dark mode in React?'
      output: 'Rewrote answer with clear H2 question, 40-60 word direct answer, code example, and schema markup — captured featured snippet position 0'
---

# AI SEO (AEO / GEO / LLMO)

Optimize content for AI search engines — featured snippets, AI Overviews, and LLM citations.
Make content machine-readable and citation-worthy so AI systems reference your content as the source of truth.

## When To Use

- Content needs to appear in AI Overviews or AI chat responses
- Targeting featured snippets (position 0)
- Building authority as a cited source for AI systems
- Optimizing for voice search and conversational queries
- Content that AI models should reference when answering questions

## When NOT To Use

- Traditional SEO only — use `seo/seo-audit.md` or `seo/technical.md`
- Building pages at scale — use `seo/programmatic-seo.md`
- Adding structured data alone — use `seo/schema.md`

## Method

### Step 1: Understand AI Search Ranking Signals

AI search engines (Google AI Overviews, Perplexity, Claude, etc.) prioritize:

- **Direct answers** — concise, factual responses to questions
- **Structured data** — schema markup that helps AI understand content
- **Authority signals** — author bios, credentials, citations, backlinks
- **Freshness** — recently updated content for time-sensitive topics
- **Entity clarity** — clear topics, people, organizations, products mentioned

### Step 2: Target Featured Snippets

Structure content to win position 0:

1. **Use question-based H2/H3 headings** — match the exact questions users ask
2. **Put the direct answer first** — 40-60 words, immediately after the heading
3. **Use lists and tables** — AI engines extract these easily
4. **Include code examples** — for technical questions, show working code
5. **Add schema markup** — FAQ, HowTo, Article schema help AI understand

### Step 3: Write for Citations

AI systems cite sources when they're confident. Make your content citation-worthy:

- **Author bios with credentials** — who wrote this and why they're qualified
- **Citations and sources** — link to original research, data, studies
- **Clear entity mentions** — products, companies, people clearly identified
- **Factual precision** — specific numbers, dates, metrics over vague claims
- **Regular updates** — show "last updated" dates

### Step 4: Implement Schema Markup

Use JSON-LD for machine readability:

- **Article/BlogPosting** — author, datePublished, dateModified, publisher
- **FAQPage** — question/answer pairs for featured snippets
- **HowTo** — step-by-step instructions for procedural content
- **Organization** — company info, logo, social profiles
- **BreadcrumbList** — site structure for navigation

### Step 5: Optimize for Conversational Queries

AI search uses natural language:

- **Long-tail question keywords** — "how do I," "what is," "best way to"
- **Conversational tone** — write like you speak
- **Contextual answers** — address follow-up questions implicitly
- **Local intent** — include location-specific info when relevant

### Step 6: Monitor AI Visibility

Track where your content appears:

- **Google Search Console** — featured snippet impressions and clicks
- **AI chat citations** — manually check Perplexity, Claude, etc.
- **Brand mentions** — where AI references your brand
- **Zero-click impact** — measure traffic changes from AI Overviews

## Checkpoints

- [ ] Question-based headings used for target queries
- [ ] Direct answers (40-60 words) appear immediately after headings
- [ ] Author bios with credentials included
- [ ] Citations and sources linked for factual claims
- [ ] Schema markup implemented (Article, FAQ, HowTo as appropriate)
- [ ] Conversational question keywords targeted
- [ ] Last updated dates shown on content
- [ ] Entity mentions clear and unambiguous

## Done-when

- Content is structured for AI extraction and citation
- Schema markup is valid and implemented
- Authority signals (author, citations, dates) are present
- Featured snippet opportunities targeted with question-based structure
- AI visibility is being monitored

## See also

- `seo/seo-audit.md` — technical SEO foundation
- `seo/schema.md` — structured data implementation
- `seo/content.md` — content optimization
- `seo/technical.md` — crawlability and indexation
- `marketing/copywriting.md` — persuasive copy that AI can cite
