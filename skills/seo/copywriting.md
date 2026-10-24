---
name: Copywriting
description: Creates compelling marketing copy and text content for web pages, ads, emails, and campaigns. Focuses on persuasion, clarity, engagement, and conversion with target audiences. Incorporates SEO best practices, audience analysis, and brand voice consistency.
tier: core
tags:
  - copywriting
  - content
  - marketing
  - persuasion
  - seo
category: seo
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js}'
alwaysApply: false
anti-patterns:
  - 'Do NOT make misleading claims just to increase clicks — transparency builds trust and long-term engagement.'
  - 'Do NOT ignore the target audience pain points and motivations — copy that does not resonate fails to convert.'
  - 'Do NOT sacrifice clarity for creativity — clever copy that confuses readers undermines the message.'
  - 'Do NOT write without a clear call-to-action — every piece of copy should guide the reader to the next step.'
examples:
  - label: 'Landing page hero section'
    input: 'SaaS product that helps teams collaborate more effectively'
    output: '# Effective Collaboration\nWe help distributed teams work together seamlessly. From chat to file sharing, everything in one place. Start your free trial today.'
  - label: 'Cold email subject line'
    input: 'Reaching out to potential B2B clients'
    output: 'Quick question about [Company Name] growth challenges'
  - label: 'Product feature description'
    input: 'AI-powered code completion tool'
    output: 'Write code faster with AI-powered suggestions that adapt to your style and keep you in the flow.'
---

# Copywriting

## Purpose

Create compelling marketing copy and text content for web pages, ads, emails, and campaigns. Focus on persuasion, clarity, engagement, and conversion with target audiences while incorporating SEO best practices and brand voice consistency.

## When To Use

- Writing landing page copy, hero sections, and product descriptions
- Creating ad copy for social media, search, or display campaigns
- Writing email sequences for onboarding, nurture, or conversion
- Crafting headlines, CTAs, and microcopy for UI
- Optimizing existing copy for SEO and conversion

## Method

1. **Analyze the audience** — Identify target persona, pain points, motivations, and language
2. **Define the goal** — Clarify what action the copy should drive (click, sign up, purchase, etc.)
3. **Apply frameworks** — Use proven structures (AIDA, PAS, BAB, 4Us) for structure
4. **Optimize for SEO** — Integrate keywords naturally, optimize headers, meta descriptions
5. **Write for clarity** — Short sentences, active voice, concrete benefits over features
6. **Include clear CTAs** — Every piece guides reader to a specific next step

## Frameworks

- **AIDA** — Attention, Interest, Desire, Action
- **PAS** — Problem, Agitation, Solution
- **BAB** — Before, After, Bridge
- **4Us** — Useful, Urgent, Unique, Ultra-specific

## Checkpoints

- Audience and goals are clearly defined
- Copy follows a proven framework
- Keywords are integrated naturally
- Clarity over cleverness — no confusion
- Every piece has a clear CTA
- Brand voice is consistent
- No misleading claims

## Done-when

- Copy drives intended action (measurable conversion)
- SEO keywords are integrated naturally
- Brand voice is consistent across all pieces
- CTAs are clear and actionable
- No misleading claims or confusion
- A/B test variants are ready if needed

## See also

- `skills/seo/seo-audit.md` — SEO audit
- `skills/seo/content.md` — SEO content optimization
- `skills/marketing/landing-page.md` — Landing page creation
- `skills/design/frontend-design.md` — Frontend design
