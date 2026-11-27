---
name: ai-seo
description: Get content cited and recommended by AI systems (AI Overviews, ChatGPT, Perplexity, Claude, Copilot) — per-platform ranking factors, the Princeton GEO visibility methods, agent-readable files (llms.txt, pricing.md), and 2025–2026 format volatility rules.
tier: extended
tags:
  - seo
  - ai-seo
  - aeo
  - geo
  - llmo
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx,html}'
alwaysApply: false
anti-patterns:
  - "Do NOT write separate content 'for AI' or chunk pages into AI-bait fragments — Google flags both under scaled content abuse; one good page serves people and machines."
  - "Do NOT keyword-stuff — it actively reduces AI visibility by ~10% (Princeton GEO study), unlike traditional SEO where it merely fails."
  - "Do NOT block AI search bots (GPTBot, PerplexityBot, ClaudeBot, Google-Extended, Bingbot) — a blocked bot cannot cite you; block only training-only crawlers like CCBot."
  - "Do NOT trust single-run AI answers — outputs are non-deterministic; run each query 3–5 times per platform and track the mention rate."
examples:
  - label: 'Featured snippet optimization'
    input: 'How do I implement dark mode in React?'
    output: 'Question-shaped H2, 40–60 word self-contained answer block first, working code example, FAQPage + Article schema, author credentials and updated date — structure that both snippets and AI answers extract.'
---

# AI SEO (AEO / GEO / LLMO)

Traditional SEO gets you ranked; AI SEO gets you **cited**. A well-structured
page can be quoted by an AI system even from page 3, because AI engines select
sources by content quality, structure, and relevance — not rank position. The
stakes: AI Overviews appear in ~45% of Google searches and cut clicks to sites
by up to 58%, while optimized content is cited ~3x more often than
non-optimized.

## When To Use

- Content should surface in AI Overviews or ChatGPT/Perplexity/Claude answers.
- Building authority as a cited source; auditing why competitors are cited and
  you are not.
- Making a site readable by autonomous agents (pricing, docs, specs).
- Monitoring AI visibility and share of AI voice over time.

## When NOT To Use

- Technical or on-page SEO problems — use `skills/seo/seo-audit.md`.
- Implementing the markup itself — use `skills/seo/schema.md`.
- Building templated page sets — use `skills/seo/programmatic-seo.md`.
- Line-by-line polish of an existing draft — use `skills/marketing/copy-editing.md`.

## Method

### 1. Know how each platform picks sources

| Platform    | Backend            | What matters most                                             |
| ----------- | ------------------ | ------------------------------------------------------------- |
| AI Overviews| Google index       | E-E-A-T, topical clusters; only ~15% of cited sources overlap the traditional top-10 |
| ChatGPT     | Bing-based         | Content–answer fit ≈55% of citation likelihood (write like ChatGPT answers); freshness: content updated within 30 days cited ~3.2x more |
| Perplexity  | Own + Google, reranked | FAQPage schema, public PDFs, self-contained paragraphs, publishing velocity, time-decay favors new content |
| Copilot     | Bing only          | Submit to Bing Webmaster Tools + IndexNow; LinkedIn/GitHub boosts; page load < 2s |
| Claude      | Brave Search       | Very selective; factual density — specific numbers, named sources, dated statistics |

Google fans each query out into related ones and synthesizes across them —
cover the full topical cluster, not one page per keyword (see
`skills/marketing/content-strategy.md`).

### 2. Respect Google's stance vs the multi-engine reality

Google states no special markup or files are needed for AI Overviews/AI Mode —
helpful, people-first content and core SEO remain the whole game there. The
extractable-structure patterns below (answer blocks, FAQ schema, tables,
llms.txt, pricing.md) materially help **non-Google engines** and agents, and
they are just good content organization for Google. When in doubt: write for
people, organize for clarity.

### 3. Apply the Princeton GEO visibility methods (KDD 2024, Perplexity)

| Method             | Visibility boost | How                                        |
| ------------------ | ---------------: | ------------------------------------------ |
| Cite sources       | +40%             | Authoritative references with links        |
| Add statistics     | +37%             | Specific numbers with sources and dates    |
| Add quotations     | +30%             | Expert quotes with name and title          |
| Authoritative tone | +25%             | Demonstrated expertise, not salesy         |
| Improve clarity    | +20%             | Simplify complex concepts                  |
| Fluency            | +15–30%          | Readability and flow                       |
| Keyword stuffing   | **−10%**         | Actively harmful                           |

Best combination: fluency + statistics. Low-authority sites gain the most — up
to +115% with citations.

### 4. Make content extractable

AI systems extract passages, not pages. Lead every section with a direct answer;
keep key answer passages 40–60 words and self-contained; use question-phrased
H2/H3; tables beat prose for comparisons; numbered lists for processes; one idea
per paragraph. Add `Article`/`FAQPage`/`HowTo`/`Product`/`ItemList`/`Organization`
schema per content type (`skills/seo/schema.md`) — proper schema lifts AI
visibility 30–40% on non-Google AI engines.

### 5. Be where AI looks (third-party presence)

Brands are ~6.5x more likely to be cited via third-party sources than their own
domains. Wikipedia accounts for ~7.8% of ChatGPT citations; LinkedIn is the
most-cited outlet for professional topics (Articles out-cite Posts ~60/40 —
front-load the target phrase, a post's first words become its URL slug); review
sites (G2, Capterra) matter for B2B; YouTube for how-to queries (models read the
transcript, captions, chapters); podcasts via transcripts and show notes.
Participate authentically — never bulk-spam Reddit or Wikipedia.

### 6. Serve AI agents machine-readable files

Agents increasingly compare products programmatically; pricing locked behind
"contact sales" or JS-rendered pages gets skipped. Add to the site root:
- `/pricing.md` (or `.txt`) — structured tiers with prices, limits, features;
  consistent units, specific thresholds, kept current.
- `/llms.txt` — product overview, audience, key links.
- `/okf/` bundle — Google-backed Open Knowledge Format (2026); no confirmed
  ranking signal yet, treat as early protocol registration.
Agents also read the DOM and accessibility tree: render meaningful content
server-side, use semantic HTML and stable layouts (see `skills/nextjs/seo.md`).

### 7. Audit bot access and monitor visibility

robots.txt must allow GPTBot, ChatGPT-User, PerplexityBot, ClaudeBot,
anthropic-ai, Google-Extended, Bingbot (CCBot is safe to block — training only).
Track: AI Overview presence, citation rate, share of AI voice (tools: Otterly,
Peec, ZipTie, LLMrefs), referral traffic from AI sources. There is no
AI-specific Search Console reporting — standard GSC reports remain the Google
measurement. DIY: monthly, run top-20 queries through ChatGPT/Perplexity/Google,
3–5 runs each, log citation rate with sample size.

### 8. Account for format volatility (2025–2026)

The baseline had comparison articles (~33%) and listicles (~10%) as top citation
earners — but ChatGPT 5.6 (Aug 2026) demoted exploited formats: listicle
citations fell ~50% and comparison-page citations ~32%, with `site:` and
"official" retrieval surging. Comparisons still work on AI Overviews, Gemini,
and Perplexity; format strategy is now per-platform. Evergreen winners: original
research, definitive guides, owned official pages with extractable structure.
Also: citation ≠ recommendation — 69% of citations earned by self-promotional
B2B listicles appeared in answers recommending competitors. Recommendations come
from web-wide consensus (reviews, forums, press), largely independent of your
own content.

## Checkpoints

- [ ] Top queries tested across AI Overviews, ChatGPT, Perplexity (3–5 runs each).
- [ ] Competitor citation patterns analyzed (structure, authority, freshness, schema).
- [ ] 40–60 word self-contained answer blocks lead each key section.
- [ ] Statistics, citations, and expert quotes included with named sources and dates.
- [ ] Schema present per content type (`skills/seo/schema.md`).
- [ ] Author credentials and "last updated" dates displayed; content refreshed
      quarterly at minimum for competitive topics.
- [ ] AI bots allowed in robots.txt; training-only crawlers separated.
- [ ] `/pricing.md` and `/llms.txt` present, parseable, and current.
- [ ] Third-party surfaces (Wikipedia accuracy, review profiles, LinkedIn) audited.
- [ ] Citation rate tracked month-over-month with sample sizes.

## Done-when

- Priority pages carry extractable structure, authority signals, and valid schema.
- AI bot access, machine-readable files, and third-party presence are in place.
- AI visibility is measured (citation rate with n, share of voice) and improving
  against a logged baseline.

## See also

- `skills/seo/schema.md` — structured data implementation.
- `skills/seo/seo-audit.md` — technical and on-page foundation.
- `skills/seo/content.md` — content optimization after audit findings.
- `skills/marketing/copywriting.md` — copy that is both readable and extractable.
- `skills/marketing/content-strategy.md` — planning the topical clusters AI fans out to.
