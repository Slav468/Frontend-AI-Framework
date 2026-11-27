---
name: Product Marketing Context
description: Create or update the product marketing context document (context/product-marketing.md) that every other marketing skill reads — positioning, ICP, competitors, customer language, brand voice. Run it once per project before other marketing tasks.
tier: extended
tags:
  - marketing
  - context
  - positioning
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT gather positioning info conversationally per task — capture it once in the context doc and reuse."
  - "Do NOT paraphrase customer quotes — verbatim language reflects how customers actually think and speak."
  - "Do NOT rewrite past Changelog entries when updating the doc — prepend a new entry, never reorder."
  - "Do NOT dump every section into the doc — skip what does not apply (e.g., Personas for B2C)."
examples:
  - label: 'New project onboarding'
    input: 'Fresh repo, no marketing context; user asks to set up pricing and landing copy'
    output: 'Draft context/product-marketing.md from README, landing pages, package.json; confirm sections; then pricing/copy skills read it instead of re-interviewing the user.'
  - label: 'Existing doc update'
    input: 'context/product-marketing.md at v3; user says the ICP changed after new interviews'
    output: 'Summarize current version + last Changelog entries, update only the ICP-related sections the user names, bump to v4 with a prepended Changelog entry naming what changed and why.'
---

# Product Marketing Context

The context document captures foundational positioning and messaging once, so other
marketing skills (`skills/marketing/*.md`) reference it instead of re-asking the
user. The document lives at `context/product-marketing.md` in the working project —
the same place FAIF keeps `task-state.md` and `lessons.md`. Legacy per-agent
locations found in older setups are migrated there.

## When To Use

- Starting a new project before using other marketing skills — it creates the
  shared context every one of them reads.
- Repositioning, retargeting, or refreshing messaging: update the doc, downstream
  skills regenerate against the new context.
- The user mentions: product context, marketing context, positioning, ICP,
  ideal customer profile, target audience, brand voice.

## When NOT To Use

- One-off copy or campaign task with no shared context needed — use
  `skills/marketing/copywriting.md` directly.
- Competitor research in depth — use `skills/product/competitor-profiling.md`.
- Customer interviews or feedback synthesis — use
  `skills/product/customer-research.md` and feed its verbatim findings here.

## Sections to capture

1. **Product overview** — one-liner, what it does, product category ("shelf" the
   customer searches on), product type, business model and pricing.
2. **Target audience** — company type, decision-makers, primary use case, jobs to
   be done, specific scenarios.
3. **Personas** (B2B only) — User, Champion, Decision Maker, Financial Buyer,
   Technical Influencer; what each cares about and the value promised.
4. **Problems & pain points** — core challenge, why current solutions fall short,
   what it costs (time, money, opportunities), emotional tension.
5. **Competitive landscape** — direct (same solution), secondary (different
   solution, same problem), indirect (conflicting approach); how each falls short.
6. **Differentiation** — differentiators, how we solve it differently, why better,
   why customers choose us.
7. **Objections & anti-personas** — top 3 objections with responses; who is NOT a
   good fit.
8. **Switching dynamics** (JTBD four forces) — Push, Pull, Habit, Anxiety.
9. **Customer language** — verbatim problem/solution descriptions, words to use
   and avoid, glossary.
10. **Brand voice** — tone, style, 3–5 personality adjectives.
11. **Proof points** — metrics, customers, testimonial snippets, value themes.
12. **Goals** — primary business goal, key conversion action, current metrics.

## Checkpoints

- [ ] Existing context checked first: `context/product-marketing.md`, plus any
      legacy per-agent locations (offer migration if found there).
- [ ] Existing doc: summarize current version + last Changelog entries, then
      update only the sections the user wants.
- [ ] New doc: prefer auto-draft from the repo (README, landing pages, marketing
      copy, `package.json`) over a blank interview — present draft, iterate.
- [ ] Customer language captured verbatim, not paraphrased.
- [ ] Every section summarized back to the user and confirmed before moving on.
- [ ] Sections that do not apply are skipped, not left empty.

## Versioning rules

- New document: `Document version: v1`, one Changelog entry
  (`- v1 (YYYY-MM-DD) — Initial context.`).
- Any substantive update: bump version, update `Last updated`, **prepend** a new
  Changelog entry naming the sections touched and why. Never rewrite or reorder
  past entries.
- Typo-only fixes: save without bumping.
- A real repositioning must be stated plainly — downstream skills now generate
  against the new context.

## Done-when

- `context/product-marketing.md` exists (or was updated) with the applicable
  sections filled and confirmed by the user.
- Version and Changelog follow the rules above; past entries untouched.
- The user knows other marketing skills will read this context automatically.

## See also

- `skills/marketing/copywriting.md`, `skills/marketing/pricing.md`,
  `skills/marketing/cro.md` — consumers of this context.
- `skills/product/customer-research.md`,
  `skills/product/competitor-profiling.md` — sources of verbatim material.
