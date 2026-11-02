---
name: copywriting
description: Write persuasive, conversion-focused marketing copy for landing pages, emails, ads, and product pages — benefits-led, scannable, and tuned to the audience.
tier: core
tags:
    - marketing
    - copywriting
    - conversion
    - content
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt,tsx,jsx,html,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT write feature-led copy — lead with benefits, not specs.'
    - "Do NOT use jargon or corporate speak — write in the customer's language."
    - 'Do NOT ignore the traffic source — match copy to where visitors come from.'
    - 'Do NOT skip the CTA — every page needs a clear next step.'
examples:
    - label: 'Landing page rewrite'
      input: 'Our API platform helps developers integrate payments'
      output: "Headline: 'Accept payments in minutes, not months.' Subhead: 'The developer-friendly payment API with built-in fraud protection, global checkout, and no-code setup.' CTA: 'Start accepting payments →'"
---

# Copywriting

Write persuasive, conversion-focused marketing copy for landing pages, emails, ads, and product pages.
Benefits-led, scannable, and tuned to the audience — never feature-dump or corporate-speak.

## When To Use

- Writing landing page, homepage, or pricing page copy
- Drafting marketing emails, newsletters, or drip campaigns
- Creating ad copy for Google, Meta, LinkedIn, or other platforms
- Writing product descriptions, feature announcements, or release notes
- Any customer-facing text that needs to persuade or convert

## When NOT To Use

- Technical documentation — use `documents/technical-writing.md`
- Error messages or UI microcopy — use `ui/microcopy.md`
- Code comments — follow `rules/general/documentation.md`

## Method

### Step 1: Understand the Audience

Before writing a word, answer:

- **Who is this for?** (role, company size, technical level)
- **What do they already know?** (context, prior exposure)
- **What do they care about?** (goals, fears, objections)
- **Where are they coming from?** (traffic source sets expectations)

### Step 2: Define the Primary Goal

Every piece of copy has ONE job:

- Sign up for a free trial
- Request a demo
- Download a resource
- Buy a product
- Subscribe to a newsletter

If everything is important, nothing is important. Pick one primary action per page.

### Step 3: Lead with Benefits, Not Features

**Feature-led:** "Our API has 99.99% uptime, REST endpoints, and webhook support."

**Benefit-led:** "Accept payments in minutes, not months. No infrastructure to manage. No uptime worries."

The customer doesn't buy your API — they buy shipping faster, selling sooner, sleeping better.

### Step 4: Structure for Scanners

Most visitors scan, they don't read:

- **Headline** — communicates value in < 8 words
- **Subheadline** — supports the headline with specificity
- **Bullet points** — scannable benefit chunks
- **CTA** — clear, action-oriented button text
- **Social proof** — testimonials, logos, numbers near the CTA

### Step 5: Write the Headline

Strong headline patterns:

- **Outcome-focused:** "Get [desired outcome] without [pain point]"
- **Specificity:** Include numbers, timeframes, concrete details
- **Social proof:** "Join 10,000+ teams who..."
- **Contrast:** "The [category] for [audience] who [differentiator]"

Avoid: vague claims ("best-in-class"), jargon ("leverage synergies"), all-caps labels.

### Step 6: Write the CTA

Weak: "Submit," "Sign Up," "Learn More"

Strong: "Start Free Trial," "Get My Report," "See Pricing," "Talk to Sales"

The CTA should communicate what happens when clicked, not just the action.

### Step 7: Handle Objections

Address the top 3-5 objections before they become blockers:

- Price/value concerns — show ROI or comparison
- "Will this work for my situation?" — use cases, examples
- Implementation difficulty — "setup in 10 minutes," "no code required"
- "What if it doesn't work?" — guarantee, free trial, cancel anytime

### Step 8: Review Against Checklist

- [ ] One clear primary goal per page
- [ ] Headline communicates value in < 8 words
- [ ] Benefits lead, features support
- [ ] Scannable structure (headlines, bullets, short paragraphs)
- [ ] CTA is action-oriented, not generic
- [ ] Top objections addressed
- [ ] Social proof near CTAs
- [ ] No jargon, corporate speak, or vague claims

## Page-Specific Guidance

### Homepage

Clear positioning for cold visitors. Quick path to most common conversion. Handle both "ready to buy" and "still researching."

### Landing Page

Message match with traffic source. Single CTA (remove navigation if possible). Complete argument on one page.

### Pricing Page

Clear plan comparison. Recommended plan indication. Address "which plan is right for me?" anxiety.

### Product Page

Connect feature to benefit. Use cases and examples. Clear path to try/buy.

### Blog Post

Contextual CTAs matching content topic. Inline CTAs at natural stopping points.

## Checkpoints

- [ ] Audience and context defined before writing
- [ ] Primary goal identified for each page
- [ ] Benefits-led, not feature-dump
- [ ] Scannable structure with clear hierarchy
- [ ] Headline under 8 words, value-communicating
- [ ] CTA action-oriented and clear
- [ ] Top objections addressed
- [ ] No jargon or corporate speak

## Done-when

- Copy is written for the target audience with clear benefits
- Headline communicates value quickly
- CTA is clear and action-oriented
- Objections are addressed
- Copy is scannable and jargon-free

## See also

- `marketing/cro.md` — conversion rate optimization context
- `marketing/analytics.md` — measuring copy performance
- `seo/content.md` — SEO-optimized content writing
- `ui/microcopy.md` — UI text and error messages
