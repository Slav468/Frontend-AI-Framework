---
name: Free Tools (Engineering as Marketing)
description: Plan and evaluate a free tool — calculator, generator, grader, tester — built as a lead generation, SEO, or brand-awareness asset. Covers ideation from real pain points, gating strategy, an 8-factor viability scorecard, and MVP scoping.
tier: extended
tags:
  - marketing
  - free-tools
  - lead-generation
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT over-engineer — the winning tools were tiny (Unsplash: ~3 hours; Website Grader: 2 engineers, 2 weeks); scope to the one job."
  - "Do NOT build a tool with no natural path to your product — traffic without pipeline is a vanity win."
  - "Do NOT ignore maintenance and security debt — tools that take input or call APIs rot and become attack surfaces; budget upkeep before building."
  - "Do NOT report visitors and usage as success — track leads, qualification rate, and trial/signup conversion or the tool never justifies itself."
examples:
  - label: 'ROI calculator idea'
    input: 'SaaS selling team analytics; audience Googles "meeting cost calculator"'
    output: 'Scorecard: demand 4, buyer match 5, uniqueness 3, product path 5, feasibility 5, low maintenance 3, links 4, share 4 = 33 → strong candidate. MVP: one calculator page, email-gated full report, results emailed.'
  - label: 'Gating decision'
    input: 'Team wants maximum leads from the tool'
    output: 'Partially gated: value shown before the ask, email-only unlock for the full report — full gating cuts usage, fully ungated earns SEO but no leads.'
---

# Free Tool Strategy (Engineering as Marketing)

Take a capability others monetize and build a free version as an acquisition
channel — "your product is my marketing opportunity." The tool must solve a real
problem adjacent to what you sell, do one thing well, and pass a simple
economics test: lead value × expected leads > build cost + maintenance.

## When To Use

- Evaluating or scoping a free tool as a marketing asset (calculators,
  generators, analyzers, graders, template libraries, interactive tutorials).
- Deciding gating, SEO strategy, and success metrics for such a tool.
- Choosing build custom vs. no-code vs. embed existing.

## When NOT To Use

- Downloadable content lead magnets (ebooks, checklists) — see
  `skills/marketing/content-strategy.md` for formats and
  `skills/marketing/research-to-content-brief.md` for briefs.
- Building the tool's front end — that is product/implementation work, not
  strategy; this skill stops at scope and success criteria.
- SEO for an existing tool page — use `skills/seo/seo-audit.md` and
  `skills/seo/content.md`.

## Tool types and ideation

| Type | Examples | Fits |
|---|---|---|
| Calculators | ROI, savings, pricing estimators | Number-driven decisions |
| Generators | Templates, policies, names | Creating something fast |
| Analyzers | Website graders, SEO auditors | Evaluating existing work |
| Testers | Meta tag preview, speed tests | Checking if something works |
| Libraries | Icon sets, templates, snippets | Reference material |
| Interactive | Tutorials, playgrounds, quizzes | Learning |

Ideate from four questions: what does the audience Google; what manual/spreadsheet
process is tedious; what do they need before buying your product; what data or
benchmarks do they wish they had. Validate on search demand, uniqueness (can you
be 10x better than what exists), buyer match, and MVP feasibility.

## Gating options

| Approach | Trade-off |
|---|---|
| Fully gated | Max capture, lower usage |
| Partially gated | The common balance |
| Ungated + optional email | Max reach, lower capture |
| Ungated entirely | Pure SEO/brand, no direct leads |

Capture best practices: the value exchange stated plainly ("Get your full
report"), email only, preview of the deliverable, optionally one qualifying
question for segmentation.

## Viability scorecard

Rate 1-5 each: search demand, audience-to-buyer match, uniqueness vs. existing,
natural path to product, build feasibility, low maintenance burden, link
potential, share-worthiness. **25+ strong; 15-24 promising; <15 reconsider.**

## MVP scope

Must-have: core functionality only, essential UX (clear input, obvious output,
mobile), basic lead capture wired to somewhere useful. Skip initially: accounts,
saving results, advanced features, perfect design, edge cases. Build custom when
the concept is unique and strategic; no-code (Outgrow, Tally, Bubble, Webflow)
when speed matters; embed existing when something good exists and it is not a
differentiator.

## SEO and links

Tool landing page targets "[thing] calculator", "[thing] generator"; supporting
content targets the how-to questions around it. Free tools attract links because
they are genuinely useful and unique — pair with `skills/seo/link-building.md`.
Statistics-style pages earn the most links; tools earn usage and brand — judge
each asset by its job (see `skills/marketing/content-strategy.md` for the
link-earning format data).

## Checkpoints

- [ ] Tool solves a real, validated problem adjacent to the product.
- [ ] Scorecard completed and ≥15 before committing to build.
- [ ] Gating approach chosen with its trade-off acknowledged.
- [ ] MVP scope written with explicit skip-list (accounts, saves, edge cases).
- [ ] Build/no-code/embed decision made against available dev capacity.
- [ ] SEO keyword plan for the tool page and supporting content defined.
- [ ] Success metrics = leads, qualification rate, trial/signup conversion —
      not visitors.
- [ ] Maintenance and security ownership assigned before launch.

## Done-when

- A tool concept survives the scorecard with scope, gating, and metrics fixed in
  writing, ready for implementation planning.
- The economics case (lead value × leads vs. build + upkeep) is stated and
  positive.
- Promotion path defined: landing page SEO plus `skills/marketing/popups.md`
  for capture and `skills/marketing/copywriting.md` for page copy.

## See also

- `skills/marketing/content-strategy.md` — where a tool sits in the content mix.
- `skills/marketing/popups.md` — promoting the tool via popups.
- `skills/seo/link-building.md` — earning links to the tool.
- `skills/marketing/analytics.md` — measuring usage and conversion.
